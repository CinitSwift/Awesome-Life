import { GymEntryForm } from '@/components/gym/GymEntryForm';
import { GymEntryItem } from '@/components/gym/GymEntryItem';
import { PersonalRecordsList } from '@/components/gym/PersonalRecordsList';
import { useTheme } from '@/providers/ThemeProvider';
import { useSafeAreaPadding } from '@/hooks/useSafeAreaPadding';
import { api } from '@convex/_generated/api';
import { useMutation, useQuery } from 'convex/react';
import { Plus, Trophy, Dumbbell } from 'lucide-react-native';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  SectionList,
} from 'react-native';
import { Id } from '@convex/_generated/dataModel';
import Toast from 'react-native-toast-message';

interface GymEntry {
  _id: Id<'gymEntries'>;
  _creationTime: number;
  userId: Id<'users'>;
  exercise: string;
  weight: number;
  reps: number;
  date: number;
  notes?: string;
  isPR: boolean;
  createdAt: number;
}

/**
 * Screen for tracking gym workouts and personal records
 * @returns {React.ReactElement} The gym tracking screen
 */
export const GymScreen = React.memo(function GymScreen(): React.ReactElement {
  const { theme } = useTheme();
  const safeArea = useSafeAreaPadding();
  const [showAddModal, setShowAddModal] = useState(false);
  const [showPRModal, setShowPRModal] = useState(false);
  const [editingEntry, setEditingEntry] = useState<GymEntry | null>(null);

  // Queries
  const gymEntries = useQuery(api.gym.getGymEntries, { limit: 50 });
  const personalRecords = useQuery(api.gym.getPersonalRecords);
  const isLoading = gymEntries === undefined;

  // Mutations
  const deleteEntry = useMutation(api.gym.deleteGymEntry);

  // Create styles
  const styles = createStyles(theme, safeArea);

  // Group entries by date
  const groupedEntries = useMemo(() => {
    if (!gymEntries) return [];

    const groups = new Map<string, GymEntry[]>();

    for (const entry of gymEntries) {
      const date = new Date(entry.date);
      const dateKey = date.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });

      if (!groups.has(dateKey)) {
        groups.set(dateKey, []);
      }
      groups.get(dateKey)!.push(entry);
    }

    return Array.from(groups.entries()).map(([date, data]) => ({
      title: date,
      data,
    }));
  }, [gymEntries]);

  // Calculate stats
  const stats = useMemo(() => {
    if (!gymEntries || !personalRecords) {
      return { totalPRs: 0, weeklyEntries: 0 };
    }

    const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const weeklyEntries = gymEntries.filter(entry => entry.createdAt > oneWeekAgo).length;

    return {
      totalPRs: personalRecords.length,
      weeklyEntries,
    };
  }, [gymEntries, personalRecords]);

  const handleAddEntry = useCallback((success: boolean, seedsEarned?: number, isPR?: boolean) => {
    setShowAddModal(false);
    setEditingEntry(null);

    if (success && seedsEarned && seedsEarned > 0) {
      Toast.show({
        type: 'success',
        text1: isPR ? 'New Personal Record! 🎉' : 'Exercise Logged!',
        text2: `+${seedsEarned} ${seedsEarned === 1 ? 'Seed' : 'Seeds'}`,
        position: 'bottom',
      });
    }
  }, []);

  const handleEditEntry = useCallback((entry: GymEntry) => {
    setEditingEntry(entry);
    setShowAddModal(true);
  }, []);

  const handleDeleteEntry = useCallback(
    async (entryId: Id<'gymEntries'>) => {
      try {
        await deleteEntry({ entryId });
        Toast.show({
          type: 'success',
          text1: 'Entry deleted',
          position: 'bottom',
        });
      } catch {
        Toast.show({
          type: 'error',
          text1: 'Failed to delete entry',
          position: 'bottom',
        });
      }
    },
    [deleteEntry]
  );

  const renderSectionHeader = useCallback(
    ({ section }: { section: { title: string } }) => (
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionHeaderText}>{section.title}</Text>
      </View>
    ),
    [styles]
  );

  const renderItem = useCallback(
    ({ item }: { item: GymEntry }) => (
      <GymEntryItem
        entry={item}
        onEdit={() => handleEditEntry(item)}
        onDelete={() => handleDeleteEntry(item._id)}
      />
    ),
    [handleEditEntry, handleDeleteEntry]
  );

  const keyExtractor = useCallback((item: GymEntry) => item._id, []);

  const ListHeaderComponent = useMemo(
    () => (
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Trophy size={24} color={theme.colors.highlight} />
          <Text style={styles.statNumber}>{stats.totalPRs}</Text>
          <Text style={styles.statLabel}>Total PRs</Text>
        </View>
        <View style={styles.statCard}>
          <Dumbbell size={24} color={theme.colors.primary} />
          <Text style={styles.statNumber}>{stats.weeklyEntries}</Text>
          <Text style={styles.statLabel}>This Week</Text>
        </View>
        <TouchableOpacity style={styles.statCard} onPress={() => setShowPRModal(true)}>
          <Text style={styles.viewPRsText}>View All PRs →</Text>
        </TouchableOpacity>
      </View>
    ),
    [stats, theme, styles]
  );

  const ListEmptyComponent = useMemo(
    () => (
      <View style={styles.emptyContainer}>
        <Dumbbell size={48} color={theme.colors.textSecondary} />
        <Text style={styles.emptyText}>
          No gym entries yet.{'\n'}
          Start tracking your workouts!
        </Text>
      </View>
    ),
    [theme, styles]
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : (
        <SectionList
          sections={groupedEntries}
          renderSectionHeader={renderSectionHeader}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          ListHeaderComponent={ListHeaderComponent}
          ListEmptyComponent={ListEmptyComponent}
          contentContainerStyle={styles.listContent}
          stickySectionHeadersEnabled={false}
        />
      )}

      {/* Add Button */}
      <TouchableOpacity onPress={() => setShowAddModal(true)} style={styles.fab}>
        <Plus size={24} color={theme.colors.background} />
      </TouchableOpacity>

      {/* Add/Edit Modal */}
      <Modal
        visible={showAddModal}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setShowAddModal(false);
          setEditingEntry(null);
        }}
      >
        <GymEntryForm editingEntry={editingEntry} onClose={handleAddEntry} />
      </Modal>

      {/* Personal Records Modal */}
      <Modal
        visible={showPRModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPRModal(false)}
      >
        <PersonalRecordsList
          records={personalRecords || []}
          onClose={() => setShowPRModal(false)}
        />
      </Modal>
    </View>
  );
});

const createStyles = (theme: any, safeArea: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
    },
    loadingContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    statsContainer: {
      flexDirection: 'row',
      padding: theme.spacing.md,
      gap: theme.spacing.sm,
    },
    statCard: {
      flex: 1,
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.md,
      padding: theme.spacing.md,
      alignItems: 'center',
      gap: theme.spacing.xs,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    statNumber: {
      fontSize: theme.typography.fontSize.xl,
      fontWeight: theme.typography.fontWeight.bold as any,
      color: theme.colors.text,
    },
    statLabel: {
      fontSize: theme.typography.fontSize.xs,
      color: theme.colors.textSecondary,
    },
    viewPRsText: {
      fontSize: theme.typography.fontSize.sm,
      color: theme.colors.primary,
      fontWeight: theme.typography.fontWeight.medium as any,
    },
    sectionHeader: {
      backgroundColor: theme.colors.background,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    sectionHeaderText: {
      fontSize: theme.typography.fontSize.sm,
      fontWeight: theme.typography.fontWeight.semibold as any,
      color: theme.colors.textSecondary,
      textTransform: 'uppercase',
    },
    listContent: {
      paddingBottom: safeArea.bottom + 80,
    },
    emptyContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: theme.spacing.xxl,
      gap: theme.spacing.md,
    },
    emptyText: {
      fontSize: theme.typography.fontSize.md,
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
    fab: {
      position: 'absolute',
      bottom: safeArea.bottom + theme.spacing.lg,
      right: theme.spacing.lg,
      backgroundColor: theme.colors.primary,
      borderRadius: theme.borderRadius.xl,
      width: 56,
      height: 56,
      alignItems: 'center',
      justifyContent: 'center',
      ...theme.shadows.md,
    },
  });
