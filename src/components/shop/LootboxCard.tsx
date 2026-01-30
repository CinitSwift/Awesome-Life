import { useTheme } from '@/providers/ThemeProvider';
import { useQuery } from 'convex/react';
import { Doc } from '@/types/convex';
import { api } from '@convex/_generated/api';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

/**
 * @interface LootboxCardProps
 * @prop {Doc<'lootboxes'>} lootbox - The lootbox data to display
 * @prop {() => void} onPress - Callback when lootbox card is pressed
 */
interface LootboxCardProps {
  lootbox: Doc<'lootboxes'>;
  onPress: () => void;
}

/**
 * Simplified lootbox card component for the shop.
 * Displays minimal lootbox information and triggers detail modal on press.
 * @param {LootboxCardProps} props - The props for the component.
 * @returns {React.ReactElement} A styled lootbox card with click functionality.
 */
export const LootboxCard: React.FC<LootboxCardProps> = ({ lootbox, onPress }) => {
  const { theme } = useTheme();

  // Get current couple data for currency display
  const currentCouple = useQuery(api.couples.getCurrentCouple);

  if (!lootbox) {
    return null;
  }

  // Check if user has enough currency
  const currentAmount =
    lootbox.currency === 'seeds' ? currentCouple?.seeds || 0 : currentCouple?.blooms || 0;
  const canAfford = currentAmount >= lootbox.cost;

  const getLootboxEmoji = () => {
    return lootbox.currency === 'seeds' ? '🌿' : '🌸';
  };

  const getPriceColor = () => {
    return lootbox.currency === 'seeds' ? theme.colors.primary : theme.colors.accent;
  };

  return (
    <TouchableOpacity
      style={[
        styles.lootBoxCard,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      {/* Lootbox Header */}
      <View style={styles.lootBoxHeader}>
        <Text style={styles.lootBoxEmoji}>{getLootboxEmoji()}</Text>
        <View style={styles.lootBoxInfo}>
          <Text style={[styles.lootBoxTitle, { color: theme.colors.text }]}>{lootbox.name}</Text>
          <Text style={[styles.lootBoxPrice, { color: getPriceColor() }]}>
            {lootbox.cost} {lootbox.currency === 'seeds' ? 'Seeds' : 'Blooms'}
          </Text>
        </View>
      </View>

      {/* Currency Status Indicator */}
      <View
        style={[
          styles.statusIndicator,
          {
            backgroundColor: canAfford
              ? theme.colors.primary + '20'
              : theme.colors.destructive + '20',
          },
        ]}
      >
        <Text
          style={[
            styles.statusText,
            {
              color: canAfford ? theme.colors.primary : theme.colors.destructive,
            },
          ]}
        >
          {canAfford ? 'Can afford' : 'Insufficient funds'}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  lootBoxCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  lootBoxHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  lootBoxEmoji: {
    fontSize: 28,
    marginRight: 12,
  },
  lootBoxInfo: {
    flex: 1,
  },
  lootBoxTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  lootBoxPrice: {
    fontSize: 16,
    fontWeight: '600',
  },
  statusIndicator: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignItems: 'center',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
