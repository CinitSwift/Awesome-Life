import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
  ActivityIndicator,
} from 'react-native';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'destructive';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

/**
 * A theme-aware, reusable button component with cottage-core styling.
 * Supports multiple variants, sizes, and states.
 */
export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  style,
  textStyle,
  accessibilityLabel,
  accessibilityHint,
}: ButtonProps): React.ReactElement {
  const isDisabled = disabled || loading;

  // Build button styles array
  const buttonStyles: ViewStyle[] = [styles.base];

  // Add size styles
  if (size === 'sm') {
    buttonStyles.push(styles.sizeSm);
  } else if (size === 'lg') {
    buttonStyles.push(styles.sizeLg);
  } else {
    buttonStyles.push(styles.sizeMd);
  }

  // Add variant styles
  if (isDisabled) {
    buttonStyles.push(styles.disabled);
  } else if (variant === 'secondary') {
    buttonStyles.push(styles.secondary);
  } else if (variant === 'destructive') {
    buttonStyles.push(styles.destructive);
  } else {
    buttonStyles.push(styles.primary);
  }

  // Add custom styles
  if (style) {
    buttonStyles.push(style);
  }

  // Build text styles array
  const textStyles: TextStyle[] = [styles.text];

  if (isDisabled) {
    textStyles.push(styles.textDisabled);
  } else if (variant === 'secondary') {
    textStyles.push(styles.textSecondary);
  } else {
    textStyles.push(styles.textLight);
  }

  if (textStyle) {
    textStyles.push(textStyle);
  }

  const handlePress = () => {
    if (!isDisabled) {
      onPress();
    }
  };

  return (
    <TouchableOpacity
      style={buttonStyles}
      onPress={handlePress}
      disabled={isDisabled}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isDisabled }}
    >
      {loading ? (
        <ActivityIndicator size="small" color={isDisabled ? '#A47C66' : '#FFFBF5'} />
      ) : (
        <Text style={textStyles}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    borderRadius: 8,
    shadowColor: '#5C4033',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  // Size styles
  sizeSm: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    minHeight: 32,
  },
  sizeMd: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    minHeight: 44,
  },
  sizeLg: {
    paddingVertical: 16,
    paddingHorizontal: 32,
    minHeight: 52,
  },
  // Variant styles
  primary: {
    backgroundColor: '#8DAA91',
  },
  secondary: {
    backgroundColor: '#F7F0E8',
  },
  destructive: {
    backgroundColor: '#D98B8B',
  },
  disabled: {
    backgroundColor: '#E0D6CE',
    opacity: 0.6,
  },
  // Text styles
  text: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  textLight: {
    color: '#FFFBF5',
  },
  textSecondary: {
    color: '#5C4033',
  },
  textDisabled: {
    color: '#A47C66',
  },
});
