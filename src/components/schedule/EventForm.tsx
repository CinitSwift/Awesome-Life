import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, ScrollView } from 'react-native';
import { useTheme } from '@/providers/ThemeProvider';
import { Button, Card, TextInput, DateTimePicker, CategoryPicker } from '@/components/base';
import { Doc, Id } from '@convex/_generated/dataModel';

interface EventFormProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (eventData: EventFormData) => Promise<void>;
  initialData?: Partial<Doc<'events'>>;
  mode: 'create' | 'edit';
}

export interface EventFormData {
  title: string;
  notes?: string;
  categoryId: Id<'categories'>;
  owners: 'partnerA' | 'partnerB' | 'both';
  startDateTime: number;
  duration: number;
  weeklyEventId?: Id<'weeklyEvents'>; // For linking to weekly pattern
}

/**
 * Modal form for creating and editing one-off events.
 * Provides interface for specific date/time events only.
 */
export function EventForm({
  visible,
  onClose,
  onSubmit,
  initialData,
  mode,
}: EventFormProps): React.ReactElement {
  const { theme } = useTheme();

  // Form state
  const [title, setTitle] = useState(initialData?.title || '');
  const [notes, setNotes] = useState(initialData?.notes || '');
  const [categoryId, setCategoryId] = useState<Id<'categories'> | undefined>(
    initialData?.categoryId
  );
  const [owners, setOwners] = useState<'partnerA' | 'partnerB' | 'both'>(
    initialData?.owners || 'both'
  );
  const [startDateTime, setStartDateTime] = useState(
    new Date(initialData?.startDateTime || Date.now())
  );
  const [duration, setDuration] = useState(String(initialData?.duration || 60));
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Validation
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!title.trim()) {
      newErrors.title = 'Title is required';
    }

    if (!categoryId) {
      newErrors.category = 'Category is required';
    }

    const durationNum = parseInt(duration, 10);
    if (isNaN(durationNum) || durationNum < 0) {
      newErrors.duration = 'Duration must be a valid number';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const eventData: EventFormData = {
        title: title.trim(),
        notes: notes.trim() || undefined,
        categoryId: categoryId!,
        owners,
        startDateTime: startDateTime.getTime(),
        duration: parseInt(duration, 10),
        weeklyEventId: undefined, // One-off events don't link to patterns by default
      };

      await onSubmit(eventData);
      onClose();

      // Reset form
      setTitle('');
      setNotes('');
      setCategoryId(undefined);
      setOwners('both');
      setStartDateTime(new Date());
      setDuration('60');
      setErrors({});
    } catch (error) {
      console.error('Error submitting event:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setErrors({});
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
          <Button title="Cancel" onPress={handleClose} variant="secondary" size="sm" />
          <Text
            style={[
              styles.title,
              {
                color: theme.colors.text,
                fontSize: theme.typography.fontSize.lg,
                fontWeight: theme.typography.fontWeight.semibold,
              },
            ]}
          >
            {mode === 'create' ? 'New One-Off Event' : 'Edit Event'}
          </Text>
          <Button
            title={mode === 'create' ? 'Create' : 'Save'}
            onPress={handleSubmit}
            variant="primary"
            size="sm"
            loading={isSubmitting}
            disabled={isSubmitting}
          />
        </View>

        <ScrollView
          style={styles.content}
          contentContainerStyle={[styles.form, { padding: theme.spacing.md }]}
          showsVerticalScrollIndicator={false}
        >
          <Card style={{ marginBottom: theme.spacing.md }}>
            <TextInput
              label="Event Title"
              value={title}
              onChangeText={setTitle}
              placeholder="Enter event title"
              error={errors.title}
              required
              containerStyle={{ marginBottom: theme.spacing.md }}
            />

            <TextInput
              label="Notes"
              value={notes}
              onChangeText={setNotes}
              placeholder="Add notes (optional)"
              multiline
              numberOfLines={3}
              containerStyle={{ marginBottom: theme.spacing.md }}
            />

            <CategoryPicker
              label="Category"
              value={categoryId}
              onValueChange={setCategoryId}
              required
              error={errors.category}
              containerStyle={{ marginBottom: theme.spacing.md }}
            />

            <View style={styles.ownerSection}>
              <Text
                style={[
                  styles.sectionLabel,
                  {
                    color: theme.colors.text,
                    fontSize: theme.typography.fontSize.sm,
                    fontWeight: theme.typography.fontWeight.medium,
                    marginBottom: theme.spacing.sm,
                  },
                ]}
              >
                Event Owner *
              </Text>
              <View style={styles.ownerButtons}>
                {[
                  { value: 'partnerA', label: 'Partner A', icon: '👤' },
                  { value: 'partnerB', label: 'Partner B', icon: '👤' },
                  { value: 'both', label: 'Both', icon: '👥' },
                ].map(option => (
                  <Button
                    key={option.value}
                    title={`${option.icon} ${option.label}`}
                    onPress={() => setOwners(option.value as any)}
                    variant={owners === option.value ? 'primary' : 'secondary'}
                    size="sm"
                    style={styles.ownerButton}
                  />
                ))}
              </View>
            </View>
          </Card>

          <Card style={{ marginBottom: theme.spacing.md }}>
            <DateTimePicker
              label="Start Date & Time"
              value={startDateTime}
              onChange={setStartDateTime}
              mode="datetime"
              required
              containerStyle={{ marginBottom: theme.spacing.md }}
            />

            <TextInput
              label="Duration (minutes)"
              value={duration}
              onChangeText={setDuration}
              placeholder="60"
              keyboardType="numeric"
              error={errors.duration}
              required
            />
          </Card>

          <Card>
            <Text
              style={[
                styles.infoText,
                {
                  color: theme.colors.textSecondary,
                  fontSize: theme.typography.fontSize.sm,
                  fontStyle: 'italic',
                  textAlign: 'center',
                },
              ]}
            >
              💡 For recurring events, use the &quot;Weekly Events&quot; feature in the timetable
            </Text>
          </Card>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  title: {
    flex: 1,
    textAlign: 'center',
  },
  content: {
    flex: 1,
  },
  form: {
    paddingBottom: 24,
  },
  sectionLabel: {
    // Applied through theme
  },
  ownerSection: {
    // Container for owner selection
  },
  ownerButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  ownerButton: {
    flex: 1,
    marginHorizontal: 2,
  },
  infoText: {
    // Info text styles applied through theme
  },
});
