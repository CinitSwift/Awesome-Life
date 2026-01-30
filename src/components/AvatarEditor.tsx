import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '@/providers/ThemeProvider';

export interface AvatarLayers {
  skinTone: number; // 0-7
  hair: number;     // 0-9
  outfit: number;   // 0-4
  hat: number;      // 0-2
}

interface AvatarEditorProps {
  initialLayers: AvatarLayers;
  onLayersChange: (layers: AvatarLayers) => void;
}

export function AvatarEditor({ initialLayers, onLayersChange }: AvatarEditorProps): React.ReactElement {
  const { theme } = useTheme();
  const [avatarLayers, setAvatarLayers] = useState<AvatarLayers>(initialLayers);

  const maxValues = {
    skinTone: 7,
    hair: 9,
    outfit: 4,
    hat: 2,
  };

  const layerNames: Record<keyof AvatarLayers, string> = {
    skinTone: '肤色',
    hair: '发型',
    outfit: '服装',
    hat: '帽子',
  };

  const handleLayerChange = (layer: keyof AvatarLayers, direction: 'prev' | 'next') => {
    setAvatarLayers(prev => {
      const current = prev[layer];
      const max = maxValues[layer];

      let newValue: number;
      if (direction === 'next') {
        newValue = current >= max ? 0 : current + 1;
      } else {
        newValue = current <= 0 ? max : current - 1;
      }

      const newLayers = { ...prev, [layer]: newValue };
      
      onLayersChange(newLayers);
      
      return newLayers;
    });
  };

  return (
    <View style={styles.container}>
      <View style={[styles.avatarPreview, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.previewText, { color: theme.colors.textSecondary }]}>
          🧑‍🌾 头像预览
        </Text>
        <Text style={[styles.previewDetails, { color: theme.colors.text }]}>
          肤色: {avatarLayers.skinTone + 1}/{maxValues.skinTone + 1} | 发型:{' '}
          {avatarLayers.hair + 1}/{maxValues.hair + 1} | 服装: {avatarLayers.outfit + 1}/
          {maxValues.outfit + 1} | 帽子: {avatarLayers.hat + 1}/{maxValues.hat + 1}
        </Text>
      </View>

      <View style={styles.controlsContainer}>
        {(Object.keys(layerNames) as (keyof AvatarLayers)[]).map(layer => (
          <View key={layer} style={styles.layerControl}>
            <Text style={[styles.layerLabel, { color: theme.colors.text }]}>
              {layerNames[layer]}
            </Text>
            <View style={styles.layerButtons}>
              <TouchableOpacity
                style={[styles.arrowButton, { backgroundColor: theme.colors.primary }]}
                onPress={() => handleLayerChange(layer, 'prev')}
              >
                <Text style={[styles.arrowText, { color: theme.colors.background }]}>←</Text>
              </TouchableOpacity>

              <Text style={[styles.layerValue, { color: theme.colors.text }]}>
                {avatarLayers[layer] + 1}
              </Text>

              <TouchableOpacity
                style={[styles.arrowButton, { backgroundColor: theme.colors.primary }]}
                onPress={() => handleLayerChange(layer, 'next')}
              >
                <Text style={[styles.arrowText, { color: theme.colors.background }]}>→</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  avatarPreview: {
    width: '100%',
    height: 150,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 32,
  },
  previewText: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  previewDetails: {
    fontSize: 14,
    textAlign: 'center',
  },
  controlsContainer: {
    width: '100%',
    gap: 16,
    marginBottom: 32,
  },
  layerControl: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  layerLabel: {
    fontSize: 16,
    fontWeight: '500',
    flex: 1,
  },
  layerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  arrowButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#000',
  },
  arrowText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  layerValue: {
    fontSize: 16,
    fontWeight: '600',
    minWidth: 24,
    textAlign: 'center',
  },
});
