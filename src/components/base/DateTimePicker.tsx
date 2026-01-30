import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, ViewStyle } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTheme } from '@/providers/ThemeProvider';

interface DateTimePickerProps {
  value: Date;
  onChange: (date: Date) => void;
  mode?: 'date' | 'time' | 'datetime';
  label?: string;
  error?: string;
  placeholder?: string;
  containerStyle?: ViewStyle;
  required?: boolean;
  minimumDate?: Date;
  maximumDate?: Date;
}

/**
 * A themed date/time picker component with cottage-core styling.
 * Wraps the native DateTimePicker with consistent UI.
 */
export function DateTimePickerComponent({
  value,
  onChange,
  mode = 'datetime',
  label,
  error,
  placeholder,
  containerStyle,
  required = false,
  minimumDate,
  maximumDate,
}: DateTimePickerProps): React.ReactElement {
  const { theme } = useTheme();
  const [showPicker, setShowPicker] = useState(false);
  const [tempValue, setTempValue] = useState(value);

  const formatDisplayValue = (date: Date) => {
    switch (mode) {
      case 'date':
        return date.toLocaleDateString();
      case 'time':
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      case 'datetime':
        return `${date.toLocaleDateString()} ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      default:
        return date.toLocaleString();
    }
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowPicker(false);
    }

    if (selectedDate) {
      if (Platform.OS === 'ios') {
        setTempValue(selectedDate);
      } else {
        onChange(selectedDate);
      }
    }
  };

  const handleConfirm = () => {
    onChange(tempValue);
    setShowPicker(false);
  };

  const handleCancel = () => {
    setTempValue(value);
    setShowPicker(false);
  };

  return (
    <View style={[styles.container, containerStyle]}>
      {label && (
        <Text
          style={[
            styles.label,
            {
              color: theme.colors.text,
              fontSize: theme.typography.fontSize.sm,
              fontWeight: theme.typography.fontWeight.medium,
              marginBottom: theme.spacing.xs,
            },
          ]}
        >
          {label}
          {required && <Text style={{ color: theme.colors.destructive }}> *</Text>}
        </Text>
      )}

      <TouchableOpacity
        style={[
          styles.picker,
          {
            backgroundColor: theme.colors.background,
            borderRadius: theme.borderRadius.md,
            borderWidth: 1,
            borderColor: error ? theme.colors.destructive : theme.colors.border,
            padding: theme.spacing.md,
            minHeight: 44,
          },
        ]}
        onPress={() => setShowPicker(true)}
        accessibilityRole="button"
        accessibilityLabel={`Select ${mode}, current: ${formatDisplayValue(value)}`}
      >
        <View style={styles.pickerContent}>
          <Text
            style={[
              styles.pickerText,
              {
                color: theme.colors.text,
                fontSize: theme.typography.fontSize.md,
              },
            ]}
          >
            {formatDisplayValue(value)}
          </Text>
          <Text style={[styles.chevron, { color: theme.colors.textSecondary }]}>📅</Text>
        </View>
      </TouchableOpacity>

      {error && (
        <Text
          style={[
            styles.errorText,
            {
              color: theme.colors.destructive,
              fontSize: theme.typography.fontSize.xs,
              marginTop: theme.spacing.xs,
            },
          ]}
        >
          {error}
        </Text>
      )}

      {showPicker && (
        <>
          {Platform.OS === 'ios' ? (
            <View
              style={[
                styles.iosPickerContainer,
                {
                  backgroundColor: theme.colors.surface,
                  borderRadius: theme.borderRadius.md,
                  marginTop: theme.spacing.sm,
                  padding: theme.spacing.md,
                },
              ]}
            >
              <DateTimePicker
                value={tempValue}
                mode={mode}
                display="spinner"
                onChange={handleDateChange}
                minimumDate={minimumDate}
                maximumDate={maximumDate}
                style={styles.picker}
              />
              <View style={styles.iosButtonContainer}>
                <TouchableOpacity
                  style={[
                    styles.iosButton,
                    {
                      backgroundColor: theme.colors.border,
                      borderRadius: theme.borderRadius.sm,
                      padding: theme.spacing.sm,
                      marginRight: theme.spacing.sm,
                    },
                  ]}
                  onPress={handleCancel}
                >
                  <Text style={[styles.iosButtonText, { color: theme.colors.text }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.iosButton,
                    {
                      backgroundColor: theme.colors.primary,
                      borderRadius: theme.borderRadius.sm,
                      padding: theme.spacing.sm,
                    },
                  ]}
                  onPress={handleConfirm}
                >
                  <Text style={[styles.iosButtonText, { color: theme.colors.background }]}>
                    Confirm
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <DateTimePicker
              value={value}
              mode={mode}
              display="default"
              onChange={handleDateChange}
              minimumDate={minimumDate}
              maximumDate={maximumDate}
            />
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    // Container styles applied through theme
  },
  label: {
    // Label styles applied through theme
  },
  picker: {
    justifyContent: 'center',
  },
  pickerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerText: {
    flex: 1,
  },
  chevron: {
    fontSize: 16,
    marginLeft: 8,
  },
  errorText: {
    // Error text styles applied through theme
  },
  iosPickerContainer: {
    // iOS picker container styles applied through theme
  },
  iosButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 16,
  },
  iosButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  iosButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
});
