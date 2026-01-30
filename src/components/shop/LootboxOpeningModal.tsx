import { useTheme } from '@/providers/ThemeProvider';
import { Doc } from '@/types/convex';
import { getRarityColor } from '@/utils/plantHelpers';
import { getPlantImageSource } from '@/utils/plantImages';
import { BlurView } from 'expo-blur';
import React, { useEffect, useState, useRef } from 'react';
import {
  Dimensions,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Animated,
  Image,
} from 'react-native';

/**
 * @interface LootboxOpeningModalProps
 * @prop {boolean} isVisible - Whether the modal is visible
 * @prop {() => void} onClose - Function to call when closing the modal
 * @prop {Doc<'plants'>} plant - The plant reward received from the lootbox
 * @prop {boolean} isNewDiscovery - Whether this plant is a new discovery
 * @prop {'standard' | 'premium'} lootBoxType - The type of lootbox that was opened
 */
interface LootboxOpeningModalProps {
  isVisible: boolean;
  onClose: () => void;
  plant: Doc<'plants'>;
  isNewDiscovery: boolean;
  lootBoxType: 'standard' | 'premium';
}

/**
 * Modal component for displaying lootbox opening animation and rewards.
 * Shows the received plant with special celebration for new discoveries.
 * @param {LootboxOpeningModalProps} props - The props for the component.
 * @returns {React.ReactElement} A modal with reward reveal animation.
 */
export const LootboxOpeningModal: React.FC<LootboxOpeningModalProps> = ({
  isVisible,
  onClose,
  plant,
  isNewDiscovery,
  lootBoxType,
}) => {
  const { theme } = useTheme();
  const [showReward, setShowReward] = useState(false);
  const [animationPhase, setAnimationPhase] = useState<'opening' | 'revealing' | 'celebrating'>(
    'opening'
  );

  // Animation values using useRef to prevent recreation on every render
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.5)).current;
  const sparkleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isVisible) {
      // Reset animation state
      setShowReward(false);
      setAnimationPhase('opening');

      // Start opening animation sequence
      setTimeout(() => {
        setAnimationPhase('revealing');
        setShowReward(true);

        // Fade in and scale up the reward
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.spring(scaleAnim, {
            toValue: 1,
            tension: 50,
            friction: 8,
            useNativeDriver: true,
          }),
          Animated.timing(sparkleAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ]).start(() => {
          if (isNewDiscovery) {
            setAnimationPhase('celebrating');
          }
        });
      }, 1000);
    } else {
      // Reset animations when modal closes
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.5);
      sparkleAnim.setValue(0);
    }
  }, [isVisible, isNewDiscovery]);

  const getLootboxEmoji = () => {
    return lootBoxType === 'standard' ? '🌿' : '🌸';
  };

  const getRarityEmoji = (rarity: string) => {
    switch (rarity) {
      case 'common':
        return '🌱';
      case 'uncommon':
        return '🌿';
      case 'rare':
        return '🌺';
      case 'epic':
        return '🌟';
      case 'legendary':
        return '✨';
      default:
        return '🌱';
    }
  };

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={isVisible}
      onRequestClose={onClose}
      presentationStyle="overFullScreen"
    >
      <BlurView intensity={20} style={styles.modalOverlay}>
        <View style={[styles.modalContainer, { backgroundColor: theme.colors.background }]}>
          {/* Opening Phase */}
          {animationPhase === 'opening' && (
            <View style={styles.openingContainer}>
              <Text style={[styles.openingTitle, { color: theme.colors.text }]}>
                Opening {lootBoxType === 'standard' ? 'Sprout Box' : 'Bloom Crate'}...
              </Text>
              <Text style={[styles.openingEmoji]}>{getLootboxEmoji()}</Text>
            </View>
          )}

          {/* Reward Reveal Phase */}
          {showReward && (
            <Animated.View
              style={[
                styles.rewardContainer,
                {
                  opacity: fadeAnim,
                  transform: [{ scale: scaleAnim }],
                },
              ]}
            >
              {/* New Discovery Banner */}
              {isNewDiscovery && (
                <Animated.View
                  style={[
                    styles.discoveryBanner,
                    {
                      backgroundColor: theme.colors.accent,
                      opacity: sparkleAnim,
                    },
                  ]}
                >
                  <Text style={[styles.discoveryText, { color: theme.colors.background }]}>
                    ✨ NEW DISCOVERY! ✨
                  </Text>
                </Animated.View>
              )}

              {/* Plant Reward */}
              <View
                style={[
                  styles.plantCard,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: getRarityColor(plant.rarity),
                  },
                ]}
              >
                {/* Plant Image */}
                <View
                  style={[
                    styles.plantImageContainer,
                    {
                      backgroundColor: getRarityColor(plant.rarity) + '20',
                      borderColor: getRarityColor(plant.rarity),
                      borderWidth: 3,
                    },
                  ]}
                >
                  {plant.spriteFile && getPlantImageSource(plant.spriteFile) ? (
                    <Image
                      source={getPlantImageSource(plant.spriteFile)}
                      style={styles.plantImage}
                      resizeMode="contain"
                    />
                  ) : (
                    <Text style={styles.plantEmoji}>{getRarityEmoji(plant.rarity)}</Text>
                  )}
                </View>

                {/* Plant Details */}
                <Text style={[styles.plantName, { color: theme.colors.text }]}>{plant.name}</Text>

                <Text style={[styles.plantRarity, { color: getRarityColor(plant.rarity) }]}>
                  {plant.rarity.charAt(0).toUpperCase() + plant.rarity.slice(1)}
                </Text>

                <Text style={[styles.plantDescription, { color: theme.colors.textSecondary }]}>
                  {plant.description}
                </Text>
              </View>

              {/* Celebration Message */}
              {animationPhase === 'celebrating' && (
                <Animated.View style={[styles.celebrationContainer, { opacity: sparkleAnim }]}>
                  <Text style={[styles.celebrationText, { color: theme.colors.accent }]}>
                    Added to your garden collection!
                  </Text>
                </Animated.View>
              )}
            </Animated.View>
          )}

          {/* Close Button */}
          {showReward && (
            <Animated.View style={{ opacity: fadeAnim }}>
              <TouchableOpacity
                style={[styles.closeButton, { backgroundColor: theme.colors.primary }]}
                onPress={onClose}
              >
                <Text style={[styles.closeButtonText, { color: theme.colors.background }]}>
                  Awesome!
                </Text>
              </TouchableOpacity>
            </Animated.View>
          )}
        </View>
      </BlurView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: Dimensions.get('window').width * 0.9,
    maxWidth: 400,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
  },

  // Opening Phase
  openingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  openingTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 20,
    textAlign: 'center',
  },
  openingEmoji: {
    fontSize: 48,
  },

  // Reward Phase
  rewardContainer: {
    alignItems: 'center',
    width: '100%',
  },
  discoveryBanner: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginBottom: 20,
  },
  discoveryText: {
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  plantCard: {
    width: '100%',
    padding: 20,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    marginBottom: 20,
  },
  plantImageContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  plantImage: {
    width: 60,
    height: 60,
  },
  plantEmoji: {
    fontSize: 40,
  },
  plantName: {
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 4,
  },
  plantRarity: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 8,
  },
  plantDescription: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 18,
  },
  celebrationContainer: {
    marginBottom: 20,
  },
  celebrationText: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },

  // Close Button
  closeButton: {
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
