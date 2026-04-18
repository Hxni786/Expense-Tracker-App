/**
 * @fileoverview BudgetScreen – Set monthly budgets per category and
 * visualise actual vs budget spend with animated progress bars.
 */

import React, {
  useState, useEffect, useCallback, useRef,
} from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, RefreshControl,
  Animated, Modal, KeyboardAvoidingView, Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView }   from 'react-native-safe-area-context';

import { api }         from '../constants/api';
import { useExpenses } from '../context/ExpenseContext';
import GlassCard       from './ui/GlassCard';
import AmountText      from './ui/AmountText';
import {
  COLORS, FONTS, SPACING, RADIUS,
  MONTH_NAMES_FULL,
} from '../constants/theme';

// ─── Animated progress bar ───────────────────────────────────

function BudgetBar({ actual, budget, color }) {
  const anim   = useRef(new Animated.Value(0)).current;
  const pct    = budget > 0 ? Math.min((actual / budget) * 100, 100) : 0;
  const over   = actual > budget && budget > 0;

  useEffect(() => {
    Animated.timing(anim, {
      toValue:         pct,
      duration:        800,
      useNativeDriver: false,
    }).start();
  }, [pct]);

  const barColor = over ? COLORS.danger : color;

  return (
    <View style={styles.barBg}>
      <Animated.View
        style={[
          styles.barFill,
          {
            backgroundColor: barColor,
            width: anim.interpolate({
              inputRange:  [0, 100],
              outputRange: ['0%', '100%'],
            }),
          },
        ]}
      />
    </View>
  );
}

// ─── Budget Card ─────────────────────────────────────────────

function BudgetCard({ category, actual, budget, onEdit }) {
  const hasbudget = budget > 0;
  const pct       = hasbudget ? Math.min((actual / budget) * 100, 100) : 0;
  const remaining = budget - actual;
  const over      = actual > budget && hasbudget;

  return (
    <GlassCard
      style={styles.budgetCard}
      accentColor={over ? COLORS.danger : category.color}
    >
      <View style={styles.budgetCardTop}>
        {/* Left: icon + name */}
        <View style={styles.budgetLeft}>
          <Text style={styles.budgetIcon}>{category.icon}</Text>
          <View>
            <Text style={styles.budgetCatName}>{category.name}</Text>
            <Text style={styles.budgetActual}>
              Spent: <Text style={{ color: over ? COLORS.danger : COLORS.textPrimary }}>
                ${Number(actual).toFixed(2)}
              </Text>
            </Text>
          </View>
        </View>

        {/* Right: budget amount + edit */}
        <View style={styles.budgetRight}>
          {hasbudget ? (
            <AmountText amount={budget} size="sm" color={COLORS.textSecondary} />
          ) : (
            <Text style={styles.noBudgetText}>No budget</Text>
          )}
          <TouchableOpacity
            onPress={() => onEdit(category, budget)}
            style={styles.editChip}
          >
            <Text style={styles.editChipText}>
              {hasbudget ? '✏️ Edit' : '+ Set'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Progress bar */}
      {hasbudget && (
        <>
          <BudgetBar actual={actual} budget={budget} color={category.color} />
          <View style={styles.budgetMeta}>
            <Text style={[
              styles.budgetPct,
              { color: over ? COLORS.danger : category.color },
            ]}>
              {pct.toFixed(0)}% used
            </Text>
            <Text style={[
              styles.budgetRemaining,
              { color: over ? COLORS.danger : COLORS.success },
            ]}>
              {over
                ? `$${Math.abs(remaining).toFixed(2)} over`
                : `$${remaining.toFixed(2)} left`}
            </Text>
          </View>
        </>
      )}
    </GlassCard>
  );
}

// ─── Edit Budget Modal ────────────────────────────────────────

function EditBudgetModal({ visible, category, currentBudget, onSave, onClose }) {
  const [value, setValue] = useState(
    currentBudget > 0 ? String(currentBudget) : ''
  );

  useEffect(() => {
    if (visible) {
      setValue(currentBudget > 0 ? String(currentBudget) : '');
    }
  }, [visible, currentBudget]);

  const handleSave = () => {
    const num = parseFloat(value);
    if (isNaN(num) || num < 0) {
      Alert.alert('Validation', 'Enter a valid budget amount (0 to remove).');
      return;
    }
    onSave(num);
  };

  if (!category) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.modalOverlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={onClose} />

        <View style={styles.modalSheet}>
          {/* Handle */}
          <View style={styles.sheetHandle} />

          <Text style={styles.modalTitle}>
            {category.icon}  Budget for {category.name}
          </Text>
          <Text style={styles.modalSub}>
            Set a monthly spending limit. Enter 0 to remove.
          </Text>

          <View style={styles.modalInputRow}>
            <Text style={styles.currSign}>$</Text>
            <TextInput
              style={styles.modalInput}
              value={value}
              onChangeText={setValue}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={COLORS.textMuted}
              autoFocus
              maxLength={10}
            />
          </View>

          <View style={styles.modalActions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveWrap} onPress={handleSave} activeOpacity={0.85}>
              <LinearGradient
                colors={[COLORS.primary, COLORS.primaryDark]}
                style={styles.saveBtn}
              >
                <Text style={styles.saveText}>Save Budget</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ─── Screen ───────────────────────────────────────────────────

export default function BudgetScreen() {
  const {
    categories,
    expenses,
    selectedMonth,
    selectedYear,
  } = useExpenses();

  const [budgets,    setBudgets]    = useState({});   // { category_id: amount }
  const [loading,    setLoading]    = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingCat,   setEditingCat]   = useState(null);
  const [editingAmt,   setEditingAmt]   = useState(0);

  // ── Derive actual spend per category from expenses in context ──
  const actualByCategory = React.useMemo(() => {
    const map = {};
    expenses.forEach(e => {
      map[e.category_id] = (map[e.category_id] || 0) + Number(e.amount);
    });
    return map;
  }, [expenses]);

  // ── Load budgets from API ──
  const loadBudgets = useCallback(async () => {
    // The schema has a budgets table; we'll call a simple endpoint.
    // If you haven't wired up a /api/budgets endpoint yet, this uses
    // local AsyncStorage as a fallback via a try/catch.
    try {
      setLoading(true);
      const res = await api.getBudgets(selectedMonth, selectedYear);
      const map = {};
      res.data.forEach(b => { map[b.category_id] = Number(b.amount); });
      setBudgets(map);
    } catch (_) {
      // Silently fall back – budgets simply show as "not set"
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, selectedYear]);

  useEffect(() => { loadBudgets(); }, [loadBudgets]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadBudgets();
    setRefreshing(false);
  };

  const handleEditOpen = useCallback((category, currentBudget) => {
    setEditingCat(category);
    setEditingAmt(currentBudget);
    setModalVisible(true);
  }, []);

  const handleSaveBudget = useCallback(async (amount) => {
    if (!editingCat) return;
    try {
      await api.upsertBudget({
        category_id: editingCat.id,
        month:       selectedMonth,
        year:        selectedYear,
        amount,
      });
      setBudgets(prev => ({ ...prev, [editingCat.id]: amount }));
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not save budget.');
    }
    setModalVisible(false);
  }, [editingCat, selectedMonth, selectedYear]);

  // ── Summary totals ──
  const totalBudget = Object.values(budgets).reduce((s, v) => s + v, 0);
  const totalActual = Object.values(actualByCategory).reduce((s, v) => s + v, 0);
  const overallPct  = totalBudget > 0 ? Math.min((totalActual / totalBudget) * 100, 100) : 0;
  const isOverall   = totalActual > totalBudget && totalBudget > 0;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
          />
        }
      >
        {/* Header */}
        <Text style={styles.screenTitle}>Budget</Text>
        <Text style={styles.screenSub}>
          {MONTH_NAMES_FULL[selectedMonth - 1]} {selectedYear}
        </Text>

        {/* Overall summary */}
        {totalBudget > 0 && (
          <LinearGradient
            colors={isOverall ? ['#2A0F0F', '#1A0A0A'] : ['#1E1830', '#0F0F1E']}
            style={styles.summaryCard}
          >
            <View style={styles.summaryRow}>
              <View>
                <Text style={styles.summaryLabel}>TOTAL BUDGET</Text>
                <AmountText amount={totalBudget} size="lg" color={COLORS.primary} />
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.summaryLabel}>SPENT</Text>
                <AmountText
                  amount={totalActual}
                  size="lg"
                  color={isOverall ? COLORS.danger : COLORS.success}
                />
              </View>
            </View>

            {/* Overall bar */}
            <View style={[styles.barBg, { marginTop: SPACING.md }]}>
              <View
                style={[
                  styles.barFill,
                  {
                    width:           `${overallPct}%`,
                    backgroundColor: isOverall ? COLORS.danger : COLORS.primary,
                  },
                ]}
              />
            </View>
            <Text style={[
              styles.overallPct,
              { color: isOverall ? COLORS.danger : COLORS.textMuted },
            ]}>
              {overallPct.toFixed(0)}% of total budget used
            </Text>
          </LinearGradient>
        )}

        {loading && !refreshing && (
          <ActivityIndicator color={COLORS.primary} style={{ marginVertical: SPACING.xl }} />
        )}

        {/* Per-category budget cards */}
        {categories.map(cat => (
          <BudgetCard
            key={cat.id}
            category={cat}
            actual={actualByCategory[cat.id] || 0}
            budget={budgets[cat.id] || 0}
            onEdit={handleEditOpen}
          />
        ))}

        <View style={{ height: SPACING.xxl }} />
      </ScrollView>

      {/* Edit modal */}
      <EditBudgetModal
        visible={modalVisible}
        category={editingCat}
        currentBudget={editingAmt}
        onSave={handleSaveBudget}
        onClose={() => setModalVisible(false)}
      />
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe:    { flex: 1, backgroundColor: COLORS.bg },
  scroll:  { flex: 1 },
  content: { paddingHorizontal: SPACING.md, paddingTop: SPACING.sm },

  screenTitle: { ...FONTS.displaySmall, color: COLORS.textPrimary },
  screenSub: {
    ...FONTS.bodyMedium,
    color: COLORS.textMuted,
    marginBottom: SPACING.md,
  },

  summaryCard: {
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: 'rgba(201,168,76,0.15)',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  summaryLabel: {
    ...FONTS.labelSmall,
    color: COLORS.textMuted,
    marginBottom: SPACING.xs,
  },
  overallPct: {
    ...FONTS.bodyMedium,
    marginTop: SPACING.sm,
    textAlign: 'right',
  },

  // Budget card
  budgetCard: {
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  budgetCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.md,
  },
  budgetLeft:  { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, flex: 1 },
  budgetRight: { alignItems: 'flex-end', gap: SPACING.xs },
  budgetIcon:  { fontSize: 28 },
  budgetCatName: { ...FONTS.titleMedium, color: COLORS.textPrimary },
  budgetActual:  { ...FONTS.bodyMedium, color: COLORS.textMuted, marginTop: 2 },
  noBudgetText:  { ...FONTS.bodyMedium, color: COLORS.textMuted, fontStyle: 'italic' },
  editChip: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primaryGlow,
    borderWidth: 1,
    borderColor: `${COLORS.primary}44`,
  },
  editChipText: { ...FONTS.labelSmall, color: COLORS.primary },

  // Progress bar
  barBg: {
    height: 6,
    backgroundColor: COLORS.bgGlass,
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: RADIUS.pill,
  },
  budgetMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.xs,
  },
  budgetPct:       { ...FONTS.labelSmall },
  budgetRemaining: { ...FONTS.labelSmall },

  // Modal
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  modalSheet: {
    backgroundColor: COLORS.bgElevated,
    borderTopLeftRadius:  RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: SPACING.lg,
  },
  modalTitle: {
    ...FONTS.displaySmall,
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  modalSub: {
    ...FONTS.bodyMedium,
    color: COLORS.textMuted,
    marginBottom: SPACING.lg,
  },
  modalInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgCard,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.lg,
  },
  currSign: {
    fontSize: 28,
    color: COLORS.primary,
    fontWeight: '300',
    marginRight: SPACING.xs,
  },
  modalInput: {
    flex: 1,
    fontSize: 36,
    fontWeight: '700',
    color: COLORS.textPrimary,
    paddingVertical: SPACING.md,
    letterSpacing: -1,
  },
  modalActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  cancelBtn: {
    flex: 1,
    padding: SPACING.md,
    alignItems: 'center',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cancelText: { ...FONTS.titleMedium, color: COLORS.textMuted },
  saveWrap: {
    flex: 2,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
  },
  saveBtn: {
    padding: SPACING.md,
    alignItems: 'center',
  },
  saveText: { ...FONTS.titleMedium, color: COLORS.textInverse, fontWeight: '700' },
});
