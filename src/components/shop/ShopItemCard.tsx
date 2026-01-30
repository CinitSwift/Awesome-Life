import { useToast } from '@/components/base/Toast';
import { useTheme } from '@/providers/ThemeProvider';
import { Doc } from '@/types/convex';
import { getRarityColor } from '@/utils/plantHelpers';
import { getPlantImageSource } from '@/utils/plantImages';
import { api } from '@convex/_generated/api';
import { useMutation, useQuery } from 'convex/react';
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, Image } from 'react-native';

/**
 * @interface ShopItemCardProps
 * @prop {Doc<'plants'> | Doc<'vanityItems'>} item - The plant or vanity item for sale
 * @prop {'plant' | 'vanity'} itemType - The type of item
 * @prop {number} price - The price of the item
 * @prop {'seeds' | 'blooms'} currency - The currency type
 */
interface ShopItemCardProps {
  item: Doc<'plants'> | Doc<'vanityItems'>;
  itemType: 'plant' | 'vanity';
  price: number;
  currency: 'seeds' | 'blooms';
}

/**
 * Shop item card component for daily shop items.
 * Displays plant or vanity item information with purchase functionality.
 * @param {ShopItemCardProps} props - The props for the component.
 * @returns {React.ReactElement} A styled shop item card with purchase functionality.
 */
export const ShopItemCard: React.FC<ShopItemCardProps> = ({ item, itemType, price, currency }) => {
  const { theme } = useTheme();
  const { showToast } = useToast();
  const [isPurchasing, setIsPurchasing] = useState(false);

  // Get current couple data for currency display
  const currentCouple = useQuery(api.couples.getCurrentCouple);
  const purchaseShopItem = useMutation(api.shop.purchaseShopItem);

  // Check if user has enough currency
  const currentAmount =
    currency === 'seeds' ? currentCouple?.seeds || 0 : currentCouple?.blooms || 0;
  const canAfford = currentAmount >= price;

  const handlePurchase = async () => {
    if (!canAfford || isPurchasing) return;

    setIsPurchasing(true);
    try {
      const result = await purchaseShopItem({
        itemType,
        itemId: item._id,
        price,
        currency,
      });

      if (result.success) {
        // Show success toast
        const currencyName = currency === 'seeds' ? 'Seeds' : 'Blooms';
        const itemIcon = itemType === 'plant' ? '🌱' : '👕';
        showToast(`Purchased ${item.name} for ${price} ${currencyName}!`, 'success', {
          icon: itemIcon,
        });
      }
    } catch (error) {
      console.error('Failed to purchase shop item:', error);
      showToast('Failed to purchase item. Please try again.', 'error', { icon: '❌' });
    } finally {
      setIsPurchasing(false);
    }
  };

  const getItemTypeEmoji = () => {
    return itemType === 'plant' ? '🪴' : '👕';
  };

  const getPriceColor = () => {
    return currency === 'seeds' ? theme.colors.primary : theme.colors.accent;
  };

  return (
    <View
      style={[
        styles.itemCard,
        {
          backgroundColor: theme.colors.surface,
          borderColor: item.rarity ? getRarityColor(item.rarity) : theme.colors.border,
          opacity: canAfford ? 1 : 0.6,
        },
      ]}
    >
      {/* Item Image/Icon */}
      <View
        style={[
          styles.itemImageContainer,
          {
            backgroundColor: item.rarity
              ? getRarityColor(item.rarity) + '20'
              : theme.colors.surfaceVariant,
            borderColor: item.rarity ? getRarityColor(item.rarity) : theme.colors.border,
            borderWidth: 2,
          },
        ]}
      >
        {itemType === 'plant' && item.spriteFile && getPlantImageSource(item.spriteFile) ? (
          <Image
            source={getPlantImageSource(item.spriteFile)}
            style={styles.plantImage}
            resizeMode="contain"
          />
        ) : (
          <Text style={styles.itemEmoji}>{getItemTypeEmoji()}</Text>
        )}
      </View>

      {/* Item Details */}
      <View style={styles.itemDetails}>
        <Text style={[styles.itemName, { color: theme.colors.text }]} numberOfLines={1}>
          {item.name}
        </Text>

        {item.rarity && (
          <Text style={[styles.itemRarity, { color: getRarityColor(item.rarity) }]}>
            {item.rarity.charAt(0).toUpperCase() + item.rarity.slice(1)}
          </Text>
        )}

        {/* Price Display */}
        <View style={styles.priceContainer}>
          <Text style={[styles.itemPrice, { color: getPriceColor() }]}>
            {price} {currency === 'seeds' ? 'Seeds' : 'Blooms'}
          </Text>
          {!canAfford && (
            <Text style={[styles.insufficientFundsText, { color: theme.colors.destructive }]}>
              Not enough {currency}
            </Text>
          )}
        </View>
      </View>

      {/* Purchase Button */}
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
        <Text
          style={[
            styles.purchaseButtonText,
            {
              color:
                canAfford && !isPurchasing ? theme.colors.background : theme.colors.textSecondary,
            },
          ]}
        >
          {isPurchasing ? '...' : canAfford ? 'Buy' : '✗'}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  itemCard: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: 12,
    borderWidth: 2,
    marginBottom: 8,
    alignItems: 'center',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  itemImageContainer: {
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
    marginRight: 8,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  itemRarity: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 4,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: '700',
    marginRight: 8,
  },
  insufficientFundsText: {
    fontSize: 10,
    fontWeight: '500',
  },
  purchaseButton: {
    width: 48,
    height: 36,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  purchaseButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
