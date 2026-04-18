/**
 * @fileoverview HomeScreen – Dashboard with monthly overview,
 * spending summary, and recent transaction list.
 */

import React, { useCallback, useMemo, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  RefreshControl, ActivityIndicator, Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useExpenses } from '../context/ExpenseContext';
import GlassCard      from './ui/GlassCard';
import AmountText     from './ui/AmountText';
import {
  COLORS, FONTS, SPACING, RADIUS, MONTH_NAMES_FULL,
} from '../constants/theme';

const { width: SCREEN_W } = Dimensions.get('window');

// ─── Sub-components ──────────────────────────────────────────

/**
 * Month/Year selector pill row.
 */
function PeriodSelector({ month, year, onChange }) {
  const handlePrev = () => {
    if (month === 1) onChange(12, year - 1);
    else             onChange(month - 1, year);
  };
  const handleNext = () => {
    const now = new Date();
    // Prevent navigating into future
    if (year === now.getFullYear() && month === now.getMonth() + 1) return;
    if (month === 12) onChange(1, year + 1);
    else              onChange(month + 1, year);
  };

  const isCurrentMonth = (() => {
    const now = new Date();
    return year === now.getFullYear() && month === now.getMonth() + 1;
  })();

  return (
    <View style={styles.periodRow}>
      <TouchableOpacity onPress={handlePrev} style={styles.arrowBtn} activeOpacity={0.7}>
        <Text style={styles.arrowText}>‹</Text>
      </TouchableOpacity>

      <View style={styles.periodLabel}>
        <Text style={styles.periodText}>{MONTH_NAMES_FULL[month - 1]} {year}</Text>
        {isCurrentMonth && (
          <View style={styles.nowBadge}>
            <Text style={styles.nowBadgeText}>NOW</Text>
          </View>
        )}
      </View>

      <TouchableOpacity
        onPress={handleNext}
        style={[styles.arrowBtn, isCurrentMonth && styles.arrowDisabled]}
        activeOpacity={isCurrentMonth ? 1 : 0.7}
      >
        <Text style={[styles.arrowText, isCurrentMonth && { opacity: 0.2 }]}>›</Text>
      </TouchableOpacity>
    </View>
  );
}

/**
 * Hero spending card at the top.
 */
function SpendingHero({ total, count }) {
  return (
    <LinearGradient
      colors={['#1E1830', '#0F0F1E']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.heroGradient}
    >
      {/* Decorative glow */}
      <View style={styles.heroGlow} />

      <Text style={styles.heroLabel}>TOTAL SPENT</Text>
      <AmountText amount={total} size="xl" color={COLORS.primary} style={styles.heroAmount} />

      <View style={styles.heroMeta}>
        <View style={styles.heroMetaItem}>
          <Text style={styles.heroMetaValue}>{count}</Text>
          <Text style={styles.heroMetaKey}>transactions</Text>
        </View>
        <View style={styles.heroDivider} />
        <View style={styles.heroMetaItem}>
          <Text style={styles.heroMetaValue}>
            {count > 0 ? `$${(total / count).toFixed(0)}` : '—'}
          </Text>
          <Text style={styles.heroMetaKey}>avg per txn</Text>
        </View>
      </View>
    </LinearGradient>
  );
}

/**
 * Single transaction row.
 */
const TransactionRow = React.memo(function TransactionRow({ item, onPress }) {
  return (
    <TouchableOpacity onPress={() => onPress(item)} activeOpacity={0.75}>
      <GlassCard style={styles.txRow} accentColor={item.category_color}>
        <View style={styles.txIconWrap}>
          <Text style={styles.txIcon}>{item.category_icon}</Text>
        </View>
        <View style={styles.txInfo}>
          <Text style={styles.txTitle} numberOfLines={1}>{item.title}</Text>
          <Text style={styles.txMeta}>
            {item.category_name} · {new Date(item.expense_date).toLocaleDateString('en-US', {
              month: 'short', day: 'numeric',
            })}
          </Text>
        </View>
        <AmountText amount={item.amount} size="sm" color={COLORS.danger} />
      </GlassCard>
    </TouchableOpacity>
  );
});

// ─── Screen ───────────────────────────────────────────────────

export default function HomeScreen({ navigation }) {
  const {
    expenses, loading, error,
    totalThisMonth,
    selectedMonth, selectedYear,
    fetchExpenses, setPeriod,
    deleteExpense,
  } = useExpenses();

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchExpenses();
    setRefreshing(false);
  }, [fetchExpenses]);

  const handlePeriodChange = useCallback((m, y) => {
    setPeriod(m, y);
  }, [setPeriod]);

  // Top 3 categories by spend (for quick insight strip)
  const topCategories = useMemo(() => {
    const map = {};
    expenses.forEach(e => {
      if (!map[e.category_id]) {
        map[e.category_id] = {
          name: e.category_name,
          icon: e.category_icon,
          color: e.category_color,
          total: 0,
        };
      }
      map[e.category_id].total += Number(e.amount);
    });
    return Object.values(map)
      .sort((a, b) => b.total - a.total)
      .slice(0, 3);
  }, [expenses]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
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
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>SpendWise</Text>
            <Text style={styles.subGreeting}>Track every penny with clarity</Text>
          </View>
          <TouchableOpacity
            style={styles.addFab}
            onPress={() => navigation.navigate('AddExpense')}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={[COLORS.primary, COLORS.primaryDark]}
              style={styles.fabGradient}
            >
              <Text style={styles.fabIcon}>+</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Period Selector */}
        <PeriodSelector
          month={selectedMonth}
          year={selectedYear}
          onChange={handlePeriodChange}
        />

        {/* Hero */}
        <SpendingHero total={totalThisMonth} count={expenses.length} />

        {/* Top Categories strip */}
        {topCategories.length > 0 && (
          <View style={styles.catStripRow}>
            {topCategories.map(cat => (
              <GlassCard key={cat.name} style={styles.catChip}>
                <Text style={styles.catChipIcon}>{cat.icon}</Text>
                <Text style={styles.catChipName} numberOfLines={1}>{cat.name}</Text>
                <Text style={[styles.catChipAmount, { color: cat.color }]}>
                  ${cat.total.toFixed(0)}
                </Text>
              </GlassCard>
            ))}
          </View>
        )}

        {/* Transactions */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Transactions</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Reports')}>
            <Text style={styles.seeAll}>Reports →</Text>
          </TouchableOpacity>
        </View>

        {loading && !refreshing && (
          <ActivityIndicator color={COLORS.primary} style={{ marginVertical: SPACING.xl }} />
        )}

        {error && (
          <GlassCard style={styles.errorCard}>
            <Text style={styles.errorText}>⚠️  {error}</Text>
            <TouchableOpacity onPress={fetchExpenses} style={styles.retryBtn}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </GlassCard>
        )}

        {!loading && !error && expenses.length === 0 && (
          <GlassCard style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>🏖️</Text>
            <Text style={styles.emptyTitle}>No expenses yet</Text>
            <Text style={styles.emptySubtitle}>
              Tap + to add your first expense for{' '}
              {MONTH_NAMES_FULL[selectedMonth - 1]}
            </Text>
          </GlassCard>
        )}

        {expenses.map(item => (
          <TransactionRow
            key={item.id}
            item={item}
            onPress={exp => navigation.navigate('ExpenseDetail', { expense: exp })}
          />
        ))}

        <View style={{ height: SPACING.xxl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: SPACING.md },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: SPACING.sm,
    marginBottom: SPACING.md,
  },
  greeting: {
    ...FONTS.displaySmall,
    color: COLORS.textPrimary,
  },
  subGreeting: {
    ...FONTS.bodyMedium,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  addFab: {
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
  },
  fabGradient: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabIcon: {
    fontSize: 28,
    color: COLORS.textInverse,
    fontWeight: '300',
    lineHeight: 32,
  },

  // Period selector
  periodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  arrowBtn: {
    padding: SPACING.sm,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.bgGlass,
  },
  arrowDisabled: { opacity: 0.3 },
  arrowText: {
    fontSize: 24,
    color: COLORS.textPrimary,
    fontWeight: '300',
    lineHeight: 26,
  },
  periodLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: SPACING.md,
    gap: SPACING.sm,
  },
  periodText: {
    ...FONTS.titleLarge,
    color: COLORS.textPrimary,
  },
  nowBadge: {
    backgroundColor: COLORS.primaryGlow,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  nowBadgeText: {
    ...FONTS.labelSmall,
    color: COLORS.primary,
  },

  // Hero card
  heroGradient: {
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(201,168,76,0.15)',
  },
  heroGlow: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: COLORS.primaryGlow,
    top: -80,
    right: -60,
  },
  heroLabel: {
    ...FONTS.labelLarge,
    color: COLORS.textMuted,
    marginBottom: SPACING.xs,
  },
  heroAmount: {
    marginBottom: SPACING.md,
  },
  heroMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroMetaItem: { alignItems: 'flex-start' },
  heroMetaValue: {
    ...FONTS.titleMedium,
    color: COLORS.textPrimary,
  },
  heroMetaKey: {
    ...FONTS.bodyMedium,
    color: COLORS.textMuted,
  },
  heroDivider: {
    width: 1,
    height: 28,
    backgroundColor: COLORS.border,
    marginHorizontal: SPACING.md,
  },

  // Category chips
  catStripRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  catChip: {
    flex: 1,
    padding: SPACING.sm,
    alignItems: 'center',
    gap: 4,
  },
  catChipIcon: { fontSize: 22 },
  catChipName: {
    ...FONTS.labelSmall,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  catChipAmount: {
    ...FONTS.bodyMedium,
    fontWeight: '700',
  },

  // Section header
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    ...FONTS.titleMedium,
    color: COLORS.textPrimary,
  },
  seeAll: {
    ...FONTS.bodyMedium,
    color: COLORS.primary,
  },

  // Transaction row
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    gap: SPACING.sm,
  },
  txIconWrap: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.bgGlass,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txIcon: { fontSize: 20 },
  txInfo: { flex: 1 },
  txTitle: {
    ...FONTS.bodyLarge,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  txMeta: {
    ...FONTS.bodyMedium,
    color: COLORS.textMuted,
    marginTop: 2,
  },

  // States
  errorCard: {
    padding: SPACING.lg,
    alignItems: 'center',
    marginVertical: SPACING.md,
  },
  errorText: {
    ...FONTS.bodyLarge,
    color: COLORS.danger,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  retryBtn: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.primaryGlow,
    borderRadius: RADIUS.pill,
  },
  retryText: {
    ...FONTS.labelLarge,
    color: COLORS.primary,
  },
  emptyCard: {
    padding: SPACING.xxl,
    alignItems: 'center',
    marginVertical: SPACING.md,
  },
  emptyIcon:     { fontSize: 48, marginBottom: SPACING.md },
  emptyTitle:    { ...FONTS.titleLarge, color: COLORS.textPrimary, marginBottom: SPACING.sm },
  emptySubtitle: { ...FONTS.bodyMedium, color: COLORS.textMuted, textAlign: 'center' },
});
