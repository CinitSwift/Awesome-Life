import { Header, HeaderIconButton } from '@/components/base';
import { LootboxCard } from '@/components/shop/LootboxCard';
import { LootboxDetailModal } from '@/components/shop/LootboxDetailModal';
import { LootboxOpeningModal } from '@/components/shop/LootboxOpeningModal';
import { ShopItemCard } from '@/components/shop/ShopItemCard';
import { GardenStackParamList } from '@/navigation/GardenStackNavigator';
import { useTheme } from '@/providers/ThemeProvider';
import { useSafeAreaPadding } from '@/hooks/useSafeAreaPadding';
import { Doc } from '@/types/convex';
import { api } from '@convex/_generated/api';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useMutation, useQuery } from 'convex/react';
import { Package } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

type ShopScreenNavigationProp = StackNavigationProp<GardenStackParamList, 'Shop'>;

/**
 * Shop screen - central point for in-game economy transactions.
 * Implements the unified shop layout from the spec with daily items and loot boxes.
 */
export function ShopScreen(): React.ReactElement {
  const { theme } = useTheme();
  const safeArea = useSafeAreaPadding();
  const navigation = useNavigation<ShopScreenNavigationProp>();

  // Get current couple data for currency display
  const currentCouple = useQuery(api.couples.getCurrentCouple);
  const dailyShop = useQuery(api.shop.getDailyShop);
  const activeLootboxes = useQuery(api.lootboxes.getActiveLootboxes);

  // Mutation to generate daily shop items
  const generateDailyShop = useMutation(api.shop.generateDailyShop);

  // Modal state management
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedLootbox, setSelectedLootbox] = useState<Doc<'lootboxes'> | null>(null);
  const [openingModalVisible, setOpeningModalVisible] = useState(false);
  const [rewardPlant, setRewardPlant] = useState<Doc<'plants'> | null>(null);
  const [isNewDiscovery, setIsNewDiscovery] = useState(false);
  const [openedLootBoxName, setOpenedLootBoxName] = useState<string>('');

  // Generate shop items if they don't exist
  useEffect(() => {
    if (dailyShop && dailyShop.items.length === 0) {
      const today = new Date().toISOString().split('T')[0];
      generateDailyShop({ date: today }).catch(console.error);
    }
  }, [dailyShop, generateDailyShop]);

  // Handle lootbox card press (open detail modal)
  const handleLootboxPress = (lootbox: Doc<'lootboxes'>) => {
    setSelectedLootbox(lootbox);
    setDetailModalVisible(true);
  };

  // Handle lootbox reward received (from detail modal)
  const handleRewardReceived = (
    plant: Doc<'plants'>,
    newDiscovery: boolean,
    lootboxName: string
  ) => {
    setRewardPlant(plant);
    setIsNewDiscovery(newDiscovery);
    setOpenedLootBoxName(lootboxName);
    setOpeningModalVisible(true);
    // Close detail modal when reward is received
    setDetailModalVisible(false);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Header
        showBackButton={true}
        onBackPress={() => navigation.goBack()}
        seedCount={currentCouple?.seeds || 0}
        bloomCount={currentCouple?.blooms || 0}
        rightAction={
          <HeaderIconButton
            icon={Package}
            onPress={() => navigation.navigate('Inventory')}
            accessibilityLabel="Open inventory"
          />
        }
      />

      <ScrollView
        style={styles.content}
        contentContainerStyle={{
          paddingBottom: safeArea.bottom + 16,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Daily Plant/Decoration Items */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            🌱 Daily Garden Selection
          </Text>
          <Text style={[styles.sectionSubtitle, { color: theme.colors.textSecondary }]}>
            Fresh plants and decorations • Refreshes daily
          </Text>

          <View style={styles.itemList}>
            {dailyShop && dailyShop.items.length > 0 ? (
              dailyShop.items
                .filter(shopItem => shopItem.itemType === 'plant' && shopItem.item)
                .map((shopItem, index) => (
                  <ShopItemCard
                    key={`plant-${index}`}
                    item={shopItem.item!}
                    itemType="plant"
                    price={shopItem.price}
                    currency={shopItem.currency}
                  />
                ))
            ) : (
              <View style={[styles.placeholderCard, { backgroundColor: theme.colors.surface }]}>
                <Text style={[styles.placeholderText, { color: theme.colors.textSecondary }]}>
                  {dailyShop === undefined
                    ? 'Loading daily items...'
                    : 'Generating daily selection...'}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Daily Avatar Vanity Items */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            ✨ Daily Avatar Items
          </Text>
          <Text style={[styles.sectionSubtitle, { color: theme.colors.textSecondary }]}>
            Cosmetic items for your avatar • Common items: Seeds, Rare+: Blooms
          </Text>

          <View style={styles.itemList}>
            {dailyShop && dailyShop.items.length > 0 ? (
              dailyShop.items
                .filter(shopItem => shopItem.itemType === 'vanity' && shopItem.item)
                .map((shopItem, index) => (
                  <ShopItemCard
                    key={`vanity-${index}`}
                    item={shopItem.item!}
                    itemType="vanity"
                    price={shopItem.price}
                    currency={shopItem.currency}
                  />
                ))
            ) : (
              <View style={[styles.placeholderCard, { backgroundColor: theme.colors.surface }]}>
                <Text style={[styles.placeholderText, { color: theme.colors.textSecondary }]}>
                  {dailyShop === undefined
                    ? 'Loading avatar items...'
                    : 'Generating daily selection...'}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Loot Boxes */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>📦 Mystery Boxes</Text>
          <Text style={[styles.sectionSubtitle, { color: theme.colors.textSecondary }]}>
            Try your luck with surprise plant discoveries
          </Text>

          <View style={styles.lootBoxContainer}>
            {activeLootboxes && activeLootboxes.length > 0 ? (
              activeLootboxes.map(lootbox => (
                <LootboxCard
                  key={lootbox._id}
                  lootbox={lootbox}
                  onPress={() => handleLootboxPress(lootbox)}
                />
              ))
            ) : (
              <View style={[styles.placeholderCard, { backgroundColor: theme.colors.surface }]}>
                <Text style={[styles.placeholderText, { color: theme.colors.textSecondary }]}>
                  {activeLootboxes === undefined
                    ? 'Loading lootboxes...'
                    : 'No lootboxes available'}
                </Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      {/* Lootbox Detail Modal */}
      {selectedLootbox && (
        <LootboxDetailModal
          isVisible={detailModalVisible}
          onClose={() => {
            setDetailModalVisible(false);
            setSelectedLootbox(null);
          }}
          lootbox={selectedLootbox}
          onRewardReceived={handleRewardReceived}
        />
      )}

      {/* Lootbox Opening Modal */}
      {rewardPlant && (
        <LootboxOpeningModal
          isVisible={openingModalVisible}
          onClose={() => setOpeningModalVisible(false)}
          plant={rewardPlant}
          isNewDiscovery={isNewDiscovery}
          lootBoxType={openedLootBoxName as 'standard' | 'premium'}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    marginBottom: 16,
  },
  itemGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  itemList: {
    gap: 8,
  },
  placeholderCard: {
    width: '100%',
    height: 120,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#ccc',
  },
  placeholderText: {
    fontSize: 16,
    fontWeight: '500',
  },
  lootBoxContainer: {
    gap: 12,
  },
});
