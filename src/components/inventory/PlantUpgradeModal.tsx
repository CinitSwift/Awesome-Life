import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
  Image,
} from 'react-native';
import { useTheme } from '@/providers/ThemeProvider';
import { useToast } from '@/components/base/Toast';
import { getPlantImageSource } from '@/utils/plantImages';
import { getRarityColor, getRarityName } from '@/utils/plantHelpers';
import { useMutation, useQuery } from 'convex/react';
import { api } from '@convex/_generated/api';

/**
 * @interface PlantUpgradeModalProps
 * @prop {boolean} isVisible - Whether the modal is visible
 * @prop {() => void} onClose - Function to call when closing the modal
 * @prop {PlantInventoryItem | null} plant - The plant to upgrade
 * @prop {() => void} [onUpgradeSuccess] - Callback when upgrade succeeds
 */
interface PlantUpgradeModalProps {
  isVisible: boolean;
  onClose: () => void;
  plant: {
    _id: string;
    plant: {
      _id: string;
      name: string;
      rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
      spriteFile: string;
    };
    quantity: number;
    isOwned: boolean;
    currentLevel?: number;
    upgradeCost?: { seeds: number; blooms: number };
  } | null;
  onUpgradeSuccess?: () => void;
}

/**
 * Modal for confirming plant upgrades with cost preview and confirmation.
 * Shows upgrade costs (seeds + duplicates) and handles the upgrade process.
 * @param {PlantUpgradeModalProps} props - The props for the component.
 * @returns {React.ReactElement} A modal for plant upgrade confirmation.
 */
export const PlantUpgradeModal: React.FC<PlantUpgradeModalProps> = ({
  isVisible,
  onClose,
  plant,
  onUpgradeSuccess,
}) => {
  const { theme } = useTheme();
  const { showToast } = useToast();
  const [isUpgrading, setIsUpgrading] = useState(false);

  // Get current couple data for currency validation
  const currentCouple = useQuery(api.couples.getCurrentCouple);

  // Get upgrade cost calculation
  const upgradeCost = useQuery(
    api.plants.calculateUpgradeCost,
    plant
      ? { plantId: plant.plant._id as import('@/types/convex').Id<'plants'>, currentLevel: 1 }
      : 'skip'
  );

  // Mutation for upgrading plant
  const upgradePlantFromInventory = useMutation(api.plants.upgradePlantFromInventory);

  if (!plant || !upgradeCost) {
    return null;
  }

  const handleUpgrade = async () => {
    if (!plant || !upgradeCost || isUpgrading) return;

    // Validate resources before attempting upgrade
    const hasEnoughSeeds = (currentCouple?.seeds || 0) >= upgradeCost.seeds;
    const hasEnoughDuplicates = plant.quantity > upgradeCost.duplicates;

    if (!hasEnoughSeeds) {
      showToast(
        `Not enough Seeds! Need ${upgradeCost.seeds}, have ${currentCouple?.seeds || 0}`,
        'error',
        { icon: '💰' }
      );
      return;
    }

    if (!hasEnoughDuplicates) {
      showToast(
        `Not enough duplicates! Need ${upgradeCost.duplicates + 1} total, have ${plant.quantity}`,
        'error',
        { icon: '🌱' }
      );
      return;
    }

    // Show confirmation alert
    Alert.alert(
      'Confirm Upgrade',
      `Upgrade ${plant.plant.name} to Level ${upgradeCost.targetLevel}?\n\nCost: ${upgradeCost.seeds} Seeds + ${upgradeCost.duplicates + 1} duplicates\n\nThis action cannot be undone.`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Upgrade',
          style: 'default',
          onPress: performUpgrade,
        },
      ]
    );
  };

  const performUpgrade = async () => {
    if (!plant) return;

    setIsUpgrading(true);
    try {
      const result = await upgradePlantFromInventory({
        plantId: plant.plant._id as import('@/types/convex').Id<'plants'>,
        currentLevel: 1,
      });

      if (result.success) {
        showToast(
          `Successfully upgraded ${plant.plant.name} to Level ${result.newLevel}!`,
          'success',
          { icon: '⬆️' }
        );

        onUpgradeSuccess?.();
        onClose();
      }
    } catch (error) {
      console.error('Failed to upgrade plant:', error);
      showToast('Failed to upgrade plant. Please try again.', 'error', { icon: '❌' });
    } finally {
      setIsUpgrading(false);
    }
  };

  const hasEnoughSeeds = (currentCouple?.seeds || 0) >= upgradeCost.seeds;
  const hasEnoughDuplicates = plant.quantity > upgradeCost.duplicates;
  const canUpgrade = hasEnoughSeeds && hasEnoughDuplicates && !isUpgrading;

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={[styles.closeButtonText, { color: theme.colors.textSecondary }]}>
              Cancel
            </Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>Upgrade Plant</Text>
          <View style={styles.closeButton} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Plant Info */}
          <View
            style={[
              styles.plantCard,
              {
                backgroundColor: theme.colors.surface,
                borderColor: getRarityColor(plant.plant.rarity),
              },
            ]}
          >
            <View
              style={[
                styles.plantIcon,
                {
                  backgroundColor: getRarityColor(plant.plant.rarity) + '20',
                  borderColor: getRarityColor(plant.plant.rarity),
                  borderWidth: 2,
                },
              ]}
            >
              {plant.plant.spriteFile && getPlantImageSource(plant.plant.spriteFile) ? (
                <Image
                  source={getPlantImageSource(plant.plant.spriteFile)}
                  style={styles.plantImage}
                  resizeMode="contain"
                />
              ) : (
                <Text style={styles.plantEmoji}>🌱</Text>
              )}
            </View>

            <View style={styles.plantInfo}>
              <Text style={[styles.plantName, { color: theme.colors.text }]}>
                {plant.plant.name}
              </Text>
              <Text style={[styles.plantRarity, { color: getRarityColor(plant.plant.rarity) }]}>
                {getRarityName(plant.plant.rarity)}
              </Text>
              <Text style={[styles.plantQuantity, { color: theme.colors.textSecondary }]}>
                You own: {plant.quantity}
              </Text>
            </View>
          </View>

          {/* Upgrade Preview */}
          <View style={[styles.upgradeSection, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Upgrade Preview</Text>

            <View style={styles.upgradeRow}>
              <Text style={[styles.upgradeLabel, { color: theme.colors.textSecondary }]}>
                Current Level:
              </Text>
              <Text style={[styles.upgradeValue, { color: theme.colors.text }]}>Level 1</Text>
            </View>

            <View style={styles.upgradeRow}>
              <Text style={[styles.upgradeLabel, { color: theme.colors.textSecondary }]}>
                New Level:
              </Text>
              <Text style={[styles.upgradeValue, { color: theme.colors.primary }]}>
                Level {upgradeCost.targetLevel}
              </Text>
            </View>
          </View>

          {/* Cost Breakdown */}
          <View style={[styles.costSection, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Upgrade Cost</Text>

            <View style={styles.costRow}>
              <View style={styles.costItem}>
                <Text style={[styles.costEmoji]}>💰</Text>
                <Text style={[styles.costLabel, { color: theme.colors.textSecondary }]}>Seeds</Text>
                <Text
                  style={[
                    styles.costValue,
                    { color: hasEnoughSeeds ? theme.colors.text : theme.colors.destructive },
                  ]}
                >
                  {upgradeCost.seeds}
                </Text>
                <Text style={[styles.costBalance, { color: theme.colors.textSecondary }]}>
                  (Have: {currentCouple?.seeds || 0})
                </Text>
              </View>

              <View style={styles.costItem}>
                <Text style={[styles.costEmoji]}>🌱</Text>
                <Text style={[styles.costLabel, { color: theme.colors.textSecondary }]}>
                  Duplicates
                </Text>
                <Text
                  style={[
                    styles.costValue,
                    { color: hasEnoughDuplicates ? theme.colors.text : theme.colors.destructive },
                  ]}
                >
                  {upgradeCost.duplicates + 1}
                </Text>
                <Text style={[styles.costBalance, { color: theme.colors.textSecondary }]}>
                  (Have: {plant.quantity})
                </Text>
              </View>
            </View>

            {/* Requirements not met warning */}
            {(!hasEnoughSeeds || !hasEnoughDuplicates) && (
              <View
                style={[
                  styles.warningBox,
                  {
                    backgroundColor: theme.colors.destructive + '20',
                    borderColor: theme.colors.destructive,
                  },
                ]}
              >
                <Text style={[styles.warningText, { color: theme.colors.destructive }]}>
                  ⚠️ Insufficient resources for upgrade
                </Text>
              </View>
            )}
          </View>

          {/* Upgrade Button */}
          <TouchableOpacity
            style={[
              styles.upgradeButton,
              {
                backgroundColor: canUpgrade ? theme.colors.primary : theme.colors.surfaceVariant,
                shadowColor: canUpgrade ? theme.colors.primary : 'transparent',
              },
            ]}
            onPress={handleUpgrade}
            disabled={!canUpgrade}
          >
            <Text
              style={[
                styles.upgradeButtonText,
                {
                  color: canUpgrade ? theme.colors.background : theme.colors.textSecondary,
                },
              ]}
            >
              {isUpgrading ? 'Upgrading...' : canUpgrade ? 'Upgrade Plant' : 'Cannot Upgrade'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  closeButton: {
    width: 60,
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  plantCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    marginBottom: 20,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  plantIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  plantImage: {
    width: 48,
    height: 48,
  },
  plantEmoji: {
    fontSize: 32,
  },
  plantInfo: {
    flex: 1,
  },
  plantName: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  plantRarity: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  plantQuantity: {
    fontSize: 14,
    fontWeight: '400',
  },
  upgradeSection: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  costSection: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  upgradeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  upgradeLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  upgradeValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  costRow: {
    flexDirection: 'row',
    gap: 16,
  },
  costItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
  },
  costEmoji: {
    fontSize: 24,
    marginBottom: 4,
  },
  costLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 4,
  },
  costValue: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  costBalance: {
    fontSize: 10,
    fontWeight: '400',
  },
  warningBox: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 12,
  },
  warningText: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  upgradeButton: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  upgradeButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
});
