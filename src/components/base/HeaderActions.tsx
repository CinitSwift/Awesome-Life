import React from 'react';
import { TouchableOpacity, Text, View, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/providers/ThemeProvider';

/**
 * @interface HeaderIconButtonProps
 * @prop {LucideIcon} icon - The Lucide icon component to display.
 * @prop {() => void} onPress - Function to call when button is pressed.
 * @prop {string} [accessibilityLabel] - Accessibility label for the button.
 * @prop {ViewStyle} [style] - Optional custom styles for the button container.
 */
interface HeaderIconButtonProps {
  icon: LucideIcon;
  onPress: () => void;
  accessibilityLabel?: string;
  style?: ViewStyle;
}

/**
 * A standardized icon-only button for use in Header rightAction.
 * @param {HeaderIconButtonProps} props - The props for the component.
 * @returns {React.ReactElement} A styled icon button.
 */
export const HeaderIconButton: React.FC<HeaderIconButtonProps> = ({
  icon: Icon,
  onPress,
  accessibilityLabel,
  style,
}) => {
  const { theme } = useTheme();

  return (
    <TouchableOpacity
      style={[
        styles.iconButton,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
        },
        style,
      ]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
    >
      <Icon size={20} color={theme.colors.text} />
    </TouchableOpacity>
  );
};

/**
 * @interface HeaderTextButtonProps
 * @prop {string} text - The text to display in the button.
 * @prop {() => void} onPress - Function to call when button is pressed.
 * @prop {LucideIcon} [leftIcon] - Optional icon to display on the left side of text.
 * @prop {ViewStyle} [style] - Optional custom styles for the button container.
 * @prop {TextStyle} [textStyle] - Optional custom styles for the text.
 */
interface HeaderTextButtonProps {
  text: string;
  onPress: () => void;
  leftIcon?: LucideIcon;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

/**
 * A standardized text button with optional left icon for use in Header rightAction.
 * @param {HeaderTextButtonProps} props - The props for the component.
 * @returns {React.ReactElement} A styled text button with optional icon.
 */
export const HeaderTextButton: React.FC<HeaderTextButtonProps> = ({
  text,
  onPress,
  leftIcon: LeftIcon,
  style,
  textStyle,
}) => {
  const { theme } = useTheme();

  return (
    <TouchableOpacity
      style={[
        styles.textButton,
        {
          backgroundColor: theme.colors.primary,
        },
        style,
      ]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
    >
      {LeftIcon && <LeftIcon size={16} color={theme.colors.background} />}
      <Text
        style={[
          styles.textButtonText,
          {
            color: theme.colors.background,
          },
          textStyle,
        ]}
      >
        {text}
      </Text>
    </TouchableOpacity>
  );
};

/**
 * @interface HeaderActionGroupProps
 * @prop {React.ReactNode} children - The action buttons to group together.
 * @prop {ViewStyle} [style] - Optional custom styles for the group container.
 */
interface HeaderActionGroupProps {
  children: React.ReactNode;
  style?: ViewStyle;
}

/**
 * A container for grouping multiple header actions with consistent spacing.
 * @param {HeaderActionGroupProps} props - The props for the component.
 * @returns {React.ReactElement} A container for header actions.
 */
export const HeaderActionGroup: React.FC<HeaderActionGroupProps> = ({ children, style }) => {
  return <View style={[styles.actionGroup, style]}>{children}</View>;
};

const styles = StyleSheet.create({
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  textButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    height: 36,
    borderRadius: 18,
    gap: 6,
  },
  textButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  actionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
