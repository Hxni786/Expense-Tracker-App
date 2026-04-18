/**
 * @fileoverview Metro bundler configuration for Expo SDK 54.
 * Enables SVG transformer required by react-native-chart-kit.
 */

const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Allow SVG imports (used internally by react-native-svg / chart-kit)
config.transformer.babelTransformerPath = require.resolve(
  'react-native-svg-transformer'
);
config.resolver.assetExts  = config.resolver.assetExts.filter(ext => ext !== 'svg');
config.resolver.sourceExts = [...config.resolver.sourceExts, 'svg'];

module.exports = config;
