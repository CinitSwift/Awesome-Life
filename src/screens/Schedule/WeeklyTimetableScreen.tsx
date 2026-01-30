import {
  Button,
  Header,
  HeaderActionGroup,
  HeaderIconButton,
  HeaderTextButton,
  useToast,
} from '@/components/base';
import { WeeklyEventForm, WeeklyEventFormData } from '@/components/schedule/WeeklyEventForm';
import { useSafeAreaPadding } from '@/hooks/useSafeAreaPadding';
import { useTheme } from '@/providers/ThemeProvider';
import { api } from '@convex/_generated/api';
import { Doc } from '@convex/_generated/dataModel';
import { useNavigation } from '@react-navigation/native';
import { useMutation, useQuery } from 'convex/react';
import { Calendar, CirclePlus, List } from 'lucide-react-native';
import React, { useLayoutEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { TimetableGrid } from './components/TimetableGrid';

/**
 * Weekly timetable screen for managing recurring event patterns.
 * Shows weekly patterns like "Gym: Tue, Fri at 2:00 PM".
 */
export function WeeklyTimetableScreen(): React.ReactElement {
  const { theme } = useTheme();
  const safeArea = useSafeAreaPadding();
  const navigation = useNavigation();
  const { showToast } = useToast();

  // State for form modal and view mode
  const [isWeeklyFormVisible, setIsWeeklyFormVisible] = useState(false);
  const [editingWeeklyEvent, setEditingWeeklyEvent] = useState<Doc<'weeklyEvents'> | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showPartnerEvents, setShowPartnerEvents] = useState(true);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<{ day: number; time: string } | null>(
    null
  );

  const weeklyPatterns = useQuery(api.weeklyEvents.getAllWeeklyEvents); // For list view
  const currentCouple = useQuery(api.couples.getCurrentCouple);
  const partnerInfo = useQuery(api.couples.getPartnerInfo);
  const categories = useQuery(api.categories.getCategories);

  // Mutations for weekly events
  const createWeeklyEvent = useMutation(api.weeklyEvents.createWeeklyEvent);
  const updateWeeklyEvent = useMutation(api.weeklyEvents.updateWeeklyEvent);
  const deleteWeeklyEvent = useMutation(api.weeklyEvents.deleteWeeklyEvent);
  const pauseWeeklyEvent = useMutation(api.weeklyEvents.pauseWeeklyEvent);
  const resumeWeeklyEvent = useMutation(api.weeklyEvents.resumeWeeklyEvent);

  // Check if user can edit this event (only their own events or shared events)
  const canEditEvent = (eventOwners: string): boolean => {
    if (!partnerInfo) return false;
    const currentUserRole = partnerInfo.currentUser.role;
    return eventOwners === currentUserRole || eventOwners === 'both';
  };

  // Set up header
  useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: false,
    });
  }, [navigation]);

  // Days of the week mapping
  const daysOfWeekMap = {
    1: 'Monday',
    2: 'Tuesday',
    3: 'Wednesday',
    4: 'Thursday',
    5: 'Friday',
    6: 'Saturday',
    7: 'Sunday',
  };

  // Get day names for display
  const getDayNames = (daysOfWeek: number[]): string => {
    const dayNames = daysOfWeek.map(day => {
      const fullName = daysOfWeekMap[day as keyof typeof daysOfWeekMap];
      return fullName ? fullName.slice(0, 3) : 'Unknown';
    });
    return dayNames.join(', ');
  };

  // Handle empty cell press in grid view
  const handleEmptyCellPress = (day: number, time: string) => {
    setSelectedTimeSlot({ day, time });
    setEditingWeeklyEvent(null);
    setIsWeeklyFormVisible(true);
  };

  // Handle event press in grid view
  const handleEventPress = (event: Doc<'weeklyEvents'>) => {
    if (canEditEvent(event.owners)) {
      handleEditWeeklyEvent(event);
    } else {
      showToast('You can only edit your own events or shared events', 'info');
    }
  };

  // Handle weekly form submission
  const handleWeeklyFormSubmit = async (eventData: WeeklyEventFormData) => {
    try {
      if (editingWeeklyEvent) {
        await updateWeeklyEvent({
          weeklyEventId: editingWeeklyEvent._id,
          ...eventData,
        });
        showToast('Weekly pattern updated successfully', 'success');
      } else {
        await createWeeklyEvent(eventData);
        showToast('Weekly pattern created successfully', 'success');
      }
    } catch (error) {
      console.error('Error saving weekly event:', error);
      showToast('Failed to save weekly pattern', 'error');
      throw error;
    }
  };

  // Handle weekly event deletion
  const handleDeleteWeeklyEvent = (weeklyEvent: Doc<'weeklyEvents'>) => {
    if (!canEditEvent(weeklyEvent.owners)) {
      showToast('You can only delete your own events or shared events', 'error');
      return;
    }

    Alert.alert(
      'Delete Weekly Pattern',
      `Are you sure you want to delete "${weeklyEvent.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteWeeklyEvent({ weeklyEventId: weeklyEvent._id });
              showToast('Weekly pattern deleted', 'success');
            } catch (error) {
              console.error('Error deleting weekly event:', error);
              showToast('Failed to delete weekly pattern', 'error');
            }
          },
        },
      ]
    );
  };

  // Handle weekly event editing
  const handleEditWeeklyEvent = (weeklyEvent: Doc<'weeklyEvents'>) => {
    if (!canEditEvent(weeklyEvent.owners)) {
      showToast('You can only edit your own events or shared events', 'error');
      return;
    }
    setEditingWeeklyEvent(weeklyEvent);
    setIsWeeklyFormVisible(true);
  };

  // Handle pause/resume
  const handleToggleWeeklyEvent = async (weeklyEvent: Doc<'weeklyEvents'>) => {
    if (!canEditEvent(weeklyEvent.owners)) {
      showToast('You can only pause/resume your own events or shared events', 'error');
      return;
    }

    try {
      if (weeklyEvent.status === 'active') {
        await pauseWeeklyEvent({ weeklyEventId: weeklyEvent._id });
        showToast('Weekly pattern paused', 'success');
      } else {
        await resumeWeeklyEvent({ weeklyEventId: weeklyEvent._id });
        showToast('Weekly pattern resumed', 'success');
      }
    } catch (error) {
      console.error('Error toggling weekly event:', error);
      showToast('Failed to update weekly pattern', 'error');
    }
  };

  // Render header actions
  const renderHeaderActions = () => (
    <HeaderActionGroup>
      <HeaderIconButton
        icon={viewMode === 'grid' ? List : Calendar}
        onPress={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
        accessibilityLabel={`Switch to ${viewMode === 'grid' ? 'list' : 'grid'} view`}
      />
      <HeaderTextButton
        text="New"
        leftIcon={CirclePlus}
        onPress={() => {
          setEditingWeeklyEvent(null);
          setSelectedTimeSlot(null);
          setIsWeeklyFormVisible(true);
        }}
      />
    </HeaderActionGroup>
  );

  // Get owner display information
  const getOwnerInfo = (owners: string) => {
    if (!partnerInfo) {
      return { name: 'Me', icon: '👤', color: theme.colors.primary, canEdit: true };
    }

    const currentUserRole = partnerInfo.currentUser.role;
    const canEditEvent = owners === currentUserRole || owners === 'both';

    if (owners === 'both') {
      return {
        name: 'Shared',
        icon: '👥',
        color: theme.colors.accent,
        canEdit: true,
      };
    } else if (owners === currentUserRole) {
      return {
        name: partnerInfo.currentUser.displayName,
        icon: '👤',
        color: theme.colors.primary,
        canEdit: true,
      };
    } else {
      // Partner's event
      const partnerName = partnerInfo.partner?.displayName || 'Partner';
      return {
        name: partnerName,
        icon: '👤',
        color: theme.colors.textSecondary,
        canEdit: canEditEvent,
      };
    }
  };

  // Get category styling
  const getCategoryInfo = (categoryId: string) => {
    const category = categories?.find(c => c._id === categoryId);
    if (category) {
      return { color: category.color, name: category.name };
    }
    return { color: theme.colors.primary, name: 'Event' };
  };

  // Render weekly event pattern item
  const renderWeeklyEventItem = (weeklyEvent: Doc<'weeklyEvents'>) => {
    const isPaused = weeklyEvent.status === 'paused';
    const ownerInfo = getOwnerInfo(weeklyEvent.owners);
    const categoryInfo = getCategoryInfo(weeklyEvent.categoryId);
    const canEdit = ownerInfo.canEdit;

    return (
      <TouchableOpacity
        key={weeklyEvent._id}
        style={[
          styles.weeklyEventCard,
          {
            backgroundColor: theme.colors.surface,
            borderRadius: theme.borderRadius.lg,
            padding: theme.spacing.md,
            marginBottom: theme.spacing.md,
            borderWidth: 2,
            borderColor: canEdit
              ? isPaused
                ? theme.colors.textSecondary
                : theme.colors.primary
              : theme.colors.border,
            opacity: isPaused ? 0.7 : 1,
          },
        ]}
        onLongPress={canEdit ? () => handleDeleteWeeklyEvent(weeklyEvent) : undefined}
        delayLongPress={800}
        activeOpacity={0.7}
      >
        {/* Header with title and status */}
        <View style={styles.eventHeader}>
          <View style={styles.eventTitleSection}>
            <View style={[styles.categoryDot, { backgroundColor: categoryInfo.color }]} />
            <View style={styles.titleContainer}>
              <Text
                style={[
                  styles.eventTitle,
                  {
                    color: theme.colors.text,
                    fontSize: theme.typography.fontSize.lg,
                    fontWeight: theme.typography.fontWeight.semibold,
                  },
                ]}
                numberOfLines={1}
              >
                {weeklyEvent.title}
              </Text>
              {weeklyEvent.notes && (
                <Text
                  style={[
                    styles.eventNotes,
                    {
                      color: theme.colors.textSecondary,
                      fontSize: theme.typography.fontSize.sm,
                      marginTop: 2,
                    },
                  ]}
                  numberOfLines={2}
                >
                  {weeklyEvent.notes}
                </Text>
              )}
            </View>
          </View>

          <View style={styles.statusSection}>
            {isPaused && (
              <View
                style={[styles.statusBadge, { backgroundColor: theme.colors.textSecondary + '20' }]}
              >
                <Text style={[styles.statusText, { color: theme.colors.textSecondary }]}>
                  ⏸️ Paused
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Schedule information */}
        <View style={styles.scheduleInfo}>
          <View style={styles.scheduleRow}>
            <Text style={[styles.scheduleLabel, { color: theme.colors.textSecondary }]}>
              Schedule:
            </Text>
            <Text
              style={[
                styles.scheduleValue,
                {
                  color: theme.colors.primary,
                  fontSize: theme.typography.fontSize.md,
                  fontWeight: theme.typography.fontWeight.medium,
                },
              ]}
            >
              {getDayNames(weeklyEvent.daysOfWeek)} at {weeklyEvent.startTime}
              {weeklyEvent.duration > 0 && ` (${weeklyEvent.duration}m)`}
            </Text>
          </View>
        </View>

        {/* Owner and actions footer */}
        <View style={styles.eventFooter}>
          <View style={styles.ownerSection}>
            <View style={[styles.ownerBadge, { backgroundColor: ownerInfo.color + '15' }]}>
              <Text style={styles.ownerIcon}>{ownerInfo.icon}</Text>
              <Text
                style={[
                  styles.ownerText,
                  {
                    color: ownerInfo.color,
                    fontSize: theme.typography.fontSize.sm,
                    fontWeight: theme.typography.fontWeight.medium,
                  },
                ]}
              >
                {ownerInfo.name}
              </Text>
            </View>
            {!canEdit && (
              <View
                style={[styles.readOnlyBadge, { backgroundColor: theme.colors.destructive + '15' }]}
              >
                <Text style={[styles.readOnlyText, { color: theme.colors.destructive }]}>
                  🔒 Read-only
                </Text>
              </View>
            )}
          </View>

          <View style={styles.actionSection}>
            {canEdit ? (
              <View style={styles.actionButtons}>
                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    styles.editButton,
                    { backgroundColor: theme.colors.primary + '15' },
                  ]}
                  onPress={() => handleEditWeeklyEvent(weeklyEvent)}
                >
                  <Text style={[styles.actionButtonText, { color: theme.colors.primary }]}>
                    ✏️ Edit
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    styles.toggleButton,
                    {
                      backgroundColor: isPaused
                        ? theme.colors.accent + '15'
                        : theme.colors.textSecondary + '15',
                    },
                  ]}
                  onPress={() => handleToggleWeeklyEvent(weeklyEvent)}
                >
                  <Text
                    style={[
                      styles.actionButtonText,
                      { color: isPaused ? theme.colors.accent : theme.colors.textSecondary },
                    ]}
                  >
                    {isPaused ? '▶️ Resume' : '⏸️ Pause'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <Text style={[styles.tapHint, { color: theme.colors.textSecondary }]}>View only</Text>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (weeklyPatterns === undefined) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: theme.colors.background }]}>
        <Text
          style={[
            styles.loadingText,
            {
              color: theme.colors.textSecondary,
              fontSize: theme.typography.fontSize.md,
            },
          ]}
        >
          Loading weekly patterns...
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Header
        onBackPress={() => navigation.goBack()}
        rightAction={renderHeaderActions()}
        seedCount={currentCouple?.seeds || 0}
        bloomCount={currentCouple?.blooms || 0}
      />

      {viewMode === 'grid' ? (
        <>
          {/* Grid view with partner toggle */}
          <View style={[styles.viewControls, { backgroundColor: theme.colors.surface }]}>
            <Button
              title={showPartnerEvents ? 'Hide Partner Events' : 'Show Partner Events'}
              onPress={() => setShowPartnerEvents(!showPartnerEvents)}
              variant="secondary"
              size="sm"
              accessibilityLabel={
                showPartnerEvents ? "Hide partner's events" : "Show partner's events"
              }
              accessibilityHint="Toggle visibility of your partner's personal events"
            />
          </View>

          <TimetableGrid
            events={weeklyPatterns || []}
            showPartnerEvents={showPartnerEvents}
            onEmptyCellPress={handleEmptyCellPress}
            onEventPress={handleEventPress}
            userRole={partnerInfo?.currentUser.role}
          />
        </>
      ) : (
        /* List view (existing implementation) */
        <>
          <ScrollView
            style={styles.scrollContainer}
            contentContainerStyle={[
              styles.listContainer,
              {
                padding: theme.spacing.md,
                paddingBottom: safeArea.bottom + theme.spacing.md,
              },
            ]}
            showsVerticalScrollIndicator={false}
          >
            {!weeklyPatterns || weeklyPatterns.length === 0 ? (
              <View style={[styles.emptyContainer, { marginTop: theme.spacing.lg }]}>
                <Text style={styles.emptyIcon}>🔄</Text>
                <Text
                  style={[
                    styles.emptyTitle,
                    {
                      color: theme.colors.text,
                      fontSize: theme.typography.fontSize.lg,
                      fontWeight: theme.typography.fontWeight.semibold,
                      marginBottom: theme.spacing.xs,
                      textAlign: 'center',
                    },
                  ]}
                >
                  No Weekly Patterns
                </Text>
                <Text
                  style={[
                    styles.emptySubtitle,
                    {
                      color: theme.colors.textSecondary,
                      fontSize: theme.typography.fontSize.md,
                      textAlign: 'center',
                      lineHeight: 22,
                    },
                  ]}
                >
                  Create recurring patterns like &quot;Gym every Tuesday and Friday&quot;
                </Text>
              </View>
            ) : (
              weeklyPatterns.map(renderWeeklyEventItem)
            )}
          </ScrollView>

          <View style={[styles.helpText, { padding: theme.spacing.md }]}>
            <Text
              style={[
                styles.helpTextContent,
                {
                  color: theme.colors.textSecondary,
                  fontSize: theme.typography.fontSize.xs,
                  textAlign: 'center',
                },
              ]}
            >
              Long press editable patterns to delete • Edit button for quick edits
            </Text>
          </View>
        </>
      )}

      <WeeklyEventForm
        visible={isWeeklyFormVisible}
        onClose={() => {
          setIsWeeklyFormVisible(false);
          setEditingWeeklyEvent(null);
          setSelectedTimeSlot(null);
        }}
        onSubmit={handleWeeklyFormSubmit}
        initialData={
          editingWeeklyEvent ||
          (selectedTimeSlot
            ? {
                startTime: selectedTimeSlot.time,
                daysOfWeek: [selectedTimeSlot.day],
              }
            : undefined)
        }
        mode={editingWeeklyEvent ? 'edit' : 'create'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    textAlign: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    padding: 24,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    marginBottom: 8,
  },
  emptySubtitle: {
    maxWidth: 280,
  },
  scrollContainer: {
    flex: 1,
  },
  listContainer: {
    // paddingBottom handled dynamically with safe area
  },
  // New redesigned event card styles
  weeklyEventCard: {
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  eventHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  eventTitleSection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
    marginRight: 12,
  },
  categoryDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 12,
  },
  titleContainer: {
    flex: 1,
  },
  eventTitle: {
    // Applied through theme
  },
  eventNotes: {
    // Applied through theme
  },
  statusSection: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  scheduleInfo: {
    marginBottom: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(0,0,0,0.02)',
    borderRadius: 8,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  scheduleLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginRight: 8,
  },
  scheduleValue: {
    flex: 1,
  },
  eventFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ownerSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ownerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  ownerIcon: {
    fontSize: 14,
  },
  ownerText: {
    // Applied through theme
  },
  readOnlyBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  readOnlyText: {
    fontSize: 11,
    fontWeight: '600',
  },
  actionSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 70,
    alignItems: 'center',
  },
  editButton: {
    // Applied through theme
  },
  toggleButton: {
    // Applied through theme
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  tapHint: {
    fontSize: 11,
    fontStyle: 'italic',
    textAlign: 'right',
  },
  helpText: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  helpTextContent: {
    lineHeight: 16,
  },
  viewControls: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
    alignItems: 'center',
  },
});
