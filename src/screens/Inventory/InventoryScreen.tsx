import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Image,
} from 'react-native';
import { useTheme } from '@/providers/ThemeProvider';
import { useToast } from '@/components/base/Toast';
import { getPlantImageSource } from '@/utils/plantImages';
import { PlantUpgradeModal } from '@/components/inventory/PlantUpgradeModal';
import { useNavigation } from '@react-navigation/native';
import { useQuery } from 'convex/react';
import { api } from '@convex/_generated/api';
import { ArrowLeft } from 'lucide-react-native';
import { getRarityColor, getRarityName } from '@/utils/plantHelpers';

type TabType = 'plants' | 'vanity';

/**
 * Inventory screen displaying owned plants and vanity items with upgrade functionality.
 * Accessible from both Garden and Shop screens via header buttons.
 */
export function InventoryScreen(): React.ReactElement {
  const { theme } = useTheme();
  const { showToast } = useToast();
  const navigation = useNavigation();
  const [activeTab, setActiveTab] = useState<TabType>('plants');
  const [upgradeModalVisible, setUpgradeModalVisible] = useState(false);
  const [selectedPlantForUpgrade, setSelectedPlantForUpgrade] = useState<(typeof plants)[0] | null>(
    null
  );

  // Get inventory data
  const inventoryData = useQuery(api.inventory.getUserInventory);
  const currentCouple = useQuery(api.couples.getCurrentCouple);

  const isLoading = !inventoryData || !currentCouple;

  // Filter inventory by tab
  const plants = inventoryData?.filter(item => item.itemType === 'plant' && item.isOwned) || [];
  const vanityItems: any[] = []; // TODO: Implement vanity items in inventory query

  const handleUpgradePress = (plant: (typeof plants)[0]) => {
    setSelectedPlantForUpgrade(plant);
    setUpgradeModalVisible(true);
  };

  const handleUpgradeSuccess = () => {
    // The inventory will automatically update via Convex reactivity
    showToast('Plant upgraded successfully!', 'success', { icon: '⬆️' });
  };

  const renderTabButton = (tab: TabType, label: string, count: number) => (
    <TouchableOpacity
      style={[
        styles.tabButton,
        {
          backgroundColor: activeTab === tab ? theme.colors.primary : theme.colors.surface,
          borderColor: activeTab === tab ? theme.colors.primary : theme.colors.border,
        },
      ]}
      onPress={() => setActiveTab(tab)}
    >
      <Text
        style={[
          styles.tabButtonText,
          {
            color: activeTab === tab ? theme.colors.background : theme.colors.text,
          },
        ]}
      >
        {label} ({count})
      </Text>
    </TouchableOpacity>
  );

  const renderPlantItem = (item: (typeof plants)[0]) => (
    <View
      key={item._id}
      style={[
        styles.inventoryItem,
        {
          backgroundColor: theme.colors.surface,
          borderColor: getRarityColor(item.plant.rarity),
        },
      ]}
    >
      {/* Plant Info */}
      <View style={styles.itemInfo}>
        <View
          style={[
            styles.itemIcon,
            {
              backgroundColor: getRarityColor(item.plant.rarity) + '20',
              borderColor: getRarityColor(item.plant.rarity),
              borderWidth: 2,
            },
          ]}
        >
          {item.plant.spriteFile && getPlantImageSource(item.plant.spriteFile) ? (
            <Image
              source={getPlantImageSource(item.plant.spriteFile)}
              style={styles.plantImage}
              resizeMode="contain"
            />
          ) : (
            <Text style={styles.itemEmoji}>🌱</Text>
          )}
        </View>

        <View style={styles.itemDetails}>
          <Text style={[styles.itemName, { color: theme.colors.text }]}>{item.plant.name}</Text>
          <Text style={[styles.itemRarity, { color: getRarityColor(item.plant.rarity) }]}>
            {getRarityName(item.plant.rarity)}
          </Text>
          <Text style={[styles.itemQuantity, { color: theme.colors.textSecondary }]}>
            Quantity: {item.quantity}
          </Text>
        </View>
      </View>

      {/* Upgrade Button */}
      <TouchableOpacity
        style={[
          styles.upgradeButton,
          {
            backgroundColor:
              item.quantity > 1 ? theme.colors.primary + '20' : theme.colors.surfaceVariant,
            borderColor: item.quantity > 1 ? theme.colors.primary : theme.colors.border,
          },
        ]}
        onPress={() => handleUpgradePress(item)}
        disabled={item.quantity <= 1}
      >
        <Text
          style={[
            styles.upgradeButtonText,
            { color: item.quantity > 1 ? theme.colors.primary : theme.colors.textSecondary },
          ]}
        >
          Upgrade
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderVanityItem = (item: any) => (
    <View
      key={item._id}
      style={[
        styles.inventoryItem,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
        },
      ]}
    >
      <View style={styles.itemInfo}>
        <View style={[styles.itemIcon, { backgroundColor: theme.colors.surfaceVariant }]}>
          <Text style={styles.itemEmoji}>👕</Text>
        </View>

        <View style={styles.itemDetails}>
          <Text style={[styles.itemName, { color: theme.colors.text }]}>
            {item.item?.name || 'Vanity Item'}
          </Text>
          <Text style={[styles.itemQuantity, { color: theme.colors.textSecondary }]}>
            Quantity: {item.quantity}
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={[
          styles.equipButton,
          { backgroundColor: theme.colors.accent + '20', borderColor: theme.colors.accent },
        ]}
        onPress={() => showToast('Avatar customization coming soon!', 'info', { icon: '👕' })}
      >
        <Text style={[styles.equipButtonText, { color: theme.colors.accent }]}>Equip</Text>
      </TouchableOpacity>
    </View>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: theme.colors.text }]}>
            Loading inventory...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <ArrowLeft color={theme.colors.text} size={24} strokeWidth={2} />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={[styles.headerTitle, { color: theme.colors.text }]}>Inventory</Text>
            <Text style={[styles.headerSubtitle, { color: theme.colors.textSecondary }]}>
              {currentCouple?.seeds || 0} Seeds • {currentCouple?.blooms || 0} Blooms
            </Text>
          </View>
          <View style={styles.headerSpacer} />
        </View>
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        {renderTabButton('plants', 'Plants', plants.length)}
        {renderTabButton('vanity', 'Vanity', vanityItems.length)}
      </View>

      {/* Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {activeTab === 'plants' && (
          <View style={styles.tabContent}>
            {plants.length > 0 ? (
              plants.map(renderPlantItem)
            ) : (
              <View style={styles.emptyState}>
                <Text style={[styles.emptyStateText, { color: theme.colors.textSecondary }]}>
                  No plants in your inventory yet.
                  {'\n'}Visit the shop to get some plants!
                </Text>
              </View>
            )}
          </View>
        )}

        {activeTab === 'vanity' && (
          <View style={styles.tabContent}>
            {vanityItems.length > 0 ? (
              vanityItems.map(renderVanityItem)
            ) : (
              <View style={styles.emptyState}>
                <Text style={[styles.emptyStateText, { color: theme.colors.textSecondary }]}>
                  No vanity items in your inventory yet.
                  {'\n'}Visit the shop to get some cosmetics!
                </Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Plant Upgrade Modal */}
      <PlantUpgradeModal
        isVisible={upgradeModalVisible}
        onClose={() => {
          setUpgradeModalVisible(false);
          setSelectedPlantForUpgrade(null);
        }}
        plant={selectedPlantForUpgrade}
        onUpgradeSuccess={handleUpgradeSuccess}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    textAlign: 'center',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerSpacer: {
    width: 40,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    fontWeight: '500',
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  tabButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  tabContent: {
    paddingBottom: 20,
  },
  inventoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    marginBottom: 12,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  itemInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  itemIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  plantImage: {
    width: 36,
    height: 36,
  },
  itemEmoji: {
    fontSize: 24,
  },
  itemDetails: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  itemRarity: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 2,
  },
  itemQuantity: {
    fontSize: 12,
    fontWeight: '400',
  },
  upgradeButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
  },
  upgradeButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  equipButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
  },
  equipButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyState: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
});
