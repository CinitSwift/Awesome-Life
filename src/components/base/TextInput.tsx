import React, { forwardRef } from 'react';
import {
  TextInput as RNTextInput,
  View,
  Text,
  StyleSheet,
  TextInputProps as RNTextInputProps,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { useTheme } from '@/providers/ThemeProvider';

interface TextInputProps extends Omit<RNTextInputProps, 'style'> {
  label?: string;
  error?: string;
  helperText?: string;
  variant?: 'default' | 'outlined';
  size?: 'sm' | 'md' | 'lg';
  containerStyle?: ViewStyle;
  style?: TextStyle;
  required?: boolean;
}

/**
 * A themed text input component with cottage-core styling.
 * Supports labels, error states, and helper text.
 */
export const TextInput = forwardRef<RNTextInput, TextInputProps>(
  (
    {
      label,
      error,
      helperText,
      variant = 'default',
      size = 'md',
      containerStyle,
      style,
      required = false,
      ...props
    },
    ref
  ) => {
    const { theme } = useTheme();

    // Build input styles with theme integration
    const inputStyles = [
      styles.input,
      size === 'sm' ? styles.inputSm : size === 'lg' ? styles.inputLg : styles.inputMd,
      {
        color: theme.colors.text,
        backgroundColor: variant === 'outlined' ? 'transparent' : theme.colors.surface,
        borderColor: error
          ? theme.colors.destructive
          : variant === 'outlined'
            ? theme.colors.border
            : 'transparent',
        borderWidth: variant === 'outlined' || error ? 2 : 0,
      },
      style,
    ];

    return (
      <View style={[styles.container, containerStyle]}>
        {label && (
          <Text
            style={[
              styles.label,
              {
                color: error ? theme.colors.destructive : theme.colors.text,
                fontSize: theme.typography.fontSize.sm,
                fontWeight: theme.typography.fontWeight.medium,
              },
            ]}
          >
            {label}{' '}
            {required && (
              <Text style={[styles.required, { color: theme.colors.destructive }]}>*</Text>
            )}
          </Text>
        )}

        <RNTextInput
          ref={ref}
          style={inputStyles}
          placeholderTextColor={theme.colors.textSecondary}
          {...props}
        />

        {error && (
          <Text
            style={[
              styles.errorText,
              {
                color: theme.colors.destructive,
                fontSize: theme.typography.fontSize.xs,
              },
            ]}
          >
            {error}
          </Text>
        )}

        {helperText && !error && (
          <Text
            style={[
              styles.helperText,
              {
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSize.xs,
              },
            ]}
          >
            {helperText}
          </Text>
        )}
      </View>
    );
  }
);

TextInput.displayName = 'TextInput';

const styles = StyleSheet.create({
  container: {
    // Container wrapper
  },
  label: {
    marginBottom: 6,
  },
  required: {
    // Required asterisk styling applied through theme
  },
  input: {
    borderRadius: 12,
    fontWeight: '400',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  inputSm: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: 14,
    minHeight: 36,
  },
  inputMd: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 16,
    minHeight: 48,
  },
  inputLg: {
    paddingVertical: 18,
    paddingHorizontal: 20,
    fontSize: 18,
    minHeight: 56,
  },
  errorText: {
    marginTop: 6,
  },
  helperText: {
    marginTop: 4,
  },
});
