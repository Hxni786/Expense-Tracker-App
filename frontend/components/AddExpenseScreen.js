/**
 * @fileoverview AddExpenseScreen – Create or edit an expense.
 * Doubles as an edit screen when `route.params.expense` is provided.
 */

import React, { useState, useCallback, useEffect } from 'react';
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity,
  ScrollView, Alert, ActivityIndicator, KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useExpenses } from '../context/ExpenseContext';
import GlassCard from './ui/GlassCard';
import {
  COLORS, FONTS, SPACING, RADIUS,
} from '../constants/theme';

// ─── Helpers ─────────────────────────────────────────────────

/** Format a Date object to YYYY-MM-DD string for the API */
function toDateString(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// ─── Sub-components ──────────────────────────────────────────

function FieldLabel({ children }) {
  return <Text style={styles.label}>{children}</Text>;
}

function StyledInput({ style, ...props }) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      style={[styles.input, focused && styles.inputFocused, style]}
      placeholderTextColor={COLORS.textMuted}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      {...props}
    />
  );
}

function CategoryPicker({ categories, selectedId, onSelect }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.catList}
    >
      {categories.map(cat => {
        const isSelected = cat.id === selectedId;
        return (
          <TouchableOpacity
            key={cat.id}
            onPress={() => onSelect(cat.id)}
            activeOpacity={0.7}
          >
            <View style={[
              styles.catItem,
              isSelected && { borderColor: cat.color, backgroundColor: `${cat.color}22` },
            ]}>
              <Text style={styles.catItemIcon}>{cat.icon}</Text>
              <Text style={[
                styles.catItemName,
                { color: isSelected ? cat.color : COLORS.textMuted },
              ]}>
                {cat.name.split(' ')[0]}
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

// ─── Screen ───────────────────────────────────────────────────

export default function AddExpenseScreen({ navigation, route }) {
  const editExpense = route?.params?.expense ?? null;
  const isEditing   = !!editExpense;

  const { categories, addExpense, updateExpense } = useExpenses();
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [title,      setTitle]      = useState(editExpense?.title       ?? '');
  const [amount,     setAmount]     = useState(editExpense?.amount ? String(editExpense.amount) : '');
  const [categoryId, setCategoryId] = useState(editExpense?.category_id ?? categories[0]?.id ?? null);
  const [note,       setNote]       = useState(editExpense?.note        ?? '');
  const [date,       setDate]       = useState(
    editExpense?.expense_date
      ? new Date(editExpense.expense_date + 'T00:00:00')
      : new Date()
  );

  // Set default category once categories load
  useEffect(() => {
    if (!categoryId && categories.length > 0) {
      setCategoryId(categories[0].id);
    }
  }, [categories, categoryId]);

  // Simple date step buttons (no native date picker dependency needed)
  const adjustDate = (days) => {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    // Don't allow future dates
    if (d > new Date()) return;
    setDate(d);
  };

  const validate = useCallback(() => {
    if (!title.trim()) { Alert.alert('Validation', 'Title is required.'); return false; }
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      Alert.alert('Validation', 'Enter a valid amount greater than 0.');
      return false;
    }
    if (!categoryId) { Alert.alert('Validation', 'Select a category.'); return false; }
    return true;
  }, [title, amount, categoryId]);

  const handleSubmit = useCallback(async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      const payload = {
        title:        title.trim(),
        amount:       parseFloat(Number(amount).toFixed(2)),
        category_id:  categoryId,
        expense_date: toDateString(date),
        note:         note.trim() || null,
      };

      if (isEditing) {
        await updateExpense(editExpense.id, payload);
        Alert.alert('Success', 'Expense updated!', [{ text: 'OK', onPress: () => navigation.goBack() }]);
      } else {
        await addExpense(payload);
        Alert.alert('Success', 'Expense added!', [{ text: 'OK', onPress: () => navigation.goBack() }]);
      }
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSubmitting(false);
    }
  }, [validate, title, amount, categoryId, date, note, isEditing, addExpense, updateExpense, editExpense, navigation]);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Amount input – big hero style */}
          <GlassCard elevated style={styles.heroCard}>
            <Text style={styles.currencySymbol}>$</Text>
            <TextInput
              style={styles.amountInput}
              value={amount}
              onChangeText={setAmount}
              placeholder="0.00"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="decimal-pad"
              maxLength={10}
              autoFocus={!isEditing}
            />
          </GlassCard>

          {/* Title */}
          <FieldLabel>Title</FieldLabel>
          <StyledInput
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Morning coffee"
            maxLength={120}
          />

          {/* Category */}
          <FieldLabel>Category</FieldLabel>
          <CategoryPicker
            categories={categories}
            selectedId={categoryId}
            onSelect={setCategoryId}
          />

          {/* Date */}
          <FieldLabel>Date</FieldLabel>
          <GlassCard style={styles.dateRow}>
            <TouchableOpacity onPress={() => adjustDate(-1)} style={styles.dateArrow}>
              <Text style={styles.dateArrowText}>‹</Text>
            </TouchableOpacity>
            <Text style={styles.dateLabel}>
              {date.toLocaleDateString('en-US', {
                weekday: 'short', month: 'long', day: 'numeric', year: 'numeric',
              })}
            </Text>
            <TouchableOpacity onPress={() => adjustDate(1)} style={styles.dateArrow}>
              <Text style={styles.dateArrowText}>›</Text>
            </TouchableOpacity>
          </GlassCard>

          {/* Note */}
          <FieldLabel>Note (optional)</FieldLabel>
          <StyledInput
            value={note}
            onChangeText={setNote}
            placeholder="Add a note…"
            multiline
            numberOfLines={3}
            style={styles.noteInput}
            maxLength={500}
          />

          {/* Submit */}
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={submitting}
            activeOpacity={0.85}
            style={styles.submitWrap}
          >
            <LinearGradient
              colors={submitting
                ? [COLORS.textMuted, COLORS.textMuted]
                : [COLORS.primary, COLORS.primaryDark]
              }
              style={styles.submitBtn}
            >
              {submitting
                ? <ActivityIndicator color={COLORS.textInverse} />
                : <Text style={styles.submitText}>
                    {isEditing ? '✓  Update Expense' : '+ Add Expense'}
                  </Text>
              }
            </LinearGradient>
          </TouchableOpacity>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe:    { flex: 1, backgroundColor: COLORS.bg },
  scroll:  { flex: 1 },
  content: { padding: SPACING.md, paddingBottom: SPACING.xxl },

  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    borderColor: 'rgba(201,168,76,0.2)',
  },
  currencySymbol: {
    fontSize: 32,
    fontWeight: '300',
    color: COLORS.primary,
    marginRight: SPACING.xs,
    lineHeight: 52,
  },
  amountInput: {
    fontSize: 48,
    fontWeight: '700',
    color: COLORS.textPrimary,
    minWidth: 120,
    textAlign: 'center',
    letterSpacing: -1,
  },

  label: {
    ...FONTS.labelLarge,
    color: COLORS.textMuted,
    marginBottom: SPACING.sm,
    marginTop: SPACING.md,
  },

  input: {
    backgroundColor: COLORS.bgCard,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    color: COLORS.textPrimary,
    ...FONTS.bodyLarge,
    marginBottom: SPACING.xs,
  },
  inputFocused: {
    borderColor: COLORS.primary,
  },
  noteInput: {
    height: 88,
    textAlignVertical: 'top',
  },

  catList: {
    paddingBottom: SPACING.sm,
    gap: SPACING.sm,
    flexDirection: 'row',
  },
  catItem: {
    alignItems: 'center',
    padding: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgCard,
    gap: 4,
    minWidth: 72,
  },
  catItemIcon: { fontSize: 22 },
  catItemName: { ...FONTS.labelSmall },

  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.sm,
  },
  dateArrow:     { padding: SPACING.sm },
  dateArrowText: { fontSize: 24, color: COLORS.textPrimary, fontWeight: '300' },
  dateLabel: {
    ...FONTS.bodyLarge,
    color: COLORS.textPrimary,
    fontWeight: '600',
    flex: 1,
    textAlign: 'center',
  },

  submitWrap: {
    marginTop: SPACING.xl,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
  },
  submitBtn: {
    paddingVertical: SPACING.md + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    ...FONTS.titleMedium,
    color: COLORS.textInverse,
    fontWeight: '700',
  },
});
