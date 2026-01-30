import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@/providers/ThemeProvider';
import { useNavigation } from '@react-navigation/native';
import { TreePine, Calendar, ShoppingBag, List, Plus, Users } from 'lucide-react-native';

interface QuickActionButtonProps {
  icon: React.ComponentType<{ size: number; color: string }>;
  label: string;
  onPress: () => void;
  color?: string;
}

/**
 * Individual quick action button component.
 * @param {QuickActionButtonProps} props - Button props
 * @returns {React.ReactElement} Quick action button
 */
function QuickActionButton({
  icon: Icon,
  label,
  onPress,
  color,
}: QuickActionButtonProps): React.ReactElement {
  const { theme } = useTheme();
  const buttonColor = color || theme.colors.primary;

  return (
    <TouchableOpacity style={styles.actionButton} onPress={onPress} accessibilityLabel={label}>
      <View style={[styles.iconContainer, { backgroundColor: buttonColor + '15' }]}>
        <Icon size={24} color={buttonColor} />
      </View>
      <Text style={[styles.actionLabel, { color: theme.colors.text }]} numberOfLines={1}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

interface QuickActionsProps {
  hasPartner?: boolean;
  onLinkPartner?: () => void;
}

/**
 * Quick actions grid for the dashboard.
 * Provides quick navigation to key features.
 * @param {QuickActionsProps} props - Component props
 * @returns {React.ReactElement} Quick actions component
 */
export function QuickActions({ hasPartner, onLinkPartner }: QuickActionsProps): React.ReactElement {
  const { theme } = useTheme();
  const navigation = useNavigation<any>();

  const actions = [
    {
      icon: TreePine,
      label: 'Garden',
      onPress: () => navigation.navigate('Garden'),
      color: theme.colors.primary,
    },
    {
      icon: Calendar,
      label: 'Schedule',
      onPress: () => navigation.navigate('Schedule'),
      color: theme.colors.secondary,
    },
    {
      icon: ShoppingBag,
      label: 'Shop',
      onPress: () => navigation.navigate('Garden'),
      color: theme.colors.accent,
    },
    {
      icon: List,
      label: 'Lists',
      onPress: () => navigation.navigate('Lists'),
      color: theme.colors.highlight,
    },
    {
      icon: Plus,
      label: 'Add Event',
      onPress: () => navigation.navigate('Schedule'),
      color: theme.colors.primary,
    },
    {
      icon: Users,
      label: hasPartner ? 'Partner' : 'Link Partner',
      onPress: hasPartner ? () => navigation.navigate('Garden') : onLinkPartner || (() => {}),
      color: hasPartner ? theme.colors.secondary : theme.colors.destructive,
    },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.grid}>
        {actions.map((action, index) => (
          <QuickActionButton
            key={index}
            icon={action.icon}
            label={action.label}
            onPress={action.onPress}
            color={action.color}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -8,
  },
  actionButton: {
    width: '33.333%',
    paddingHorizontal: 8,
    marginBottom: 16,
    alignItems: 'center',
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  actionLabel: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
});
