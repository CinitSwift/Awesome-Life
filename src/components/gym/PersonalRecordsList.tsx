import { useTheme } from '@/providers/ThemeProvider';
import { Id } from '@convex/_generated/dataModel';
import { Trophy, X } from 'lucide-react-native';
import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface PersonalRecord {
  _id: Id<'gymEntries'>;
  exercise: string;
  weight: number;
  reps: number;
  date: number;
  createdAt: number;
}

interface PersonalRecordsListProps {
  records: PersonalRecord[];
  onClose: () => void;
}

/**
 * Component for displaying all personal records
 * @param {PersonalRecordsListProps} props - Component props
 * @returns {React.ReactElement} The personal records list
 */
export const PersonalRecordsList = React.memo(function PersonalRecordsList({
  records,
  onClose,
}: PersonalRecordsListProps): React.ReactElement {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.modalContent}>
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <Trophy size={24} color={theme.colors.highlight} />
            <Text style={styles.title}>Personal Records</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <X size={24} color={theme.colors.text} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {records.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>
                No personal records yet.{'\n'}
                Keep lifting to set new PRs!
              </Text>
            </View>
          ) : (
            records.map(record => (
              <View key={record._id} style={styles.recordCard}>
                <View style={styles.recordInfo}>
                  <Text style={styles.exerciseName}>{record.exercise}</Text>
                  <Text style={styles.weight}>
                    {record.weight} lbs × {record.reps} reps
                  </Text>
                  <Text style={styles.date}>{formatDate(record.date)}</Text>
                </View>
                <View style={styles.trophyContainer}>
                  <Trophy size={32} color={theme.colors.highlight} />
                </View>
              </View>
            ))
          )}
        </ScrollView>
      </View>
    </View>
  );
});

const createStyles = (theme: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.5)',
      justifyContent: 'center',
      padding: theme.spacing.lg,
    },
    modalContent: {
      backgroundColor: theme.colors.background,
      borderRadius: theme.borderRadius.lg,
      maxHeight: '80%',
      overflow: 'hidden',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: theme.spacing.lg,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    title: {
      fontSize: theme.typography.fontSize.lg,
      fontWeight: theme.typography.fontWeight.semibold as any,
      color: theme.colors.text,
    },
    closeButton: {
      padding: theme.spacing.xs,
    },
    scrollView: {
      flex: 1,
    },
    scrollContent: {
      padding: theme.spacing.lg,
      paddingTop: theme.spacing.md,
    },
    emptyContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: theme.spacing.xxl,
    },
    emptyText: {
      fontSize: theme.typography.fontSize.md,
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
    recordCard: {
      flexDirection: 'row',
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.md,
      padding: theme.spacing.md,
      marginBottom: theme.spacing.sm,
      borderWidth: 1,
      borderColor: theme.colors.border,
      alignItems: 'center',
    },
    recordInfo: {
      flex: 1,
    },
    exerciseName: {
      fontSize: theme.typography.fontSize.md,
      fontWeight: theme.typography.fontWeight.semibold as any,
      color: theme.colors.text,
      marginBottom: theme.spacing.xs,
    },
    weight: {
      fontSize: theme.typography.fontSize.lg,
      fontWeight: theme.typography.fontWeight.bold as any,
      color: theme.colors.primary,
      marginBottom: theme.spacing.xs,
    },
    date: {
      fontSize: theme.typography.fontSize.sm,
      color: theme.colors.textSecondary,
    },
    trophyContainer: {
      marginLeft: theme.spacing.md,
      opacity: 0.8,
    },
  });
