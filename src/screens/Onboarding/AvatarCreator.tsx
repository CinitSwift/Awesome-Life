import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, TextInput } from 'react-native';
import { useMutation } from 'convex/react';
import { api } from '@convex/_generated/api';
import { useTheme } from '@/providers/ThemeProvider';

interface AvatarCreatorProps {
  onComplete: () => void;
}

interface AvatarLayers {
  skinTone: number;
  hair: number;
  outfit: number;
  hat: number;
}

/**
 * Avatar creation screen following Stardew Valley style.
 * Allows users to customize their appearance with starter options.
 */
export function AvatarCreator({ onComplete }: AvatarCreatorProps): React.ReactElement {
  const { theme } = useTheme();
  const createOrUpdateProfile = useMutation(api.users.createOrUpdateProfile);

  const [displayName, setDisplayName] = useState('');
  const [avatarLayers, setAvatarLayers] = useState<AvatarLayers>({
    skinTone: 0,
    hair: 0,
    outfit: 0,
    hat: 0,
  });

  const [isCreating, setIsCreating] = useState(false);

  // Configuration per spec: 8 skin tones, 10 hairstyles, 5 outfits, 3 hats
  const maxValues = {
    skinTone: 7,
    hair: 9,
    outfit: 4,
    hat: 2,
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

      return { ...prev, [layer]: newValue };
    });
  };

  const handleConfirm = async () => {
    if (!displayName.trim()) {
      // In a real app, show proper validation error
      return;
    }

    setIsCreating(true);
    try {
      // Create user profile (this automatically creates a solo couple account)
      await createOrUpdateProfile({
        displayName: displayName.trim(),
        avatarLayers,
      });

      onComplete();
    } catch (error) {
      console.error('Failed to create profile:', error);
    } finally {
      setIsCreating(false);
    }
  };

  const layerNames = {
    skinTone: 'Skin Tone',
    hair: 'Hair',
    outfit: 'Outfit',
    hat: 'Hat',
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.content}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Create Your Avatar</Text>
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          Customize your cottage-core character
        </Text>

        {/* Display Name Input */}
        <View style={styles.nameInputContainer}>
          <Text style={[styles.layerLabel, { color: theme.colors.text }]}>Display Name</Text>
          <TextInput
            style={[
              styles.nameInput,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                color: theme.colors.text,
              },
            ]}
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="Enter your name"
            placeholderTextColor={theme.colors.textSecondary}
            maxLength={20}
          />
        </View>

        {/* Avatar Preview */}
        <View style={[styles.avatarPreview, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.previewText, { color: theme.colors.textSecondary }]}>
            🧑‍🌾 Avatar Preview
          </Text>
          <Text style={[styles.previewDetails, { color: theme.colors.text }]}>
            Skin: {avatarLayers.skinTone + 1}/{maxValues.skinTone + 1} | Hair:{' '}
            {avatarLayers.hair + 1}/{maxValues.hair + 1} | Outfit: {avatarLayers.outfit + 1}/
            {maxValues.outfit + 1} | Hat: {avatarLayers.hat + 1}/{maxValues.hat + 1}
          </Text>
        </View>

        {/* Customization Controls */}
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

        {/* Confirm Button */}
        <TouchableOpacity
          style={[
            styles.confirmButton,
            { backgroundColor: theme.colors.primary },
            isCreating && { opacity: 0.6 },
          ]}
          onPress={handleConfirm}
          disabled={isCreating || !displayName.trim()}
        >
          <Text style={[styles.confirmButtonText, { color: theme.colors.background }]}>
            {isCreating ? 'Creating...' : 'Confirm Avatar'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  content: {
    alignItems: 'center',
    maxWidth: 400,
    width: '100%',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 32,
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
  confirmButton: {
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    minWidth: 200,
    alignItems: 'center',
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  nameInputContainer: {
    width: '100%',
    marginBottom: 24,
  },
  nameInput: {
    height: 48,
    borderRadius: 8,
    borderWidth: 2,
    paddingHorizontal: 16,
    marginTop: 8,
    fontSize: 16,
  },
});
