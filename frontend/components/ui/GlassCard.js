import React from 'react';
import { View, StyleSheet } from 'react-native';
import { COLORS, RADIUS, SHADOWS } from '../../constants/theme';

/**
 * Glass-morphism card with subtle border and elevation shadow.
 * @param {object} props
 * @param {React.ReactNode} props.children
 * @param {object}  [props.style] - Additional styles
 * @param {boolean} [props.elevated=false] - Deeper shadow
 * @param {string}  [props.accentColor]   - Left border accent
 */
export default function GlassCard({
  children,
  style,
  elevated = false,
  accentColor,
}) {
  return (
    <View
      style={[
        styles.card,
        elevated && styles.elevated,
        accentColor && { borderLeftColor: accentColor, borderLeftWidth: 3 },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.bgCard,
    borderRadius:    RADIUS.lg,
    borderWidth:     1,
    borderColor:     COLORS.border,
    overflow:        'hidden',
    ...SHADOWS.sm,
  },
  elevated: {
    backgroundColor: COLORS.bgElevated,
    ...SHADOWS.md,
  },
});
