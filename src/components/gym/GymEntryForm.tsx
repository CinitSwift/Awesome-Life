import { useTheme } from '@/providers/ThemeProvider';
import { api } from '@convex/_generated/api';
import { Id } from '@convex/_generated/dataModel';
import { useMutation, useQuery } from 'convex/react';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from 'react-native';
import { X } from 'lucide-react-native';

interface GymEntry {
  _id: Id<'gymEntries'>;
  exercise: string;
  weight: number;
  reps: number;
  notes?: string;
}

interface GymEntryFormProps {
  editingEntry?: GymEntry | null;
  onClose: (success: boolean, seedsEarned?: number, isPR?: boolean) => void;
}

/**
 * Form component for creating or editing gym entries
 * @param {GymEntryFormProps} props - Component props
 * @returns {React.ReactElement} The gym entry form
 */
export const GymEntryForm = React.memo(function GymEntryForm({
  editingEntry,
  onClose,
}: GymEntryFormProps): React.ReactElement {
  const { theme } = useTheme();
  const [exercise, setExercise] = useState(editingEntry?.exercise || '');
  const [weight, setWeight] = useState(editingEntry?.weight?.toString() || '');
  const [reps, setReps] = useState(editingEntry?.reps?.toString() || '');
  const [notes, setNotes] = useState(editingEntry?.notes || '');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Queries and mutations
  const recentExercises = useQuery(api.gym.getRecentExercises, { limit: 10 });
  const createEntry = useMutation(api.gym.createGymEntry);
  const updateEntry = useMutation(api.gym.updateGymEntry);

  // Create styles
  const styles = createStyles(theme);

  // Filter suggestions based on input
  const filteredSuggestions =
    recentExercises?.filter(ex => ex.toLowerCase().includes(exercise.toLowerCase())) || [];

  useEffect(() => {
    setShowSuggestions(exercise.length > 0 && filteredSuggestions.length > 0);
  }, [exercise, filteredSuggestions.length]);

  const handleSubmit = useCallback(async () => {
    // Validation
    if (!exercise.trim()) {
      Alert.alert('Error', 'Please enter an exercise name');
      return;
    }

    const weightNum = parseFloat(weight);
    const repsNum = parseInt(reps, 10);

    if (isNaN(weightNum) || weightNum <= 0) {
      Alert.alert('Error', 'Please enter a valid weight');
      return;
    }

    if (isNaN(repsNum) || repsNum <= 0) {
      Alert.alert('Error', 'Please enter a valid number of reps');
      return;
    }

    setIsSubmitting(true);

    try {
      if (editingEntry) {
        // Update existing entry
        const result = await updateEntry({
          entryId: editingEntry._id,
          exercise: exercise.trim(),
          weight: weightNum,
          reps: repsNum,
          notes: notes.trim() || undefined,
        });
        onClose(true, 0, result.isPR);
      } else {
        // Create new entry
        const result = await createEntry({
          exercise: exercise.trim(),
          weight: weightNum,
          reps: repsNum,
          notes: notes.trim() || undefined,
        });
        onClose(true, result.seedsEarned, result.isPR);
      }
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to save entry');
      setIsSubmitting(false);
    }
  }, [exercise, weight, reps, notes, editingEntry, createEntry, updateEntry, onClose]);

  const selectSuggestion = useCallback((suggestion: string) => {
    setExercise(suggestion);
    setShowSuggestions(false);
  }, []);

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoid}
      >
        <View style={styles.modalContent}>
          <View style={styles.header}>
            <Text style={styles.title}>{editingEntry ? 'Edit Exercise' : 'Log Exercise'}</Text>
            <TouchableOpacity onPress={() => onClose(false)} style={styles.closeButton}>
              <X size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.form} showsVerticalScrollIndicator={false}>
            {/* Exercise Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Exercise</Text>
              <TextInput
                value={exercise}
                onChangeText={setExercise}
                placeholder="e.g., Bench Press"
                placeholderTextColor={theme.colors.textSecondary}
                style={styles.textInput}
                autoCapitalize="words"
              />

              {/* Suggestions */}
              {showSuggestions && (
                <View style={styles.suggestionsContainer}>
                  {filteredSuggestions.map((suggestion, index) => (
                    <TouchableOpacity
                      key={index}
                      onPress={() => selectSuggestion(suggestion)}
                      style={styles.suggestionItem}
                    >
                      <Text style={styles.suggestionText}>{suggestion}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            {/* Weight and Reps */}
            <View style={styles.row}>
              <View style={[styles.inputGroup, styles.halfWidth]}>
                <Text style={styles.label}>Weight</Text>
                <TextInput
                  value={weight}
                  onChangeText={setWeight}
                  placeholder="0"
                  placeholderTextColor={theme.colors.textSecondary}
                  style={styles.textInput}
                  keyboardType="decimal-pad"
                />
              </View>

              <View style={[styles.inputGroup, styles.halfWidth]}>
                <Text style={styles.label}>Reps</Text>
                <TextInput
                  value={reps}
                  onChangeText={setReps}
                  placeholder="0"
                  placeholderTextColor={theme.colors.textSecondary}
                  style={styles.textInput}
                  keyboardType="number-pad"
                />
              </View>
            </View>

            {/* Notes */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Notes (optional)</Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="Add any notes..."
                placeholderTextColor={theme.colors.textSecondary}
                multiline
                numberOfLines={3}
                style={[styles.textInput, styles.textArea]}
              />
            </View>
          </ScrollView>

          {/* Actions */}
          <View style={styles.actions}>
            <TouchableOpacity
              onPress={() => onClose(false)}
              style={[styles.button, styles.buttonCancel]}
              disabled={isSubmitting}
            >
              <Text style={styles.buttonText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSubmit}
              style={[styles.button, styles.buttonPrimary]}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color={theme.colors.background} />
              ) : (
                <Text style={[styles.buttonText, styles.buttonTextPrimary]}>
                  {editingEntry ? 'Update' : 'Log Exercise'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
});

const createStyles = (theme: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.5)',
      justifyContent: 'flex-end',
    },
    keyboardAvoid: {
      flex: 1,
      justifyContent: 'flex-end',
    },
    modalContent: {
      backgroundColor: theme.colors.background,
      borderTopLeftRadius: theme.borderRadius.xl,
      borderTopRightRadius: theme.borderRadius.xl,
      paddingTop: theme.spacing.lg,
      maxHeight: '80%',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.lg,
      marginBottom: theme.spacing.md,
    },
    title: {
      fontSize: theme.typography.fontSize.lg,
      fontWeight: theme.typography.fontWeight.semibold as any,
      color: theme.colors.text,
    },
    closeButton: {
      padding: theme.spacing.xs,
    },
    form: {
      paddingHorizontal: theme.spacing.lg,
    },
    inputGroup: {
      marginBottom: theme.spacing.md,
    },
    row: {
      flexDirection: 'row',
      gap: theme.spacing.md,
    },
    halfWidth: {
      flex: 1,
    },
    label: {
      fontSize: theme.typography.fontSize.sm,
      fontWeight: theme.typography.fontWeight.medium as any,
      color: theme.colors.text,
      marginBottom: theme.spacing.xs,
    },
    textInput: {
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadius.md,
      padding: theme.spacing.md,
      fontSize: theme.typography.fontSize.md,
      color: theme.colors.text,
      backgroundColor: theme.colors.surface,
    },
    textArea: {
      textAlignVertical: 'top',
      minHeight: 80,
    },
    suggestionsContainer: {
      position: 'absolute',
      top: '100%',
      left: 0,
      right: 0,
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      marginTop: theme.spacing.xs,
      zIndex: 1000,
      ...theme.shadows.sm,
    },
    suggestionItem: {
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    suggestionText: {
      fontSize: theme.typography.fontSize.md,
      color: theme.colors.text,
    },
    actions: {
      flexDirection: 'row',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.lg,
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
    },
    button: {
      flex: 1,
      paddingVertical: theme.spacing.md,
      borderRadius: theme.borderRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 48,
    },
    buttonCancel: {
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    buttonPrimary: {
      backgroundColor: theme.colors.primary,
    },
    buttonText: {
      fontSize: theme.typography.fontSize.md,
      color: theme.colors.text,
    },
    buttonTextPrimary: {
      fontWeight: theme.typography.fontWeight.medium as any,
      color: theme.colors.background,
    },
  });
