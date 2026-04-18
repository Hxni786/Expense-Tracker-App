/**
 * @fileoverview ReportsScreen – Visual analytics with:
 *   • Pie chart breakdown by category
 *   • Bar chart 6-month spending trend
 *   • Category detail rows with percentage bars
 */

import React, {
  useState, useEffect, useCallback, useMemo,
} from 'react';
import {
  View, Text, ScrollView, StyleSheet, Dimensions,
  ActivityIndicator, TouchableOpacity, RefreshControl,
} from 'react-native';
import { PieChart, LineChart } from 'react-native-chart-kit';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

import { api }            from '../constants/api';
import GlassCard          from './ui/GlassCard';
import AmountText         from './ui/AmountText';
import { useExpenses }    from '../context/ExpenseContext';
import {
  COLORS, FONTS, SPACING, RADIUS,
  MONTH_NAMES, MONTH_NAMES_FULL,
} from '../constants/theme';

const { width: SCREEN_W } = Dimensions.get('window');
const CHART_W = SCREEN_W - SPACING.md * 2;

// ─── Chart config ─────────────────────────────────────────────

const BASE_CHART_CFG = {
  backgroundColor:             'transparent',
  backgroundGradientFrom:      COLORS.bgCard,
  backgroundGradientTo:        COLORS.bgCard,
  backgroundGradientFromOpacity: 0,
  backgroundGradientToOpacity:   0,
  color:    (opacity = 1) => `rgba(201, 168, 76, ${opacity})`,
  labelColor: () => COLORS.textSecondary,
  strokeWidth:    2,
  barPercentage:  0.55,
  useShadowColorFromDataset: false,
  decimalPlaces: 0,
  propsForBackgroundLines: {
    strokeDasharray: '',
    stroke: COLORS.border,
    strokeWidth: 0.5,
  },
};

// ─── Sub-components ──────────────────────────────────────────

function TabPill({ label, active, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.75}>
      <View style={[styles.tabPill, active && styles.tabPillActive]}>
        <Text style={[styles.tabPillText, active && styles.tabPillTextActive]}>
          {label}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

/** Category row: icon, name, amount, percentage bar */
function CategoryRow({ item, grandTotal }) {
  const pct = grandTotal > 0 ? (item.total_amount / grandTotal) * 100 : 0;
  return (
    <GlassCard style={styles.catRow} accentColor={item.color}>
      <View style={styles.catRowTop}>
        <View style={styles.catRowLeft}>
          <Text style={styles.catRowIcon}>{item.icon}</Text>
          <View>
            <Text style={styles.catRowName}>{item.name}</Text>
            <Text style={styles.catRowCount}>{item.transaction_count} txns</Text>
          </View>
        </View>
        <View style={styles.catRowRight}>
          <AmountText amount={item.total_amount} size="sm" color={COLORS.textPrimary} />
          <Text style={[styles.catPct, { color: item.color }]}>{pct.toFixed(1)}%</Text>
        </View>
      </View>
      {/* Progress bar */}
      <View style={styles.progressBg}>
        <View style={[
          styles.progressFill,
          { width: `${Math.min(pct, 100)}%`, backgroundColor: item.color },
        ]} />
      </View>
    </GlassCard>
  );
}

// ─── Screen ───────────────────────────────────────────────────

export default function ReportsScreen() {
  const { selectedMonth, selectedYear } = useExpenses();

  const [tab,          setTab]          = useState('category'); // 'category' | 'trend'
  const [catData,      setCatData]      = useState([]);
  const [trendData,    setTrendData]    = useState([]);
  const [grandTotal,   setGrandTotal]   = useState(0);
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState(null);
  const [refreshing,   setRefreshing]   = useState(false);

  const loadCategoryReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, meta } = await api.getCategoryReport(selectedMonth, selectedYear);
      setCatData(data.filter(d => d.total_amount > 0));
      setGrandTotal(meta.grandTotal);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, selectedYear]);

  const loadTrendReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.getTrendReport(6);
      setTrendData(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab === 'category') loadCategoryReport();
    else                    loadTrendReport();
  }, [tab, loadCategoryReport, loadTrendReport]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    if (tab === 'category') await loadCategoryReport();
    else                    await loadTrendReport();
    setRefreshing(false);
  }, [tab, loadCategoryReport, loadTrendReport]);

  // ── Pie chart data ──
  const pieData = useMemo(() =>
    catData.slice(0, 7).map((item, i) => ({
      name:  item.name.split(' ')[0],
      amount: item.total_amount,
      color: item.color || COLORS.chart[i % COLORS.chart.length],
      legendFontColor: COLORS.textSecondary,
      legendFontSize:  11,
    })),
  [catData]);

  // ── Bar chart data ──
  const barData = useMemo(() => {
    if (!trendData.length) return null;
    return {
      labels: trendData.map(d => MONTH_NAMES[d.month - 1]),
      datasets: [{
        data: trendData.map(d => Number(d.total_amount) || 0),
      }],
    };
  }, [trendData]);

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
        <Text style={styles.screenTitle}>Analytics</Text>
        <Text style={styles.screenSub}>
          {MONTH_NAMES_FULL[selectedMonth - 1]} {selectedYear}
        </Text>

        {/* Tabs */}
        <View style={styles.tabRow}>
          <TabPill label="By Category"  active={tab === 'category'} onPress={() => setTab('category')} />
          <TabPill label="6-Month Trend" active={tab === 'trend'}    onPress={() => setTab('trend')} />
        </View>

        {loading && !refreshing && (
          <View style={styles.centerLoader}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Loading report…</Text>
          </View>
        )}

        {error && (
          <GlassCard style={styles.errorCard}>
            <Text style={styles.errorText}>⚠️  {error}</Text>
          </GlassCard>
        )}

        {/* ── Category Tab ── */}
        {!loading && !error && tab === 'category' && (
          <>
            {/* Summary pill */}
            <LinearGradient
              colors={['#1E1830', '#0F0F1E']}
              style={styles.summaryGradient}
            >
              <Text style={styles.summaryLabel}>TOTAL SPENT</Text>
              <AmountText amount={grandTotal} size="lg" color={COLORS.primary} />
              <Text style={styles.summaryCategories}>
                across {catData.length} categories
              </Text>
            </LinearGradient>

            {/* Pie chart */}
            {pieData.length > 0 && (
              <GlassCard style={styles.chartCard}>
                <Text style={styles.chartTitle}>Spending Breakdown</Text>
                <PieChart
                  data={pieData}
                  width={CHART_W - SPACING.md * 2}
                  height={200}
                  chartConfig={BASE_CHART_CFG}
                  accessor="amount"
                  backgroundColor="transparent"
                  paddingLeft="12"
                  absolute={false}
                  hasLegend
                />
              </GlassCard>
            )}

            {/* Category rows */}
            {catData.length === 0 && (
              <GlassCard style={styles.emptyCard}>
                <Text style={styles.emptyIcon}>📊</Text>
                <Text style={styles.emptyText}>No data for this period</Text>
              </GlassCard>
            )}
            {catData.map(item => (
              <CategoryRow key={item.id} item={item} grandTotal={grandTotal} />
            ))}
          </>
        )}

        {/* ── Trend Tab ── */}
        {!loading && !error && tab === 'trend' && (
          <>
            {barData && barData.datasets[0].data.some(v => v > 0) ? (
              <GlassCard style={styles.chartCard} interactive>
                <Text style={styles.chartTitle}>Spending Trend (6 Mo)</Text>
                <LineChart
                  data={barData}
                  width={CHART_W - SPACING.md * 2}
                  height={220}
                  chartConfig={{
                    ...BASE_CHART_CFG,
                    propsForDots: { r: '6', strokeWidth: '2', stroke: COLORS.primary },
                  }}
                  bezier
                  onDataPointClick={({ value, getColor }) => {
                    alert(`Spent: $${value.toLocaleString()}`);
                  }}
                  style={{
                    marginVertical: 8,
                    borderRadius: RADIUS.md,
                  }}
                />
              </GlassCard>
            ) : (
              <GlassCard style={styles.emptyCard}>
                <Text style={styles.emptyIcon}>📈</Text>
                <Text style={styles.emptyText}>No trend data available yet</Text>
              </GlassCard>
            )}

            {/* Trend summary cards */}
            {trendData.length > 0 && (
              <View style={styles.trendList}>
                {trendData.map((d, i) => (
                  <GlassCard key={i} style={styles.trendRow}>
                    <Text style={styles.trendMonth}>
                      {MONTH_NAMES_FULL[d.month - 1]} {d.year}
                    </Text>
                    <View style={styles.trendRight}>
                      <AmountText amount={d.total_amount} size="sm" color={COLORS.textPrimary} />
                      <Text style={styles.trendCount}>{d.transaction_count} txns</Text>
                    </View>
                  </GlassCard>
                ))}
              </View>
            )}
          </>
        )}

        <View style={{ height: SPACING.xxl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe:    { flex: 1, backgroundColor: COLORS.bg },
  scroll:  { flex: 1 },
  content: { paddingHorizontal: SPACING.md, paddingTop: SPACING.sm },

  screenTitle: {
    ...FONTS.displaySmall,
    color: COLORS.textPrimary,
  },
  screenSub: {
    ...FONTS.bodyMedium,
    color: COLORS.textMuted,
    marginBottom: SPACING.md,
  },

  // Tabs
  tabRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  tabPill: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgCard,
  },
  tabPillActive: {
    backgroundColor: COLORS.primaryGlow,
    borderColor: COLORS.primary,
  },
  tabPillText: {
    ...FONTS.labelLarge,
    color: COLORS.textMuted,
  },
  tabPillTextActive: {
    color: COLORS.primary,
  },

  // Summary
  summaryGradient: {
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    alignItems: 'center',
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: 'rgba(201,168,76,0.15)',
  },
  summaryLabel: {
    ...FONTS.labelLarge,
    color: COLORS.textMuted,
    marginBottom: SPACING.xs,
  },
  summaryCategories: {
    ...FONTS.bodyMedium,
    color: COLORS.textMuted,
    marginTop: SPACING.xs,
  },

  // Charts
  chartCard: {
    padding: SPACING.md,
    marginBottom: SPACING.md,
    overflow: 'hidden',
  },
  chartTitle: {
    ...FONTS.titleMedium,
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },

  // Category rows
  catRow: {
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  catRowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  catRowLeft:  { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, flex: 1 },
  catRowRight: { alignItems: 'flex-end' },
  catRowIcon:  { fontSize: 24 },
  catRowName:  { ...FONTS.bodyLarge, color: COLORS.textPrimary, fontWeight: '600' },
  catRowCount: { ...FONTS.bodyMedium, color: COLORS.textMuted },
  catPct:      { ...FONTS.labelSmall, marginTop: 2 },
  progressBg: {
    height: 4,
    backgroundColor: COLORS.bgGlass,
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: RADIUS.pill,
  },

  // Trend
  trendList: { gap: SPACING.sm },
  trendRow:  {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
  },
  trendMonth: { ...FONTS.bodyLarge, color: COLORS.textPrimary, fontWeight: '600' },
  trendRight: { alignItems: 'flex-end' },
  trendCount: { ...FONTS.bodyMedium, color: COLORS.textMuted },

  // States
  centerLoader: { alignItems: 'center', paddingVertical: SPACING.xxl },
  loadingText:  { ...FONTS.bodyMedium, color: COLORS.textMuted, marginTop: SPACING.md },
  errorCard: {
    padding: SPACING.lg,
    alignItems: 'center',
    marginVertical: SPACING.md,
  },
  errorText: { ...FONTS.bodyLarge, color: COLORS.danger, textAlign: 'center' },
  emptyCard: {
    padding: SPACING.xxl,
    alignItems: 'center',
    marginVertical: SPACING.md,
  },
  emptyIcon: { fontSize: 48, marginBottom: SPACING.md },
  emptyText: { ...FONTS.bodyLarge, color: COLORS.textMuted },
});
