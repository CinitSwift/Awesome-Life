import { useTheme } from '@/providers/ThemeProvider';
import { Id } from '@convex/_generated/dataModel';
import { Edit3, Trash2, Trophy } from 'lucide-react-native';
import React, { useCallback } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface GymEntry {
  _id: Id<'gymEntries'>;
  exercise: string;
  weight: number;
  reps: number;
  notes?: string;
  isPR: boolean;
  createdAt: number;
}

interface GymEntryItemProps {
  entry: GymEntry;
  onEdit: () => void;
  onDelete: () => void;
}

/**
 * Component for displaying a single gym entry
 * @param {GymEntryItemProps} props - Component props
 * @returns {React.ReactElement} The gym entry item
 */
export const GymEntryItem = React.memo(function GymEntryItem({
  entry,
  onEdit,
  onDelete,
}: GymEntryItemProps): React.ReactElement {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  const handleDelete = useCallback(() => {
    Alert.alert('Delete Entry', `Are you sure you want to delete this ${entry.exercise} entry?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: onDelete,
      },
    ]);
  }, [entry.exercise, onDelete]);

  const formatTime = useCallback((timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.mainInfo}>
          <View style={styles.titleRow}>
            <Text style={styles.exercise}>{entry.exercise}</Text>
            {entry.isPR && (
              <View style={styles.prBadge}>
                <Trophy size={12} color={theme.colors.background} />
                <Text style={styles.prText}>PR</Text>
              </View>
            )}
          </View>
          <Text style={styles.stats}>
            {entry.weight} lbs × {entry.reps} reps
          </Text>
          {entry.notes && <Text style={styles.notes}>{entry.notes}</Text>}
          <Text style={styles.time}>{formatTime(entry.createdAt)}</Text>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity onPress={onEdit} style={[styles.actionButton, styles.editButton]}>
            <Edit3 size={16} color={theme.colors.background} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleDelete}
            style={[styles.actionButton, styles.deleteButton]}
          >
            <Trash2 size={16} color={theme.colors.background} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
});

const createStyles = (theme: any) =>
  StyleSheet.create({
    container: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.md,
      marginHorizontal: theme.spacing.md,
      marginBottom: theme.spacing.sm,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    content: {
      flexDirection: 'row',
      padding: theme.spacing.md,
      alignItems: 'flex-start',
    },
    mainInfo: {
      flex: 1,
      marginRight: theme.spacing.sm,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      marginBottom: theme.spacing.xs,
    },
    exercise: {
      fontSize: theme.typography.fontSize.md,
      fontWeight: theme.typography.fontWeight.semibold as any,
      color: theme.colors.text,
    },
    prBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.highlight,
      paddingHorizontal: theme.spacing.xs,
      paddingVertical: 2,
      borderRadius: theme.borderRadius.sm,
      gap: 2,
    },
    prText: {
      fontSize: theme.typography.fontSize.xs,
      fontWeight: theme.typography.fontWeight.bold as any,
      color: theme.colors.background,
    },
    stats: {
      fontSize: theme.typography.fontSize.md,
      color: theme.colors.text,
      marginBottom: theme.spacing.xs,
    },
    notes: {
      fontSize: theme.typography.fontSize.sm,
      color: theme.colors.textSecondary,
      fontStyle: 'italic',
      marginBottom: theme.spacing.xs,
    },
    time: {
      fontSize: theme.typography.fontSize.xs,
      color: theme.colors.textSecondary,
    },
    actions: {
      flexDirection: 'row',
      gap: theme.spacing.xs,
    },
    actionButton: {
      borderRadius: theme.borderRadius.sm,
      padding: theme.spacing.xs,
    },
    editButton: {
      backgroundColor: theme.colors.secondary,
    },
    deleteButton: {
      backgroundColor: theme.colors.destructive,
    },
  });
