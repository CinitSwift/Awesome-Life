import {
  Header,
  HeaderIconButton,
  HeaderActionGroup,
  PixelButton,
  PixelCard,
} from '@/components/base';
import {
  IsometricGrid,
  GridCell,
  PlantSelectionModal,
  GardenEnvironment,
  SeedGenerationIndicator,
  PartnerStatusBar,
  PartnerLinkingModal,
} from '@/components/garden';
import { GardenStackParamList } from '@/navigation/GardenStackNavigator';
import { useTheme } from '@/providers/ThemeProvider';
import { useSafeAreaPadding } from '@/hooks/useSafeAreaPadding';
import { Doc } from '@/types/convex';
import { getBaseSeedRate } from '@/utils/plantHelpers';
import { api } from '@convex/_generated/api';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useMutation, useQuery } from 'convex/react';
import { ShoppingBag, Package, Sparkles } from 'lucide-react-native';
import React, { useState, useMemo } from 'react';
import { Alert, StyleSheet, Text, View, ScrollView } from 'react-native';

type GardenScreenNavigationProp = StackNavigationProp<GardenStackParamList, 'GardenMain'>;

/**
 * Garden screen - main gamified hub of the app.
 * Implements CC-30 (Link with Partner button) and partner linking functionality.
 */
export function GardenScreen(): React.ReactElement {
  const { theme } = useTheme();
  const safeArea = useSafeAreaPadding();
  const navigation = useNavigation<GardenScreenNavigationProp>();
  const [isPlantModalVisible, setIsPlantModalVisible] = useState(false);
  const [selectedPosition, setSelectedPosition] = useState<{ row: number; col: number } | null>(
    null
  );
  const [selectedPlant, setSelectedPlant] = useState<Doc<'plants'> | null>(null);
  const [isPartnerLinkingModalVisible, setIsPartnerLinkingModalVisible] = useState(false);

  const currentCouple = useQuery(api.couples.getCurrentCoupleWithGardenDetails);
  const partnerInfo = useQuery(api.couples.getPartnerInfo);
  const partnerRecentActivities = useQuery(api.couples.getPartnerRecentActivities);
  const clearStone = useMutation(api.couples.clearStone);
  const placePlant = useMutation(api.couples.placePlant);
  const removePlant = useMutation(api.couples.removePlant);

  // Prestige system queries and mutations
  const prestigeCost = useQuery(api.couples.getPrestigeCost);
  const canAffordPrestige = useQuery(api.couples.canAffordPrestige);
  const prestigeToNextSeason = useMutation(api.couples.prestigeToNextSeason);

  // Convert backend garden grid to UI format
  const gardenGrid = useMemo<GridCell[][]>(() => {
    if (!currentCouple?.gardenGrid) {
      return Array(4)
        .fill(null)
        .map(() =>
          Array(4)
            .fill(null)
            .map(() => ({ type: 'empty', plant: null, stoneClearCost: null }))
        );
    }

    const grid: GridCell[][] = Array(4)
      .fill(null)
      .map(() => Array(4).fill(null));
    const stoneCosts = [4, 6, 8, 10, 12];
    let stoneIndex = 0;

    // Convert flat array to 2D grid
    for (let i = 0; i < 16; i++) {
      const row = Math.floor(i / 4);
      const col = i % 4;
      const cell = currentCouple.gardenGrid[i];

      // Initially, null cells are stones based on stonesRemaining count
      if (cell === null && stoneIndex < currentCouple.stonesRemaining) {
        grid[row][col] = {
          type: 'stone',
          plant: null,
          stoneClearCost: stoneCosts[stoneIndex] || 12,
        };
        stoneIndex++;
      } else if (cell && typeof cell === 'object' && 'plantId' in cell) {
        // This is a plant instance with details populated from the query
        grid[row][col] = {
          type: 'plant',
          plant: cell,
          stoneClearCost: null,
        };
      } else {
        grid[row][col] = {
          type: 'empty',
          plant: null,
          stoneClearCost: null,
        };
      }
    }

    return grid;
  }, [currentCouple]);

  const handlePrestige = () => {
    if (!canAffordPrestige || !prestigeCost) {
      return;
    }

    Alert.alert(
      'Start New Season',
      `Are you ready to advance to Season ${(currentCouple?.prestigeLevel || 0) + 1}?\n\n` +
        `Cost: ${prestigeCost.toLocaleString()} Seeds\n` +
        `Your garden will be reset, but you'll keep one of each discovered plant and gain a permanent +10% bonus to seed generation.\n\n` +
        `This action cannot be undone.`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Start New Season',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await prestigeToNextSeason();
              Alert.alert(
                'Welcome to the New Season!',
                `Season ${result.newSeasonLevel} has begun!\n\n` +
                  `• ${result.plantsPreserved.length} plants preserved\n` +
                  `• +${result.newBonus}% total seed bonus\n` +
                  `• Fresh garden ready for planting`,
                [{ text: 'Continue', style: 'default' }]
              );
            } catch (error) {
              Alert.alert('Error', `Failed to prestige: ${error}`);
            }
          },
        },
      ]
    );
  };

  const handleGridTap = (row: number, col: number) => {
    const cell = gardenGrid[row][col];

    if (cell.type === 'stone') {
      // Handle stone clearing
      const cost = cell.stoneClearCost || 0;
      if ((currentCouple?.seeds || 0) >= cost) {
        Alert.alert('Clear Stone', `Clear this stone for ${cost} Seeds?`, [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Clear',
            style: 'destructive',
            onPress: async () => {
              try {
                const gridIndex = row * 4 + col;
                await clearStone({ gridIndex });
              } catch {
                Alert.alert('Error', 'Failed to clear stone');
              }
            },
          },
        ]);
      } else {
        Alert.alert('Not Enough Seeds', `You need ${cost} Seeds to clear this stone.`);
      }
    } else {
      // Handle plant placement/editing
      setSelectedPosition({ row, col });
      setSelectedPlant(cell.plant && 'plant' in cell.plant ? cell.plant.plant : null);
      setIsPlantModalVisible(true);
    }
  };

  const handlePlantSelect = (plant: Doc<'plants'> | null) => {
    setSelectedPlant(plant);
  };

  const handleConfirm = async () => {
    if (selectedPosition && selectedPlant) {
      try {
        const gridIndex = selectedPosition.row * 4 + selectedPosition.col;
        const existingPlant = gardenGrid[selectedPosition.row][selectedPosition.col].plant;

        if (existingPlant) {
          // Remove existing plant first
          await removePlant({ gridIndex });
        }

        // Place new plant
        await placePlant({
          gridIndex,
          plantId: selectedPlant._id,
        });
      } catch {
        Alert.alert('Error', 'Failed to place plant');
      }
    }
    setIsPlantModalVisible(false);
    setSelectedPosition(null);
    setSelectedPlant(null);
  };

  // Calculate total seed generation rate
  const calculateSeedRate = () => {
    let totalRate = 0;
    gardenGrid.forEach(row => {
      row.forEach(cell => {
        if (cell.type === 'plant' && cell.plant && cell.plant.plant) {
          // Defensive check for nested plant object
          const baseRate = getBaseSeedRate(cell.plant.plant.rarity);
          const levelMultiplier = cell.plant.level || 1;
          totalRate += baseRate * levelMultiplier;
        }
      });
    });
    // Apply prestige bonus as a percentage (prestigeBonus is already a decimal, e.g., 0.1 for 10%)
    return totalRate * (1 + (currentCouple?.prestigeBonus || 0));
  };

  const seedRate = calculateSeedRate();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Background Environment */}
      <GardenEnvironment isDaytime={true} />

      <Header
        showBackButton={false}
        seedCount={currentCouple?.seeds || 0}
        bloomCount={currentCouple?.blooms || 0}
        rightAction={
          <HeaderActionGroup>
            <HeaderIconButton
              icon={Package}
              onPress={() => navigation.navigate('Inventory')}
              accessibilityLabel="Open inventory"
            />
          </HeaderActionGroup>
        }
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingBottom: safeArea.bottom + theme.spacing.lg,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Partner Status Area */}
        <PartnerStatusBar
          partnerName={partnerInfo?.partner?.displayName || null}
          recentActivities={partnerRecentActivities || []}
          onLinkPartner={() => setIsPartnerLinkingModalVisible(true)}
        />

        {/* Seed Generation Indicator */}
        <SeedGenerationIndicator
          seedRate={seedRate}
          totalSeeds={currentCouple?.seeds || 0}
          bonusMultiplier={1 + (currentCouple?.prestigeBonus || 0)}
        />

        {/* Garden Content */}
        <PixelCard style={styles.gardenCard} padding="large">
          <Text style={[styles.gardenTitle, { color: theme.colors.text }]}>
            Your Cottage Garden
          </Text>
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
            Tap empty plots to plant, stones to clear them
          </Text>

          {/* Isometric Garden Grid */}
          <IsometricGrid
            gardenGrid={gardenGrid}
            onGridTap={handleGridTap}
            seedCount={currentCouple?.seeds || 0}
          />

          {/* Season Display */}
          {currentCouple && currentCouple.prestigeLevel > 0 && (
            <View style={styles.seasonContainer}>
              <Sparkles color={theme.colors.highlight} size={20} />
              <Text style={[styles.seasonDisplay, { color: theme.colors.primary }]}>
                Season {currentCouple.prestigeLevel}
              </Text>
              <Text style={[styles.bonusText, { color: theme.colors.textSecondary }]}>
                +{(currentCouple.prestigeBonus * 100).toFixed(0)}% seed bonus
              </Text>
            </View>
          )}
        </PixelCard>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <PixelButton
            title="Visit Cottage Shop"
            icon={ShoppingBag}
            onPress={() => navigation.navigate('Shop')}
            variant="primary"
            size="large"
            style={styles.shopButton}
          />

          {/* Prestige Button */}
          {prestigeCost && canAffordPrestige && (
            <PixelButton
              title={`New Season (${prestigeCost.toLocaleString()} Seeds)`}
              icon={Sparkles}
              onPress={handlePrestige}
              variant="accent"
              size="medium"
            />
          )}
        </View>
      </ScrollView>

      {/* Plant Selection Modal */}
      <PlantSelectionModal
        isVisible={isPlantModalVisible}
        onClose={() => setIsPlantModalVisible(false)}
        onPlantSelect={handlePlantSelect}
        selectedPlant={selectedPlant}
        onConfirm={handleConfirm}
        originalPlant={
          selectedPosition && gardenGrid[selectedPosition.row][selectedPosition.col]?.plant
            ? gardenGrid[selectedPosition.row][selectedPosition.col].plant?.plant
            : null
        }
      />

      {/* Partner Linking Modal */}
      <PartnerLinkingModal
        isVisible={isPartnerLinkingModalVisible}
        onClose={() => setIsPartnerLinkingModalVisible(false)}
        onPartnerLinked={() => {
          // Refresh data after partner linking
          setIsPartnerLinkingModalVisible(false);
          Alert.alert(
            'Partnership Established!',
            'Your accounts have been successfully linked. Welcome to your shared cottage garden!',
            [{ text: 'Continue', style: 'default' }]
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  gardenCard: {
    marginHorizontal: 16,
    marginVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gardenTitle: {
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
  },
  seasonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    gap: 8,
  },
  seasonDisplay: {
    fontSize: 18,
    fontWeight: '700',
  },
  bonusText: {
    fontSize: 14,
    fontWeight: '500',
  },
  actionButtons: {
    marginHorizontal: 16,
    marginTop: 16,
    gap: 12,
  },
  shopButton: {
    width: '100%',
  },
});
