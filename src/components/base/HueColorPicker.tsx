import React, { useState, useEffect } from 'react';
import { View, StyleSheet, PanResponder } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { useTheme } from '@/providers/ThemeProvider';

interface HueColorPickerProps {
  value: string; // Hex color
  onChange: (color: string) => void;
  height?: number;
}

/**
 * A hue-based color picker that allows selecting colors from the full spectrum
 * @param value - The current hex color value
 * @param onChange - Callback when color changes
 * @param height - Height of the picker (default: 40)
 */
export function HueColorPicker({
  value,
  onChange,
  height = 40,
}: HueColorPickerProps): React.ReactElement {
  const { theme } = useTheme();
  const [hue, setHue] = useState(0);
  const [barWidth, setBarWidth] = useState(0);

  // Convert hex to HSL to get hue
  useEffect(() => {
    const hexToHue = (hex: string): number => {
      // Remove # if present
      hex = hex.replace('#', '');

      // Convert to RGB
      const r = parseInt(hex.substring(0, 2), 16) / 255;
      const g = parseInt(hex.substring(2, 4), 16) / 255;
      const b = parseInt(hex.substring(4, 6), 16) / 255;

      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const delta = max - min;

      let h = 0;
      if (delta !== 0) {
        if (max === r) {
          h = ((g - b) / delta) % 6;
        } else if (max === g) {
          h = (b - r) / delta + 2;
        } else {
          h = (r - g) / delta + 4;
        }
        h = Math.round(h * 60);
        if (h < 0) h += 360;
      }

      return h;
    };

    setHue(hexToHue(value));
  }, [value]);

  // Convert hue to hex color
  const hueToHex = (h: number): string => {
    const s = 0.8; // Fixed saturation for vibrant colors
    const l = 0.5; // Fixed lightness for balanced colors

    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;

    let r = 0,
      g = 0,
      b = 0;

    if (h >= 0 && h < 60) {
      r = c;
      g = x;
      b = 0;
    } else if (h >= 60 && h < 120) {
      r = x;
      g = c;
      b = 0;
    } else if (h >= 120 && h < 180) {
      r = 0;
      g = c;
      b = x;
    } else if (h >= 180 && h < 240) {
      r = 0;
      g = x;
      b = c;
    } else if (h >= 240 && h < 300) {
      r = x;
      g = 0;
      b = c;
    } else if (h >= 300 && h < 360) {
      r = c;
      g = 0;
      b = x;
    }

    const toHex = (n: number) => {
      const hex = Math.round((n + m) * 255).toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    };

    return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
  };

  const handleColorChange = (locationX: number) => {
    if (barWidth > 0) {
      const newHue = Math.max(0, Math.min(359, (locationX / barWidth) * 360));
      setHue(newHue);
      onChange(hueToHex(newHue));
    }
  };

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: evt => {
      handleColorChange(evt.nativeEvent.locationX);
    },
    onPanResponderMove: evt => {
      handleColorChange(evt.nativeEvent.locationX);
    },
  });

  const barHeight = height;
  const thumbSize = barHeight - 4; // Thumb is 4px smaller than bar height
  const thumbPosition = barWidth > 0 ? (hue / 360) * barWidth : 0;

  return (
    <View style={[styles.container, { height }]}>
      <View
        style={[
          styles.hueBar,
          {
            height: barHeight,
            borderRadius: barHeight / 2,
            borderWidth: 1,
            borderColor: theme.colors.border,
            overflow: 'hidden',
          },
        ]}
        onLayout={e => setBarWidth(e.nativeEvent.layout.width)}
        {...panResponder.panHandlers}
      >
        {barWidth > 0 && (
          <Svg width={barWidth} height={barHeight - 2} style={StyleSheet.absoluteFillObject}>
            <Defs>
              <LinearGradient id="hueGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <Stop offset="0%" stopColor="#FF0000" />
                <Stop offset="16.66%" stopColor="#FFFF00" />
                <Stop offset="33.33%" stopColor="#00FF00" />
                <Stop offset="50%" stopColor="#00FFFF" />
                <Stop offset="66.66%" stopColor="#0000FF" />
                <Stop offset="83.33%" stopColor="#FF00FF" />
                <Stop offset="100%" stopColor="#FF0000" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width={barWidth} height={barHeight - 2} fill="url(#hueGradient)" />
          </Svg>
        )}
        <View
          style={[
            styles.thumb,
            {
              width: thumbSize,
              height: thumbSize,
              borderRadius: thumbSize / 2,
              left: thumbPosition - thumbSize / 2,
              top: 2, // Center vertically with 2px offset (accounting for border)
              backgroundColor: hueToHex(hue),
              borderColor: theme.colors.background,
              shadowColor: theme.colors.text,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    justifyContent: 'center',
  },
  hueBar: {
    width: '100%',
    backgroundColor: '#f0f0f0', // Fallback
  },
  thumb: {
    position: 'absolute',
    borderWidth: 3,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
});
