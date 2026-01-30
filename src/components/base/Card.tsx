import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';

interface CardProps {
  children: React.ReactNode;
  variant?: 'default' | 'elevated' | 'outlined';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  style?: ViewStyle;
}

/**
 * A themed card component with cottage-core styling.
 * Provides consistent surface styling for content containers.
 */
export function Card({
  children,
  variant = 'default',
  padding = 'md',
  style,
}: CardProps): React.ReactElement {
  // All styles are pre-computed and static
  const styleArray: ViewStyle[] = [styles.base];

  // Add variant styles
  if (variant === 'elevated') {
    styleArray.push(styles.elevated);
  } else if (variant === 'outlined') {
    styleArray.push(styles.outlined);
  }

  // Add padding styles
  if (padding === 'sm') {
    styleArray.push(styles.paddingSm);
  } else if (padding === 'md') {
    styleArray.push(styles.paddingMd);
  } else if (padding === 'lg') {
    styleArray.push(styles.paddingLg);
  }

  // Add custom styles last
  if (style) {
    styleArray.push(style);
  }

  return <View style={styleArray}>{children}</View>;
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: '#F7F0E8',
    borderRadius: 8,
  },
  elevated: {
    shadowColor: '#5C4033',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  outlined: {
    backgroundColor: '#FFFBF5',
    borderWidth: 1,
    borderColor: '#E0D6CE',
  },
  paddingSm: {
    padding: 8,
  },
  paddingMd: {
    padding: 16,
  },
  paddingLg: {
    padding: 24,
  },
});
