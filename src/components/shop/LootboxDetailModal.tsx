import React, { useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View, ScrollView, Image } from 'react-native';
import { useTheme } from '@/providers/ThemeProvider';
import { useToast } from '@/components/base/Toast';
import { getPlantImageSource } from '@/utils/plantImages';
import { useMutation, useQuery } from 'convex/react';
import { api } from '@convex/_generated/api';
import { X, Package } from 'lucide-react-native';
import { Doc, Id, PlantRarity } from '@/types/convex';
import { getRarityColor, getRarityName } from '@/utils/plantHelpers';

/**
 * @interface LootboxDetailModalProps
 * @prop {boolean} isVisible - Whether the modal is visible
 * @prop {() => void} onClose - Function to close the modal
 * @prop {Doc<'lootboxes'>} lootbox - The lootbox data to display
 * @prop {(plant: Doc<'plants'>, isNewDiscovery: boolean, lootboxName: string) => void} onRewardReceived - Callback when lootbox is opened
 */
interface LootboxDetailModalProps {
  isVisible: boolean;
  onClose: () => void;
  lootbox: Doc<'lootboxes'>;
  onRewardReceived: (plant: Doc<'plants'>, isNewDiscovery: boolean, lootboxName: string) => void;
}

/**
 * Detailed lootbox modal showing reward chances and purchase functionality.
 * Displays lootbox information and allows users to purchase/open lootboxes.
 * @param {LootboxDetailModalProps} props - The props for the component.
 * @returns {React.ReactElement} A modal with lootbox details and purchase functionality.
 */
export const LootboxDetailModal: React.FC<LootboxDetailModalProps> = ({
  isVisible,
  onClose,
  lootbox,
  onRewardReceived,
}) => {
  const { theme } = useTheme();
  const { showToast } = useToast();
  const [isPurchasing, setIsPurchasing] = useState(false);

  // Get current couple data for currency display
  const currentCouple = useQuery(api.couples.getCurrentCouple);
  const purchaseLootbox = useMutation(api.lootboxes.purchaseLootbox);

  // Fetch lootbox rewards when we have a lootbox
  const lootboxWithRewards = useQuery(
    api.lootboxes.getLootboxById,
    lootbox ? { lootboxId: lootbox._id } : 'skip'
  );

  if (!lootbox) {
    return null;
  }

  // Check if user has enough currency
  const currentAmount =
    lootbox.currency === 'seeds' ? currentCouple?.seeds || 0 : currentCouple?.blooms || 0;
  const canAfford = currentAmount >= lootbox.cost;

  const handlePurchase = async () => {
    if (!canAfford || isPurchasing) return;

    setIsPurchasing(true);
    try {
      const result = await purchaseLootbox({ lootboxId: lootbox._id as Id<'lootboxes'> });

      if (result.success) {
        // Show success toast
        showToast(
          `Opened ${result.lootboxName}! ${result.isNewDiscovery ? 'New discovery!' : 'Found ' + result.reward.name}`,
          'success',
          { icon: result.isNewDiscovery ? '✨' : '🌱' }
        );

        // Call the reward callback only for plants (for now)
        if (result.rewardType === 'plant') {
          onRewardReceived(
            result.reward as Doc<'plants'>,
            result.isNewDiscovery,
            result.lootboxName
          );
        }

        // Close the modal
        onClose();
      }
    } catch (error) {
      console.error('Failed to purchase lootbox:', error);
      showToast('Failed to open lootbox. Please try again.', 'error', { icon: '❌' });
    } finally {
      setIsPurchasing(false);
    }
  };

  const getLootboxEmoji = () => {
    return lootbox.currency === 'seeds' ? '🌿' : '🌸';
  };

  const getPriceColor = () => {
    return lootbox.currency === 'seeds' ? theme.colors.primary : theme.colors.accent;
  };

  // Group rewards by rarity for better display
  const rewardsByRarity = lootboxWithRewards?.rewards?.reduce((acc: any, reward: any) => {
    const rarity = reward.item?.rarity || 'common';
    if (!acc[rarity]) {
      acc[rarity] = [];
    }
    acc[rarity].push(reward);
    return acc;
  }, {});

  // Calculate total drop chance for percentage display
  const totalDropChance =
    lootboxWithRewards?.rewards?.reduce((sum: number, reward: any) => sum + reward.dropChance, 0) ||
    100;

  return (
    <Modal visible={isVisible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContainer, { backgroundColor: theme.colors.background }]}>
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
            <View style={styles.headerContent}>
              <Text style={styles.headerEmoji}>{getLootboxEmoji()}</Text>
              <View style={styles.headerText}>
                <Text style={[styles.title, { color: theme.colors.text }]}>{lootbox.name}</Text>
                <Text style={[styles.price, { color: getPriceColor() }]}>
                  {lootbox.cost} {lootbox.currency === 'seeds' ? 'Seeds' : 'Blooms'}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={[styles.closeButton, { backgroundColor: theme.colors.surface }]}
              onPress={onClose}
            >
              <X color={theme.colors.text} size={20} />
            </TouchableOpacity>
          </View>

          {/* Content */}
          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Description */}
            <Text style={[styles.description, { color: theme.colors.textSecondary }]}>
              {lootbox.description}
            </Text>

            {/* Currency Status */}
            <View style={[styles.currencyStatus, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.currencyLabel, { color: theme.colors.text }]}>
                Your {lootbox.currency === 'seeds' ? 'Seeds' : 'Blooms'}:
              </Text>
              <Text
                style={[
                  styles.currencyAmount,
                  { color: canAfford ? getPriceColor() : theme.colors.destructive },
                ]}
              >
                {currentAmount.toLocaleString()}
              </Text>
            </View>

            {/* Possible Rewards */}
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Possible Rewards
            </Text>

            {rewardsByRarity &&
              Object.entries(rewardsByRarity).map(([rarity, rewards]: [string, any]) => (
                <View key={rarity} style={styles.raritySection}>
                  <View style={styles.rarityHeader}>
                    <Text
                      style={[styles.rarityTitle, { color: getRarityColor(rarity as PlantRarity) }]}
                    >
                      {getRarityName(rarity as PlantRarity)}
                    </Text>
                    <Text style={[styles.rarityChance, { color: theme.colors.textSecondary }]}>
                      {Math.round(
                        (rewards.reduce((sum: number, r: any) => sum + r.dropChance, 0) /
                          totalDropChance) *
                          100
                      )}
                      % chance
                    </Text>
                  </View>

                  <View style={styles.rewardsList}>
                    {rewards.map((reward: any, index: number) => (
                      <View
                        key={`${reward.itemId}-${index}`}
                        style={[
                          styles.rewardItem,
                          {
                            backgroundColor: theme.colors.surface,
                            borderColor: getRarityColor(rarity as PlantRarity),
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.rewardIcon,
                            {
                              backgroundColor: getRarityColor(rarity as PlantRarity) + '20',
                              borderColor: getRarityColor(rarity as PlantRarity),
                              borderWidth: 1,
                            },
                          ]}
                        >
                          {reward.itemType === 'plant' &&
                          reward.item?.spriteFile &&
                          getPlantImageSource(reward.item.spriteFile) ? (
                            <Image
                              source={getPlantImageSource(reward.item.spriteFile)}
                              style={styles.rewardImage}
                              resizeMode="contain"
                            />
                          ) : (
                            <Text style={styles.rewardEmoji}>
                              {reward.itemType === 'plant' ? '🌱' : '👕'}
                            </Text>
                          )}
                        </View>
                        <View style={styles.rewardInfo}>
                          <Text style={[styles.rewardName, { color: theme.colors.text }]}>
                            {reward.item?.name || 'Unknown Item'}
                          </Text>
                          <Text
                            style={[styles.rewardChance, { color: theme.colors.textSecondary }]}
                          >
                            {Math.round((reward.dropChance / totalDropChance) * 100)}% chance
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                </View>
              ))}
          </ScrollView>

          {/* Purchase Button */}
          <View style={[styles.footer, { borderTopColor: theme.colors.border }]}>
            {!canAfford && (
              <Text style={[styles.insufficientFundsText, { color: theme.colors.destructive }]}>
                Insufficient {lootbox.currency}
              </Text>
            )}
            <TouchableOpacity
              style={[
                styles.purchaseButton,
                {
                  backgroundColor:
                    canAfford && !isPurchasing ? theme.colors.primary : theme.colors.surfaceVariant,
                },
              ]}
              onPress={handlePurchase}
              disabled={!canAfford || isPurchasing}
            >
              <Package
                color={
                  canAfford && !isPurchasing ? theme.colors.background : theme.colors.textSecondary
                }
                size={20}
                style={styles.purchaseIcon}
              />
              <Text
                style={[
                  styles.purchaseButtonText,
                  {
                    color:
                      canAfford && !isPurchasing
                        ? theme.colors.background
                        : theme.colors.textSecondary,
                  },
                ]}
              >
                {isPurchasing ? 'Opening...' : canAfford ? 'Open Lootbox' : 'Not Enough Currency'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalContainer: {
    width: '100%',
    maxHeight: '90%',
    borderRadius: 16,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerEmoji: {
    fontSize: 32,
    marginRight: 12,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  price: {
    fontSize: 16,
    fontWeight: '600',
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 20,
  },
  currencyStatus: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 24,
  },
  currencyLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  currencyAmount: {
    fontSize: 16,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  raritySection: {
    marginBottom: 20,
  },
  rarityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  rarityTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  rarityChance: {
    fontSize: 12,
    fontWeight: '500',
  },
  rewardsList: {
    gap: 8,
  },
  rewardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  rewardIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  rewardImage: {
    width: 24,
    height: 24,
  },
  rewardEmoji: {
    fontSize: 18,
  },
  rewardInfo: {
    flex: 1,
  },
  rewardName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  rewardChance: {
    fontSize: 12,
    fontWeight: '400',
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
  },
  insufficientFundsText: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
    marginBottom: 8,
  },
  purchaseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  purchaseIcon: {
    marginRight: 8,
  },
  purchaseButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
});
