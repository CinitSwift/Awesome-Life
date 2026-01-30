import { useTheme } from '@/providers/ThemeProvider';
import React, { useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { LucideIcon } from 'lucide-react-native';

/**
 * @interface PixelButtonProps
 * @prop {string} [title] - Text to display in the button
 * @prop {() => void} onPress - Function to call when the button is pressed
 * @prop {'primary' | 'secondary' | 'accent' | 'destructive'} [variant='primary'] - Visual style variant
 * @prop {'small' | 'medium' | 'large'} [size='medium'] - Size preset
 * @prop {boolean} [disabled=false] - Whether the button is disabled
 * @prop {ViewStyle} [style] - Additional styles for the button container
 * @prop {TextStyle} [textStyle] - Additional styles for the button text
 * @prop {LucideIcon} [icon] - Optional icon component to display
 * @prop {'left' | 'right'} [iconPosition='left'] - Position of the icon relative to text
 */
interface PixelButtonProps {
  title?: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'accent' | 'destructive';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  icon?: LucideIcon;
  iconPosition?: 'left' | 'right';
}

/**
 * A pixel-art styled button with press animations and multiple variants.
 * Follows the cottage-core aesthetic with custom borders and shadows.
 * @param {PixelButtonProps} props - The props for the component
 * @returns {React.ReactElement} A styled button component
 */
export const PixelButton: React.FC<PixelButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'medium',
  disabled = false,
  style,
  textStyle,
  icon: Icon,
  iconPosition = 'left',
}) => {
  const { theme } = useTheme();
  const scaleAnimation = useRef(new Animated.Value(1)).current;
  const shadowAnimation = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.parallel([
      Animated.spring(scaleAnimation, {
        toValue: 0.95,
        useNativeDriver: true,
      }),
      Animated.timing(shadowAnimation, {
        toValue: 0,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handlePressOut = () => {
    Animated.parallel([
      Animated.spring(scaleAnimation, {
        toValue: 1,
        friction: 3,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(shadowAnimation, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const sizeConfig = {
    small: {
      paddingVertical: 8,
      paddingHorizontal: 16,
      fontSize: 14,
      iconSize: 16,
    },
    medium: {
      paddingVertical: 12,
      paddingHorizontal: 24,
      fontSize: 16,
      iconSize: 20,
    },
    large: {
      paddingVertical: 16,
      paddingHorizontal: 32,
      fontSize: 18,
      iconSize: 24,
    },
  }[size];

  const variantColors = {
    primary: {
      background: theme.colors.primary,
      text: theme.colors.background,
      border: theme.colors.primaryVariant,
    },
    secondary: {
      background: theme.colors.surface,
      text: theme.colors.text,
      border: theme.colors.border,
    },
    accent: {
      background: theme.colors.accent,
      text: theme.colors.background,
      border: theme.colors.primaryVariant,
    },
    destructive: {
      background: theme.colors.destructive,
      text: theme.colors.background,
      border: '#B57575',
    },
  }[variant];

  const disabledColors = {
    background: theme.colors.surfaceVariant,
    text: theme.colors.textSecondary,
    border: theme.colors.border,
  };

  const colors = disabled ? disabledColors : variantColors;

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
    >
      <Animated.View
        style={[
          styles.container,
          {
            transform: [{ scale: scaleAnimation }],
          },
        ]}
      >
        {/* Shadow layer */}
        <Animated.View
          style={[
            styles.shadow,
            {
              backgroundColor: theme.colors.shadow,
              opacity: shadowAnimation,
            },
          ]}
        />

        {/* Main button */}
        <View
          style={[
            styles.button,
            {
              backgroundColor: colors.background,
              borderColor: colors.border,
              paddingVertical: sizeConfig.paddingVertical,
              paddingHorizontal: sizeConfig.paddingHorizontal,
            },
            style,
          ]}
        >
          {/* Pixel corners */}
          <View
            style={[styles.pixelCorner, styles.pixelCornerTL, { backgroundColor: colors.border }]}
          />
          <View
            style={[styles.pixelCorner, styles.pixelCornerTR, { backgroundColor: colors.border }]}
          />
          <View
            style={[styles.pixelCorner, styles.pixelCornerBL, { backgroundColor: colors.border }]}
          />
          <View
            style={[styles.pixelCorner, styles.pixelCornerBR, { backgroundColor: colors.border }]}
          />

          {/* Content */}
          <View style={styles.content}>
            {Icon && iconPosition === 'left' && (
              <Icon
                color={colors.text}
                size={sizeConfig.iconSize}
                strokeWidth={2}
                style={styles.iconLeft}
              />
            )}
            {title && (
              <Text
                style={[
                  styles.text,
                  {
                    color: colors.text,
                    fontSize: sizeConfig.fontSize,
                  },
                  textStyle,
                ]}
              >
                {title}
              </Text>
            )}
            {Icon && iconPosition === 'right' && (
              <Icon
                color={colors.text}
                size={sizeConfig.iconSize}
                strokeWidth={2}
                style={styles.iconRight}
              />
            )}
          </View>
        </View>
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  shadow: {
    position: 'absolute',
    top: 4,
    left: 4,
    right: -4,
    bottom: -4,
    borderRadius: 8,
  },
  button: {
    borderWidth: 2,
    borderRadius: 8,
    position: 'relative',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontWeight: '600',
    textAlign: 'center',
  },
  iconLeft: {
    marginRight: 8,
  },
  iconRight: {
    marginLeft: 8,
  },
  pixelCorner: {
    position: 'absolute',
    width: 2,
    height: 2,
  },
  pixelCornerTL: {
    top: -2,
    left: -2,
  },
  pixelCornerTR: {
    top: -2,
    right: -2,
  },
  pixelCornerBL: {
    bottom: -2,
    left: -2,
  },
  pixelCornerBR: {
    bottom: -2,
    right: -2,
  },
});
