import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useTheme } from '@/providers/ThemeProvider';
import { useSafeAreaPadding } from '@/hooks/useSafeAreaPadding';
import { Header, PixelCard } from '@/components/base';
import { IsometricGrid, GridCell, GardenEnvironment } from '@/components/garden';
import { api } from '@convex/_generated/api';
import { useQuery } from 'convex/react';
import { useRoute, RouteProp } from '@react-navigation/native';
import { ProfileStackParamList } from '@/navigation/ProfileStackNavigator';
import { Sparkles } from 'lucide-react-native';

type FriendGardenScreenRouteProp = RouteProp<ProfileStackParamList, 'FriendGarden'>;

/**
 * Friend's garden screen - displays a read-only view of a friend's garden
 */
export function FriendGardenScreen(): React.ReactElement {
  const { theme } = useTheme();
  const safeArea = useSafeAreaPadding();
  const route = useRoute<FriendGardenScreenRouteProp>();
  const { coupleId, displayNames } = route.params;

  // Query friend's garden data
  const friendGarden = useQuery(api.friends.getFriendGarden, { coupleId });

  // Convert backend garden grid to UI format
  const gardenGrid = useMemo<GridCell[][]>(() => {
    if (!friendGarden?.couple.gardenGrid) {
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

    // Convert flat array to 2D grid
    for (let i = 0; i < 16; i++) {
      const row = Math.floor(i / 4);
      const col = i % 4;
      const cell = friendGarden.couple.gardenGrid[i];

      if (cell && typeof cell === 'object' && 'plantId' in cell) {
        // This is a plant instance with details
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
  }, [friendGarden]);

  // Dummy handler since grid is read-only
  const handleGridTap = () => {};

  if (!friendGarden) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Header showBackButton={true} />
        <View style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
            Loading garden...
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Background Environment */}
      <GardenEnvironment isDaytime={true} />

      <Header
        showBackButton={true}
        seedCount={friendGarden.couple.seeds}
        bloomCount={friendGarden.couple.blooms}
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
        {/* Garden Content */}
        <PixelCard style={styles.gardenCard} padding="large">
          <Text style={[styles.gardenTitle, { color: theme.colors.text }]}>
            {displayNames.join(' & ')}
            {"'"}s Cottage Garden
          </Text>
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
            Viewing friend{"'"}s garden
          </Text>

          {/* Isometric Garden Grid - Read Only */}
          <IsometricGrid
            gardenGrid={gardenGrid}
            onGridTap={handleGridTap}
            seedCount={0}
            readOnly={true}
          />

          {/* Season Display */}
          {friendGarden.couple.prestigeLevel > 0 && (
            <View style={styles.seasonContainer}>
              <Sparkles color={theme.colors.highlight} size={20} />
              <Text style={[styles.seasonDisplay, { color: theme.colors.primary }]}>
                Season {friendGarden.couple.prestigeLevel}
              </Text>
              <Text style={[styles.bonusText, { color: theme.colors.textSecondary }]}>
                +{(friendGarden.couple.prestigeBonus * 100).toFixed(0)}% seed bonus
              </Text>
            </View>
          )}
        </PixelCard>

        {/* Garden Stats */}
        <PixelCard style={styles.statsCard} padding="medium">
          <Text style={[styles.statsTitle, { color: theme.colors.text }]}>Garden Stats</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                {gardenGrid.flat().filter(cell => cell.type === 'plant').length}
              </Text>
              <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Plants</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                {friendGarden.couple.seeds.toLocaleString()}
              </Text>
              <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Seeds</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                {friendGarden.couple.blooms.toLocaleString()}
              </Text>
              <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Blooms</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                {friendGarden.couple.prestigeLevel}
              </Text>
              <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Season</Text>
            </View>
          </View>
        </PixelCard>
      </ScrollView>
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
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 16,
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
  statsCard: {
    marginHorizontal: 16,
    marginTop: 16,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
  },
});
