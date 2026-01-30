import { Button, Card, CategoryPicker, TextInput } from '@/components/base';
import { useTheme } from '@/providers/ThemeProvider';
import { api } from '@convex/_generated/api';
import { Doc, Id } from '@convex/_generated/dataModel';
import { useQuery } from 'convex/react';
import React, { useCallback, useEffect, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';

interface WeeklyEventFormProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (eventData: WeeklyEventFormData) => Promise<void>;
  initialData?: Partial<Doc<'weeklyEvents'>>;
  mode: 'create' | 'edit';
}

export interface WeeklyEventFormData {
  title: string;
  notes?: string;
  categoryId: Id<'categories'>;
  owners: 'partnerA' | 'partnerB' | 'both';
  startTime: string; // "14:00" format
  duration: number;
  daysOfWeek: number[]; // [1, 5] for Mon, Fri
}

/**
 * Modal form for creating and editing weekly recurring events.
 * Provides interface for selecting days, time, and other pattern details.
 */
export function WeeklyEventForm({
  visible,
  onClose,
  onSubmit,
  initialData,
  mode,
}: WeeklyEventFormProps): React.ReactElement {
  const { theme } = useTheme();
  const partnerInfo = useQuery(api.couples.getPartnerInfo);

  // Check if user can edit this event (only their own events or shared events)
  const canEditEvent = useCallback(
    (eventOwners: string): boolean => {
      if (!partnerInfo) return false;
      const currentUserRole = partnerInfo.currentUser.role;
      return eventOwners === currentUserRole || eventOwners === 'both';
    },
    [partnerInfo]
  );

  // Get allowed owner options for the current user
  const getAllowedOwnerOptions = () => {
    if (!partnerInfo) return [{ value: 'partnerA', label: 'Me', icon: '👤' }];

    const currentUserRole = partnerInfo.currentUser.role;
    return [
      {
        value: currentUserRole,
        label: partnerInfo.currentUser.displayName,
        icon: '👤',
      },
      { value: 'both', label: 'Both', icon: '👥' },
    ];
  };

  // Form state
  const [title, setTitle] = useState(initialData?.title || '');
  const [notes, setNotes] = useState(initialData?.notes || '');
  const [categoryId, setCategoryId] = useState<Id<'categories'> | undefined>(
    initialData?.categoryId
  );
  const [owners, setOwners] = useState<'partnerA' | 'partnerB' | 'both'>(
    initialData?.owners || 'both'
  );
  const [startTime, setStartTime] = useState(initialData?.startTime || '09:00');
  const [duration, setDuration] = useState(String(initialData?.duration || 60));
  const [selectedDays, setSelectedDays] = useState<Set<number>>(
    new Set(initialData?.daysOfWeek || [])
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Validation
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Update form state when initialData changes (for editing)
  useEffect(() => {
    if (initialData) {
      // Check if user has permission to edit this event
      if (mode === 'edit' && !canEditEvent(initialData.owners || '')) {
        setErrors({ permission: 'You can only edit your own events or shared events' });
        return;
      }

      setTitle(initialData.title || '');
      setNotes(initialData.notes || '');
      setCategoryId(initialData.categoryId);
      setOwners(initialData.owners || 'both');
      setStartTime(initialData.startTime || '09:00');
      setDuration(String(initialData.duration || 60));
      setSelectedDays(new Set(initialData.daysOfWeek || []));
      setErrors({});
    } else {
      // Reset form for create mode - default to current user
      const defaultOwner = partnerInfo?.currentUser.role || 'partnerA';
      setTitle('');
      setNotes('');
      setCategoryId(undefined);
      setOwners(defaultOwner);
      setStartTime('09:00');
      setDuration('60');
      setSelectedDays(new Set());
      setErrors({});
    }
  }, [initialData, mode, partnerInfo, canEditEvent]);

  // Days of week data
  const daysOfWeek = [
    { value: 1, label: 'Monday', short: 'M' },
    { value: 2, label: 'Tuesday', short: 'T' },
    { value: 3, label: 'Wednesday', short: 'W' },
    { value: 4, label: 'Thursday', short: 'T' },
    { value: 5, label: 'Friday', short: 'F' },
    { value: 6, label: 'Saturday', short: 'S' },
    { value: 7, label: 'Sunday', short: 'S' },
  ];

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Check permissions for editing
    if (mode === 'edit' && initialData && !canEditEvent(initialData.owners || '')) {
      newErrors.permission = 'You can only edit your own events or shared events';
      setErrors(newErrors);
      return false;
    }

    if (!title.trim()) {
      newErrors.title = 'Title is required';
    }

    // Validate time format
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(startTime)) {
      newErrors.startTime = 'Invalid time format (use HH:MM)';
    }

    const durationNum = parseInt(duration, 10);
    if (isNaN(durationNum) || durationNum < 0) {
      newErrors.duration = 'Duration must be a valid number';
    }

    if (!categoryId) {
      newErrors.category = 'Category is required';
    }

    if (selectedDays.size === 0) {
      newErrors.daysOfWeek = 'Select at least one day';
    }

    // Validate owner selection is allowed
    const allowedOptions = getAllowedOwnerOptions();
    const isOwnerAllowed = allowedOptions.some(option => option.value === owners);
    if (!isOwnerAllowed) {
      newErrors.owners = 'You can only assign events to yourself or both partners';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const eventData: WeeklyEventFormData = {
        title: title.trim(),
        notes: notes.trim() || undefined,
        categoryId: categoryId!,
        owners,
        startTime,
        duration: parseInt(duration, 10),
        daysOfWeek: Array.from(selectedDays).sort(),
      };

      await onSubmit(eventData);
      onClose();
    } catch (error) {
      console.error('Error submitting weekly event:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setErrors({});
    onClose();
  };

  const toggleDay = (dayValue: number) => {
    const newSelectedDays = new Set(selectedDays);
    if (newSelectedDays.has(dayValue)) {
      newSelectedDays.delete(dayValue);
    } else {
      newSelectedDays.add(dayValue);
    }
    setSelectedDays(newSelectedDays);
  };

  // Generate preview text
  const getPreviewText = () => {
    if (selectedDays.size === 0) return '🗓️ Select days to see preview';

    const dayNames = daysOfWeek.filter(day => selectedDays.has(day.value)).map(day => day.short);

    const timeText = startTime || '00:00';
    const durationText = duration && parseInt(duration, 10) > 0 ? ` (${duration}m)` : '';

    return `Every ${dayNames.join(', ')} at ${timeText}${durationText}`;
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
            {mode === 'create' ? 'New Weekly Event' : 'Edit Weekly Event'}
          </Text>
          <Button
            title={mode === 'create' ? 'Create' : 'Save'}
            onPress={handleSubmit}
            variant="primary"
            size="sm"
            loading={isSubmitting}
            disabled={isSubmitting || !!errors.permission}
          />
        </View>

        <ScrollView
          style={styles.content}
          contentContainerStyle={[styles.form, { padding: theme.spacing.lg }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Permission Error */}
          {errors.permission && (
            <Card
              style={{ backgroundColor: theme.colors.destructive, marginBottom: theme.spacing.md }}
            >
              <Text
                style={[
                  styles.errorText,
                  {
                    color: theme.colors.background,
                    fontSize: theme.typography.fontSize.md,
                    fontWeight: theme.typography.fontWeight.medium,
                    textAlign: 'center',
                  },
                ]}
              >
                🚫 {errors.permission}
              </Text>
            </Card>
          )}

          {/* Basic Information */}
          <Card>
            <Text
              style={[
                styles.sectionLabel,
                {
                  color: theme.colors.text,
                  fontSize: theme.typography.fontSize.md,
                  fontWeight: theme.typography.fontWeight.semibold,
                  marginBottom: theme.spacing.md,
                },
              ]}
            >
              📝 Event Details
            </Text>

            <TextInput
              label="Event Title"
              value={title}
              onChangeText={setTitle}
              placeholder="Enter event title"
              error={errors.title}
              required
              editable={!errors.permission}
              containerStyle={{ marginBottom: theme.spacing.md }}
            />

            <TextInput
              label="Notes"
              value={notes}
              onChangeText={setNotes}
              placeholder="Add notes (optional)"
              multiline
              numberOfLines={3}
              editable={!errors.permission}
              containerStyle={{ marginBottom: theme.spacing.md }}
            />

            <CategoryPicker
              label="Category"
              value={categoryId}
              onValueChange={errors.permission ? () => {} : setCategoryId}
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
                {getAllowedOwnerOptions().map(option => (
                  <Button
                    key={option.value}
                    title={`${option.icon} ${option.label}`}
                    onPress={() => setOwners(option.value as any)}
                    variant={owners === option.value ? 'primary' : 'secondary'}
                    size="sm"
                    style={styles.ownerButton}
                    disabled={!!errors.permission}
                  />
                ))}
              </View>

              {errors.owners && (
                <Text
                  style={[
                    styles.errorText,
                    {
                      color: theme.colors.destructive,
                      fontSize: theme.typography.fontSize.sm,
                      marginTop: theme.spacing.xs,
                    },
                  ]}
                >
                  {errors.owners}
                </Text>
              )}
            </View>
          </Card>

          {/* Schedule Configuration */}
          <Card>
            <Text
              style={[
                styles.sectionLabel,
                {
                  color: theme.colors.text,
                  fontSize: theme.typography.fontSize.md,
                  fontWeight: theme.typography.fontWeight.semibold,
                  marginBottom: theme.spacing.md,
                },
              ]}
            >
              📅 Weekly Schedule
            </Text>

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
              Days of Week *
            </Text>

            <View style={styles.daysContainer}>
              {daysOfWeek.map(day => (
                <Button
                  key={day.value}
                  title={day.short}
                  onPress={() => toggleDay(day.value)}
                  variant={selectedDays.has(day.value) ? 'primary' : 'secondary'}
                  size="sm"
                  style={styles.dayButton}
                  disabled={!!errors.permission}
                />
              ))}
            </View>

            {errors.daysOfWeek && (
              <Text
                style={[
                  styles.errorText,
                  {
                    color: theme.colors.destructive,
                    fontSize: theme.typography.fontSize.sm,
                    marginTop: theme.spacing.xs,
                  },
                ]}
              >
                {errors.daysOfWeek}
              </Text>
            )}
          </Card>

          {/* Timing Configuration */}
          <Card>
            <Text
              style={[
                styles.sectionLabel,
                {
                  color: theme.colors.text,
                  fontSize: theme.typography.fontSize.md,
                  fontWeight: theme.typography.fontWeight.semibold,
                  marginBottom: theme.spacing.md,
                },
              ]}
            >
              ⏰ Timing
            </Text>

            <TextInput
              label="Start Time (24h format)"
              value={startTime}
              onChangeText={setStartTime}
              placeholder="14:00"
              error={errors.startTime}
              required
              editable={!errors.permission}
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
              editable={!errors.permission}
            />
          </Card>

          {/* Preview */}
          <Card style={{ backgroundColor: theme.colors.surfaceVariant }}>
            <Text
              style={[
                styles.sectionLabel,
                {
                  color: theme.colors.text,
                  fontSize: theme.typography.fontSize.md,
                  fontWeight: theme.typography.fontWeight.semibold,
                  marginBottom: theme.spacing.sm,
                },
              ]}
            >
              ✨ Preview
            </Text>
            <View
              style={[
                styles.previewContainer,
                { backgroundColor: theme.colors.background, borderColor: theme.colors.border },
              ]}
            >
              <Text
                style={[
                  styles.previewText,
                  {
                    color: theme.colors.primary,
                    fontSize: theme.typography.fontSize.lg,
                    fontWeight: theme.typography.fontWeight.medium,
                    textAlign: 'center',
                  },
                ]}
              >
                {getPreviewText()}
              </Text>
            </View>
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
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  title: {
    flex: 1,
    textAlign: 'center',
  },
  content: {
    flex: 1,
  },
  form: {
    paddingBottom: 32,
    gap: 20,
  },
  sectionLabel: {
    // Applied through theme
  },
  ownerSection: {
    // Container for owner selection
  },
  ownerButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  ownerButton: {
    flex: 1,
  },
  daysContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: 8,
    marginTop: 8,
    flexWrap: 'wrap',
  },
  dayButton: {
    width: 46,
    height: 46,
  },
  errorText: {
    // Error text styles applied through theme
  },
  previewContainer: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    minHeight: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewText: {
    // Preview text styles applied through theme
  },
});
