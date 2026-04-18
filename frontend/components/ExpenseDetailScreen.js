/**
 * @fileoverview ExpenseDetailScreen – Full detail view of a single expense
 * with options to edit or delete.
 */

import React, { useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useExpenses } from '../context/ExpenseContext';
import GlassCard       from './ui/GlassCard';
import AmountText      from './ui/AmountText';
import { COLORS, FONTS, SPACING, RADIUS } from '../constants/theme';

export default function ExpenseDetailScreen({ route, navigation }) {
  const { expense } = route.params;
  const { deleteExpense } = useExpenses();

  const handleDelete = useCallback(() => {
    Alert.alert(
      'Delete Expense',
      `Are you sure you want to delete "${expense.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteExpense(expense.id);
              navigation.goBack();
            } catch (err) {
              Alert.alert('Error', err.message);
            }
          },
        },
      ]
    );
  }, [expense, deleteExpense, navigation]);

  const formattedDate = new Date(expense.expense_date + 'T00:00:00')
    .toLocaleDateString('en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    });

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <LinearGradient
          colors={['#1E1830', '#0A0A15']}
          style={styles.hero}
        >
          <View style={[styles.catBadge, { backgroundColor: `${expense.category_color}22` }]}>
            <Text style={styles.catIcon}>{expense.category_icon}</Text>
            <Text style={[styles.catName, { color: expense.category_color }]}>
              {expense.category_name}
            </Text>
          </View>
          <Text style={styles.heroTitle}>{expense.title}</Text>
          <AmountText amount={expense.amount} size="xl" color={COLORS.primary} />
        </LinearGradient>

        {/* Details */}
        <GlassCard elevated style={styles.detailCard}>
          <DetailRow label="📅  Date"     value={formattedDate} />
          <View style={styles.divider} />
          <DetailRow label="🏷️  Category" value={expense.category_name} />
          {expense.note && (
            <>
              <View style={styles.divider} />
              <DetailRow label="📝  Note" value={expense.note} />
            </>
          )}
          <View style={styles.divider} />
          <DetailRow
            label="⏱️  Added"
            value={new Date(expense.created_at).toLocaleString('en-US', {
              month: 'short', day: 'numeric', year: 'numeric',
              hour: '2-digit', minute: '2-digit',
            })}
          />
        </GlassCard>

        {/* Actions */}
        <TouchableOpacity
          style={styles.editBtn}
          onPress={() => navigation.navigate('AddExpense', { expense })}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={[COLORS.primary, COLORS.primaryDark]}
            style={styles.btnGradient}
          >
            <Text style={styles.btnText}>✏️  Edit Expense</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={handleDelete}
          activeOpacity={0.8}
        >
          <Text style={styles.deleteBtnText}>🗑  Delete Expense</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function DetailRow({ label, value }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue} numberOfLines={3}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe:    { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: SPACING.md, paddingBottom: SPACING.xxl },

  hero: {
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    alignItems: 'center',
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: 'rgba(201,168,76,0.12)',
    gap: SPACING.sm,
  },
  catBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.pill,
  },
  catIcon: { fontSize: 18 },
  catName: { ...FONTS.labelLarge },
  heroTitle: {
    ...FONTS.displaySmall,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },

  detailCard: {
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: SPACING.sm,
    gap: SPACING.md,
  },
  detailLabel: { ...FONTS.bodyMedium, color: COLORS.textMuted, flex: 1 },
  detailValue: { ...FONTS.bodyLarge, color: COLORS.textPrimary, flex: 2, textAlign: 'right', fontWeight: '500' },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },

  editBtn: {
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    marginBottom: SPACING.md,
  },
  btnGradient: {
    padding: SPACING.md,
    alignItems: 'center',
  },
  btnText: {
    ...FONTS.titleMedium,
    color: COLORS.textInverse,
    fontWeight: '700',
  },
  deleteBtn: {
    padding: SPACING.md,
    alignItems: 'center',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: `${COLORS.danger}44`,
    backgroundColor: `${COLORS.danger}11`,
  },
  deleteBtnText: {
    ...FONTS.titleMedium,
    color: COLORS.danger,
    fontWeight: '600',
  },
});
