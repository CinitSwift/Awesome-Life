import { useTheme } from '@/providers/ThemeProvider';
import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';

/**
 * @interface PixelCardProps
 * @prop {React.ReactNode} children - Content to display inside the card
 * @prop {ViewStyle} [style] - Additional styles to apply to the card
 * @prop {'small' | 'medium' | 'large'} [padding='medium'] - Padding size preset
 * @prop {boolean} [elevated=true] - Whether to show elevation shadow
 * @prop {boolean} [interactive=false] - Whether the card should have interactive hover states
 */
interface PixelCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  padding?: 'small' | 'medium' | 'large';
  elevated?: boolean;
  interactive?: boolean;
}

/**
 * A pixel-art styled card component with custom borders and shadows.
 * Provides a consistent container for content throughout the app.
 * @param {PixelCardProps} props - The props for the component
 * @returns {React.ReactElement} A styled card container
 */
export const PixelCard: React.FC<PixelCardProps> = ({
  children,
  style,
  padding = 'medium',
  elevated = true,
  interactive = false,
}) => {
  const { theme } = useTheme();

  const paddingSize = {
    small: 12,
    medium: 16,
    large: 20,
  }[padding];

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.cardBorder,
          padding: paddingSize,
        },
        elevated && styles.elevated,
        interactive && styles.interactive,
        style,
      ]}
    >
      {/* Pixel border corners */}
      <View style={[styles.cornerTopLeft, { backgroundColor: theme.colors.cardBorder }]} />
      <View style={[styles.cornerTopRight, { backgroundColor: theme.colors.cardBorder }]} />
      <View style={[styles.cornerBottomLeft, { backgroundColor: theme.colors.cardBorder }]} />
      <View style={[styles.cornerBottomRight, { backgroundColor: theme.colors.cardBorder }]} />

      {/* Main content */}
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderWidth: 2,
    borderRadius: 8,
    position: 'relative',
  },
  elevated: {
    elevation: 4,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  interactive: {
    // Could add interactive states in the future
  },
  // Pixel-art style corners
  cornerTopLeft: {
    position: 'absolute',
    top: -2,
    left: -2,
    width: 4,
    height: 4,
  },
  cornerTopRight: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 4,
    height: 4,
  },
  cornerBottomLeft: {
    position: 'absolute',
    bottom: -2,
    left: -2,
    width: 4,
    height: 4,
  },
  cornerBottomRight: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 4,
    height: 4,
  },
});
