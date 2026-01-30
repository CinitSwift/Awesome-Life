import { Header } from '@/components/base';
import { useTheme } from '@/providers/ThemeProvider';
import { ListsScreen } from '@/screens/ListsScreen';
import { GymScreen } from '@/screens/Gym/GymScreen';
import { useQuery } from 'convex/react';
import { api } from '@convex/_generated/api';
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { List, Dumbbell } from 'lucide-react-native';

/**
 * Tracking screen that contains tabs for Lists and Gym
 * @returns {React.ReactElement} The tracking screen with tabs
 */
export const TrackingScreen = React.memo(function TrackingScreen(): React.ReactElement {
  const { theme } = useTheme();
  const [activeTab, setActiveTab] = useState<'lists' | 'gym'>('lists');
  const couple = useQuery(api.couples.getCurrentCouple);

  const styles = createStyles(theme);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Header
        showBackButton={false}
        seedCount={couple?.seeds || 0}
        bloomCount={couple?.blooms || 0}
      />

      {/* Tab Bar */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          onPress={() => setActiveTab('lists')}
          style={[styles.tab, activeTab === 'lists' && styles.activeTab]}
        >
          <List
            size={20}
            color={activeTab === 'lists' ? theme.colors.background : theme.colors.text}
          />
          <Text style={[styles.tabText, activeTab === 'lists' && styles.activeTabText]}>Lists</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('gym')}
          style={[styles.tab, activeTab === 'gym' && styles.activeTab]}
        >
          <Dumbbell
            size={20}
            color={activeTab === 'gym' ? theme.colors.background : theme.colors.text}
          />
          <Text style={[styles.tabText, activeTab === 'gym' && styles.activeTabText]}>Gym</Text>
        </TouchableOpacity>
      </View>

      {/* Tab Content */}
      <View style={styles.content}>{activeTab === 'lists' ? <ListsScreen /> : <GymScreen />}</View>
    </View>
  );
});

const createStyles = (theme: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
    },
    tabBar: {
      flexDirection: 'row',
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      gap: theme.spacing.sm,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    tab: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.xs,
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      borderRadius: theme.borderRadius.md,
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    activeTab: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    tabText: {
      fontSize: theme.typography.fontSize.md,
      fontWeight: theme.typography.fontWeight.medium as any,
      color: theme.colors.text,
    },
    activeTabText: {
      color: theme.colors.background,
    },
    content: {
      flex: 1,
    },
  });
