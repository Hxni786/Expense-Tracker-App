import React from 'react';
import { Text } from 'react-native';
import { COLORS } from '../../constants/theme';

/**
 * Renders a monetary amount with consistent formatting.
 * @param {object} props
 * @param {number} props.amount
 * @param {string} [props.currency='$']
 * @param {string} [props.size='md']  - 'sm' | 'md' | 'lg' | 'xl'
 * @param {string} [props.color]
 * @param {object} [props.style]
 */
export default function AmountText({
  amount,
  currency = '$',
  size = 'md',
  color = COLORS.textPrimary,
  style,
  ...rest
}) {
  const sizeMap = { sm: 14, md: 18, lg: 24, xl: 36 };
  const fontSize = sizeMap[size] || 18;

  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(amount));

  return (
    <Text
      style={[{ fontSize, fontWeight: '700', color, letterSpacing: -0.5 }, style]}
      {...rest}
    >
      {currency}{formatted}
    </Text>
  );
}
