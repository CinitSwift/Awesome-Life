/**
 * Cottage-core color palettes for light and dark modes
 * Following the specification from spec.md
 */
export const colors = {
  light: {
    // Background colors
    background: '#FFFBF5', // Warm Cream
    surface: '#F7F0E8', // Lighter Cream
    surfaceVariant: '#E8DFD5', // Card variations

    // Text colors
    text: '#5C4033', // Dark Earthy Brown
    textSecondary: '#A47C66', // Muted Brown

    // Primary accent colors
    primary: '#8DAA91', // Sage Green
    primaryVariant: '#7A9A7F', // Darker Sage Green
    secondary: '#A47C66', // Muted Brown
    accent: '#8DAA91', // Sage Green

    // Destructive/Alert colors
    destructive: '#D98B8B', // Muted Terracotta

    // Border and divider colors
    border: '#E0D6CE',
    cardBorder: '#E0D6CE',

    // Special highlight color
    highlight: '#D4AF37', // Warm Gold

    // Shadow color
    shadow: 'rgba(92, 64, 51, 0.15)', // Semi-transparent brown
  },

  dark: {
    // Background colors
    background: '#2E2522', // Very Dark Brown
    surface: '#3D3532', // Darker Charcoal Brown
    surfaceVariant: '#4A423F', // Card variations

    // Text colors
    text: '#E0D6CE', // Soft Off-White
    textSecondary: '#9E948E', // Muted Light Grey

    // Primary accent colors
    primary: '#3A5F45', // Deep Forest Green
    primaryVariant: '#2D4A36', // Darker Forest Green
    secondary: '#9E948E', // Muted Light Grey
    accent: '#3A5F45', // Deep Forest Green

    // Destructive/Alert colors
    destructive: '#8C4B4B', // Deep Russet

    // Border and divider colors
    border: '#5A524E',
    cardBorder: '#5A524E',

    // Special highlight color
    highlight: '#D4AF37', // Warm Gold

    // Shadow color
    shadow: 'rgba(92, 64, 51, 0.3)', // Semi-transparent brown
  },
};
