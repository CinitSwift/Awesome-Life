import { useTheme } from '@/providers/ThemeProvider';
import { Doc } from '@/types/convex';
import { calculateSeedsPerSecond, getRarityColor } from '@/utils/plantHelpers';
import { getPlantImageSource } from '@/utils/plantImages';
import { api } from '@convex/_generated/api';
import { useQuery } from 'convex/react';
import { BlurView } from 'expo-blur';
import React, { useMemo, useState } from 'react';
import {
  Dimensions,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Image,
} from 'react-native';

/**
 * @interface PlantSelectionModalProps
 * @prop {boolean} isVisible - Whether the modal is visible
 * @prop {() => void} onClose - Function to call when closing the modal
 * @prop {(plant: Plant | null) => void} onPlantSelect - Function to call when a plant is selected
 * @prop {Plant | null} selectedPlant - Currently selected plant
 * @prop {() => void} onConfirm - Function to call when confirming selection
 * @prop {Plant | null} originalPlant - The original plant that was on the tile (if any)
 */
interface PlantSelectionModalProps {
  isVisible: boolean;
  onClose: () => void;
  onPlantSelect: (plant: Doc<'plants'> | null) => void;
  selectedPlant: Doc<'plants'> | null;
  onConfirm: () => void;
  originalPlant?: Doc<'plants'> | null;
}

/**
 * Mobile-first plant selection modal with single-column layout.
 * Features a large plant preview, key stats, and touch-friendly plant grid.
 * @param {PlantSelectionModalProps} props - The props for the component.
 * @returns {React.ReactElement} A modal with plant selection interface.
 */
export const PlantSelectionModal: React.FC<PlantSelectionModalProps> = ({
  isVisible,
  onClose,
  onPlantSelect,
  selectedPlant,
  onConfirm,
  originalPlant,
}) => {
  const { theme } = useTheme();

  // Get all plants including locked ones from Convex
  const inventoryData = useQuery(api.inventory.getUserInventory);

  // Track which plant is currently highlighted in the grid
  const [highlightedPlant, setHighlightedPlant] = useState<(typeof allPlants)[0] | null>(null);

  // Compute derived values
  const allPlants = inventoryData || [];

  // Get the inventory item for the selected plant
  const selectedInventoryItem = useMemo(() => {
    if (!selectedPlant) return null;
    return allPlants.find(item => item.plant._id === selectedPlant._id) || null;
  }, [selectedPlant, allPlants]);

  // Show loading state while data is fetching
  if (inventoryData === undefined) {
    return (
      <Modal
        animationType="slide"
        transparent={true}
        visible={isVisible}
        onRequestClose={onClose}
        presentationStyle="overFullScreen"
      >
        <BlurView intensity={20} style={styles.modalOverlay}>
          <View style={[styles.modalContainer, { backgroundColor: theme.colors.background }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Loading plants...</Text>
          </View>
        </BlurView>
      </Modal>
    );
  }

  // Check if user is trying to replace plant with itself
  const isReplacingWithSame = Boolean(
    originalPlant && selectedPlant && selectedPlant._id === originalPlant._id
  );
  const isConfirmDisabled = Boolean(
    !selectedPlant ||
      isReplacingWithSame ||
      selectedInventoryItem?.isLocked ||
      !selectedInventoryItem?.isOwned
  );

  // Handle plant selection from grid
  const handlePlantSelection = (inventoryItem: (typeof allPlants)[0]) => {
    if (inventoryItem.isOwned && !inventoryItem.isLocked) {
      onPlantSelect(inventoryItem.plant);
      setHighlightedPlant(inventoryItem);
    } else {
      // For locked or unowned plants, clear selection and don't show details
      onPlantSelect(null);
      setHighlightedPlant(inventoryItem);
    }
  };

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={isVisible}
      onRequestClose={onClose}
      presentationStyle="overFullScreen"
    >
      <BlurView intensity={20} style={styles.modalOverlay}>
        <View style={[styles.modalContainer, { backgroundColor: theme.colors.background }]}>
          {/* Modal Header with Cancel Button */}
          <View style={[styles.modalHeader, { borderBottomColor: theme.colors.border }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Choose a Plant</Text>
            <TouchableOpacity
              style={[styles.cancelButton, { backgroundColor: theme.colors.surface }]}
              onPress={onClose}
            >
              <Text style={[styles.cancelButtonText, { color: theme.colors.textSecondary }]}>
                ✕
              </Text>
            </TouchableOpacity>
          </View>

          {/* Featured Plant Section */}
          <ScrollView
            style={styles.featuredSection}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            {selectedInventoryItem ? (
              <>
                {/* Plant Details */}
                <View style={styles.featuredDetails}>
                  <Text style={[styles.featuredName, { color: theme.colors.text }]}>
                    {selectedInventoryItem.plant.name}
                  </Text>

                  <Text style={[styles.featuredDescription, { color: theme.colors.textSecondary }]}>
                    {selectedInventoryItem.plant.description}
                  </Text>

                  {!selectedInventoryItem.isLocked && (
                    <>
                      {/* Stats Row */}
                      <View style={styles.statsRow}>
                        <View style={styles.statItem}>
                          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                            Level
                          </Text>
                          <Text style={[styles.statValue, { color: theme.colors.text }]}>1</Text>
                        </View>

                        <View style={styles.statItem}>
                          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                            Seeds/sec
                          </Text>
                          <Text style={[styles.statValue, { color: theme.colors.accent }]}>
                            {calculateSeedsPerSecond(selectedInventoryItem.plant.rarity, 1).toFixed(
                              1
                            )}
                          </Text>
                        </View>

                        <View style={styles.statItem}>
                          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                            Owned
                          </Text>
                          <Text style={[styles.statValue, { color: theme.colors.text }]}>
                            {selectedInventoryItem.quantity}
                          </Text>
                        </View>
                      </View>

                      {/* Plant Level (simplified for now) */}
                      <View
                        style={[styles.upgradeSection, { backgroundColor: theme.colors.surface }]}
                      >
                        <Text style={[styles.upgradeTitle, { color: theme.colors.text }]}>
                          Level 1
                        </Text>
                      </View>
                    </>
                  )}

                  {selectedInventoryItem.isLocked && (
                    <View
                      style={[
                        styles.lockedSection,
                        { backgroundColor: theme.colors.surfaceVariant },
                      ]}
                    >
                      <Text style={[styles.lockedText, { color: theme.colors.textSecondary }]}>
                        🔒 Plant not yet discovered
                      </Text>
                    </View>
                  )}
                </View>
              </>
            ) : (
              <View style={styles.noSelectionContainer}>
                <Text style={[styles.noSelectionText, { color: theme.colors.textSecondary }]}>
                  Select a plant from the grid below
                </Text>
              </View>
            )}
          </ScrollView>

          {/* Plant Grid Section */}
          <View style={styles.gridSection}>
            <View style={[styles.gridHeader, { borderBottomColor: theme.colors.border }]}>
              <Text style={[styles.gridTitle, { color: theme.colors.text }]}>Your Plants</Text>
              <Text style={[styles.gridSubtitle, { color: theme.colors.textSecondary }]}>
                {allPlants.filter(p => p.isOwned).length} owned •{' '}
                {allPlants.filter(p => p.isLocked).length} locked
              </Text>
            </View>

            <ScrollView
              style={styles.gridScrollContainer}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.gridScrollContent}
            >
              <View style={styles.plantGrid}>
                {allPlants.map(inventoryItem => {
                  const plant = inventoryItem.plant;
                  const isSelected = selectedPlant?._id === plant._id;
                  const isHighlighted = highlightedPlant?._id === inventoryItem._id;
                  const rarityColor = getRarityColor(plant.rarity);

                  return (
                    <TouchableOpacity
                      key={inventoryItem._id}
                      style={[
                        styles.gridPlantButton,
                        {
                          backgroundColor:
                            isSelected || isHighlighted
                              ? theme.colors.primary
                              : theme.colors.surface,
                          borderColor: isSelected ? theme.colors.primary : rarityColor,
                          borderWidth: isSelected ? 3 : 2,
                          shadowColor: isSelected ? theme.colors.primary : theme.colors.shadow,
                          shadowOffset: { width: 0, height: isSelected ? 4 : 2 },
                          shadowOpacity: isSelected ? 0.3 : 0.1,
                          shadowRadius: isSelected ? 6 : 3,
                          elevation: isSelected ? 6 : 2,
                          opacity: inventoryItem.isLocked || !inventoryItem.isOwned ? 0.5 : 1,
                        },
                      ]}
                      onPress={() => handlePlantSelection(inventoryItem)}
                    >
                      {/* Plant Image or Locked State */}
                      {!inventoryItem.isLocked && inventoryItem.isOwned ? (
                        inventoryItem.plant.spriteFile &&
                        getPlantImageSource(inventoryItem.plant.spriteFile) ? (
                          <Image
                            source={getPlantImageSource(inventoryItem.plant.spriteFile)}
                            style={styles.gridPlantImage}
                            resizeMode="contain"
                          />
                        ) : (
                          <Text style={styles.gridPlantEmoji}>🌱</Text>
                        )
                      ) : (
                        <View style={styles.gridLockedContainer}>
                          <Text
                            style={[styles.gridLockedText, { color: theme.colors.textSecondary }]}
                          >
                            ?
                          </Text>
                        </View>
                      )}

                      {/* Quantity Badge (only for owned plants) */}
                      {inventoryItem.isOwned && inventoryItem.quantity > 0 && (
                        <View
                          style={[
                            styles.gridQuantityBadge,
                            { backgroundColor: theme.colors.accent },
                          ]}
                        >
                          <Text
                            style={[styles.gridQuantityText, { color: theme.colors.background }]}
                          >
                            {inventoryItem.quantity}
                          </Text>
                        </View>
                      )}

                      {/* Level Badge (only for owned plants) */}
                      {!inventoryItem.isLocked && (
                        <View style={[styles.gridLevelBadge, { backgroundColor: rarityColor }]}>
                          <Text style={[styles.gridLevelText, { color: theme.colors.background }]}>
                            L{inventoryItem.currentLevel || 1}
                          </Text>
                        </View>
                      )}

                      {/* Selection Checkmark */}
                      {isSelected && !inventoryItem.isLocked && (
                        <View
                          style={[
                            styles.gridCheckmark,
                            { backgroundColor: theme.colors.background },
                          ]}
                        >
                          <Text style={[styles.gridCheckmarkText, { color: theme.colors.primary }]}>
                            ✓
                          </Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
          </View>

          {/* Fixed Action Section */}
          <View
            style={[
              styles.actionSection,
              {
                backgroundColor: theme.colors.background,
                borderTopColor: theme.colors.border,
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.actionButton,
                {
                  backgroundColor: !isConfirmDisabled
                    ? theme.colors.primary
                    : theme.colors.surfaceVariant,
                  shadowColor: !isConfirmDisabled ? theme.colors.primary : 'transparent',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: !isConfirmDisabled ? 0.3 : 0,
                  shadowRadius: 8,
                  elevation: !isConfirmDisabled ? 6 : 1,
                },
                isConfirmDisabled && styles.disabledButton,
              ]}
              onPress={onConfirm}
              disabled={isConfirmDisabled}
            >
              <Text
                style={[
                  styles.actionButtonText,
                  {
                    color: !isConfirmDisabled
                      ? theme.colors.background
                      : theme.colors.textSecondary,
                  },
                ]}
              >
                {selectedInventoryItem?.isLocked ? 'Plant Locked' : 'Plant Seed'}
              </Text>
            </TouchableOpacity>
          </View>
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
    width: Dimensions.get('window').width * 0.95,
    maxWidth: 420,
    height: Dimensions.get('window').height * 0.85,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
    overflow: 'hidden',
  },

  // Modal Header
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  cancelButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
  },

  // Featured Plant Section
  featuredSection: {
    maxHeight: 250, // Reduced since no large image
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  featuredDetails: {
    gap: 10,
    paddingBottom: 6,
  },
  featuredName: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 1,
  },
  featuredDescription: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 16,
    opacity: 0.9,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  statItem: {
    alignItems: 'center',
    minWidth: 45,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '600',
    marginBottom: 3,
    opacity: 0.7,
  },
  statValue: {
    fontSize: 15,
    fontWeight: 'bold',
  },
  upgradeSection: {
    padding: 10,
    borderRadius: 12,
    marginTop: 1,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  upgradeTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 5,
  },
  upgradeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  upgradeCosts: {
    flexDirection: 'row',
    gap: 12,
  },
  upgradeCost: {
    fontSize: 14,
    fontWeight: '500',
  },
  upgradeButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  upgradeButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  lockedSection: {
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  lockedText: {
    fontSize: 16,
    fontWeight: '500',
  },
  noSelectionContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    height: 210, // Reduced to match smaller featured section
  },
  noSelectionText: {
    fontSize: 18,
    fontWeight: '500',
    textAlign: 'center',
  },

  // Plant Grid Section
  gridSection: {
    flex: 1,
  },
  gridHeader: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    marginBottom: 8,
  },
  gridTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  gridSubtitle: {
    fontSize: 14,
    fontWeight: '500',
  },
  gridScrollContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  gridScrollContent: {
    paddingBottom: 16,
  },
  plantGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  gridPlantButton: {
    width: '30%',
    aspectRatio: 1,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    padding: 10,
    marginBottom: 4,
  },
  gridPlantImage: {
    width: 50,
    height: 50,
  },
  gridPlantEmoji: {
    fontSize: 32,
  },
  gridLockedContainer: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  gridLockedText: {
    fontSize: 32,
    fontWeight: 'bold',
    opacity: 0.5,
  },
  gridQuantityBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gridQuantityText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  gridLevelBadge: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  gridLevelText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  gridCheckmark: {
    position: 'absolute',
    top: 4,
    left: 4,
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gridCheckmarkText: {
    fontSize: 12,
    fontWeight: 'bold',
  },

  // Action Section
  actionSection: {
    padding: 24,
    paddingTop: 20,
    borderTopWidth: 1,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 4,
  },
  actionButton: {
    width: '100%',
    paddingVertical: 18,
    borderRadius: 20,
    alignItems: 'center',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  actionButtonText: {
    fontSize: 19,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  disabledButton: {
    opacity: 0.5,
  },
});
