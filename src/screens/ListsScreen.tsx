import { useTheme } from '@/providers/ThemeProvider';
import { useSafeAreaPadding } from '@/hooks/useSafeAreaPadding';
import { useMutation, useQuery } from 'convex/react';
import {
  Edit3,
  Plus,
  RotateCcw,
  Star,
  Trash2,
  Film,
  Utensils,
  Check,
  Clock,
  ChevronDown,
} from 'lucide-react-native';
import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from 'react-native';
import { LegendList } from '@legendapp/list';
import { api } from '@convex/_generated/api';
import { Id } from '@convex/_generated/dataModel';

type ListType = 'movie' | 'restaurant';
type ListStatus = 'active' | 'completed';

interface ListItem {
  _id: Id<'listItems'>;
  _creationTime: number;
  coupleId: Id<'couples'>;
  type: ListType;
  title: string;
  notes?: string;
  status: ListStatus;
  rating?: number;
  completedAt?: number;
  createdAt: number;
}

/**
 * Formats a timestamp into a relative date string
 * @param {number} timestamp - The timestamp to format
 * @returns {string} Formatted relative date string
 */
const formatRelativeDate = (timestamp: number): string => {
  const now = Date.now();
  const diff = now - timestamp;
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (days === 0) {
    return 'Today';
  } else if (days === 1) {
    return 'Yesterday';
  } else if (days < 7) {
    return `${days} days ago`;
  } else if (days < 30) {
    const weeks = Math.floor(days / 7);
    return `${weeks} week${weeks > 1 ? 's' : ''} ago`;
  } else {
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
};

/**
 * A screen component for managing shared lists (movies and restaurants) for couples.
 * Allows creating, editing, completing with ratings, and filtering list items.
 * @returns {React.ReactElement} The lists screen component
 */
export const ListsScreen = React.memo(function ListsScreen(): React.ReactElement {
  const { theme } = useTheme();
  const safeArea = useSafeAreaPadding();
  const [selectedType, setSelectedType] = useState<ListType>('movie');
  const [selectedStatus, setSelectedStatus] = useState<ListStatus>('active');
  const [selectedRatingFilter, setSelectedRatingFilter] = useState<number | null>(null);
  const [showRatingDropdown, setShowRatingDropdown] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [editingItem, setEditingItem] = useState<ListItem | null>(null);
  const [completingItem, setCompletingItem] = useState<ListItem | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [selectedRating, setSelectedRating] = useState<number>(1);

  // Queries and mutations
  const listItemsQuery = useQuery(api.lists.getListItems, {
    type: selectedType,
    status: selectedStatus,
  });
  const isLoading = listItemsQuery === undefined;

  const createListItem = useMutation(api.lists.createListItem);
  const updateListItem = useMutation(api.lists.updateListItem);
  const completeListItem = useMutation(api.lists.completeListItem);
  const reactivateListItem = useMutation(api.lists.reactivateListItem);
  const deleteListItem = useMutation(api.lists.deleteListItem);

  // Create styles
  const styles = createStyles(theme, safeArea);

  // Filter items by rating if viewing completed items
  const filteredItems = useMemo(() => {
    const items = listItemsQuery || [];
    if (selectedStatus === 'completed' && selectedRatingFilter !== null) {
      return items.filter(item => item.rating === selectedRatingFilter);
    }
    return items;
  }, [listItemsQuery, selectedStatus, selectedRatingFilter]);

  const handleAddItem = useCallback(async () => {
    if (!newTitle.trim()) {
      Alert.alert('Error', 'Please enter a title');
      return;
    }

    try {
      await createListItem({
        type: selectedType,
        title: newTitle.trim(),
        notes: newNotes.trim() || undefined,
      });
      setNewTitle('');
      setNewNotes('');
      setShowAddModal(false);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to add item');
    }
  }, [createListItem, newTitle, newNotes, selectedType]);

  const handleEditItem = useCallback(async () => {
    if (!editingItem || !newTitle.trim()) {
      Alert.alert('Error', 'Please enter a title');
      return;
    }

    try {
      await updateListItem({
        itemId: editingItem._id,
        title: newTitle.trim(),
        notes: newNotes.trim() || undefined,
      });
      setEditingItem(null);
      setNewTitle('');
      setNewNotes('');
      setShowEditModal(false);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to update item');
    }
  }, [updateListItem, editingItem, newTitle, newNotes]);

  const handleCompleteItem = useCallback(async () => {
    if (!completingItem) return;

    try {
      await completeListItem({
        itemId: completingItem._id,
        rating: selectedRating,
      });
      setCompletingItem(null);
      setSelectedRating(1);
      setShowRatingModal(false);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to complete item');
    }
  }, [completeListItem, completingItem, selectedRating]);

  const handleReactivateItem = useCallback(
    async (item: ListItem) => {
      try {
        await reactivateListItem({ itemId: item._id });
      } catch (error) {
        Alert.alert('Error', error instanceof Error ? error.message : 'Failed to reactivate item');
      }
    },
    [reactivateListItem]
  );

  const handleDeleteItem = useCallback(
    (item: ListItem) => {
      Alert.alert('Delete Item', `Are you sure you want to delete "${item.title}"?`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteListItem({ itemId: item._id });
            } catch (error) {
              Alert.alert(
                'Error',
                error instanceof Error ? error.message : 'Failed to delete item'
              );
            }
          },
        },
      ]);
    },
    [deleteListItem]
  );

  const openEditModal = useCallback((item: ListItem) => {
    setEditingItem(item);
    setNewTitle(item.title);
    setNewNotes(item.notes || '');
    setShowEditModal(true);
  }, []);

  const openRatingModal = useCallback((item: ListItem) => {
    setCompletingItem(item);
    setSelectedRating(1);
    setShowRatingModal(true);
  }, []);

  const closeAddEditModal = useCallback(() => {
    setShowAddModal(false);
    setShowEditModal(false);
    setEditingItem(null);
    setNewTitle('');
    setNewNotes('');
  }, []);

  const closeRatingModal = useCallback(() => {
    setShowRatingModal(false);
    setCompletingItem(null);
    setSelectedRating(1);
  }, []);

  const renderStars = useCallback(
    (rating: number, onPress?: (rating: number) => void) => {
      const starStyles = createStyles(theme, safeArea);
      return (
        <View style={starStyles.starsContainer}>
          {[1, 2, 3, 4, 5].map(star => (
            <TouchableOpacity key={star} onPress={() => onPress?.(star)} disabled={!onPress}>
              <Star
                size={24}
                color={star <= rating ? theme.colors.highlight : theme.colors.textSecondary}
                fill={star <= rating ? theme.colors.highlight : 'transparent'}
              />
            </TouchableOpacity>
          ))}
        </View>
      );
    },
    [theme, safeArea]
  );

  const renderListItem = useCallback(
    ({ item }: { item: ListItem }) => {
      const itemStyles = createItemStyles(theme);

      return (
        <View style={itemStyles.container}>
          <View style={itemStyles.contentContainer}>
            <View style={itemStyles.textContainer}>
              <Text style={itemStyles.title}>{item.title}</Text>
              {item.notes && <Text style={itemStyles.notes}>{item.notes}</Text>}
              {item.status === 'completed' && (
                <View style={itemStyles.completedInfoContainer}>
                  {item.rating && (
                    <View style={itemStyles.ratingContainer}>{renderStars(item.rating)}</View>
                  )}
                  {item.completedAt && (
                    <Text style={itemStyles.completedDate}>
                      <Clock size={12} color={theme.colors.textSecondary} />{' '}
                      {formatRelativeDate(item.completedAt)}
                    </Text>
                  )}
                </View>
              )}
            </View>
            <View style={itemStyles.actionsContainer}>
              {item.status === 'active' ? (
                <>
                  <TouchableOpacity
                    onPress={() => openRatingModal(item)}
                    style={[itemStyles.actionButton, itemStyles.primaryButton]}
                  >
                    <Star size={16} color={theme.colors.background} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => openEditModal(item)}
                    style={[itemStyles.actionButton, itemStyles.secondaryButton]}
                  >
                    <Edit3 size={16} color={theme.colors.background} />
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity
                  onPress={() => handleReactivateItem(item)}
                  style={[itemStyles.actionButton, itemStyles.primaryButton]}
                >
                  <RotateCcw size={16} color={theme.colors.background} />
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={() => handleDeleteItem(item)}
                style={[itemStyles.actionButton, itemStyles.destructiveButton]}
              >
                <Trash2 size={16} color={theme.colors.background} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      );
    },
    [theme, renderStars, openRatingModal, openEditModal, handleReactivateItem, handleDeleteItem]
  );

  const keyExtractor = useCallback((item: ListItem) => item._id, []);

  const ListEmptyComponent = useMemo(() => {
    const emptyStyles = createStyles(theme, safeArea);
    return (
      <View style={emptyStyles.emptyContainer}>
        <Text style={[emptyStyles.emptyText, { color: theme.colors.textSecondary }]}>
          No {selectedStatus} {selectedType}s yet.{'\n'}
          {selectedStatus === 'active' && 'Add some to get started!'}
        </Text>
      </View>
    );
  }, [selectedStatus, selectedType, theme, safeArea]);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Filters Container */}
      <View style={[styles.filtersContainer, { backgroundColor: theme.colors.background }]}>
        {/* Type Filter */}
        <View style={styles.filterRow}>
          <TouchableOpacity
            onPress={() => setSelectedType('movie')}
            style={[styles.filterChip, selectedType === 'movie' && styles.filterChipActive]}
          >
            <Film
              size={16}
              color={selectedType === 'movie' ? theme.colors.background : theme.colors.text}
            />
            <Text
              style={[
                styles.filterChipText,
                selectedType === 'movie' && styles.filterChipTextActive,
              ]}
            >
              Movies
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setSelectedType('restaurant')}
            style={[styles.filterChip, selectedType === 'restaurant' && styles.filterChipActive]}
          >
            <Utensils
              size={16}
              color={selectedType === 'restaurant' ? theme.colors.background : theme.colors.text}
            />
            <Text
              style={[
                styles.filterChipText,
                selectedType === 'restaurant' && styles.filterChipTextActive,
              ]}
            >
              Restaurants
            </Text>
          </TouchableOpacity>
        </View>

        {/* Status Filter */}
        <View style={styles.filterRow}>
          <TouchableOpacity
            onPress={() => {
              setSelectedStatus('active');
              setSelectedRatingFilter(null);
            }}
            style={[styles.filterChip, selectedStatus === 'active' && styles.filterChipActive]}
          >
            <Check
              size={16}
              color={selectedStatus === 'active' ? theme.colors.background : theme.colors.text}
            />
            <Text
              style={[
                styles.filterChipText,
                selectedStatus === 'active' && styles.filterChipTextActive,
              ]}
            >
              Active
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setSelectedStatus('completed')}
            style={[styles.filterChip, selectedStatus === 'completed' && styles.filterChipActive]}
          >
            <Star
              size={16}
              color={selectedStatus === 'completed' ? theme.colors.background : theme.colors.text}
            />
            <Text
              style={[
                styles.filterChipText,
                selectedStatus === 'completed' && styles.filterChipTextActive,
              ]}
            >
              Completed
            </Text>
          </TouchableOpacity>
        </View>

        {/* Rating Filter for Completed Items */}
        {selectedStatus === 'completed' && (
          <View style={styles.ratingFilterContainer}>
            <TouchableOpacity
              onPress={() => setShowRatingDropdown(!showRatingDropdown)}
              style={styles.ratingFilterButton}
            >
              <Text style={styles.ratingFilterButtonText}>
                {selectedRatingFilter === null
                  ? 'All Ratings'
                  : `${selectedRatingFilter} Star${selectedRatingFilter > 1 ? 's' : ''}`}
              </Text>
              <ChevronDown
                size={16}
                color={theme.colors.text}
                style={{ transform: [{ rotate: showRatingDropdown ? '180deg' : '0deg' }] }}
              />
            </TouchableOpacity>

            {showRatingDropdown && (
              <View style={styles.ratingDropdown}>
                <TouchableOpacity
                  onPress={() => {
                    setSelectedRatingFilter(null);
                    setShowRatingDropdown(false);
                  }}
                  style={[
                    styles.ratingDropdownItem,
                    selectedRatingFilter === null && styles.ratingDropdownItemActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.ratingDropdownText,
                      selectedRatingFilter === null && styles.ratingDropdownTextActive,
                    ]}
                  >
                    All Ratings
                  </Text>
                </TouchableOpacity>
                {[5, 4, 3, 2, 1].map(rating => (
                  <TouchableOpacity
                    key={rating}
                    onPress={() => {
                      setSelectedRatingFilter(rating);
                      setShowRatingDropdown(false);
                    }}
                    style={[
                      styles.ratingDropdownItem,
                      selectedRatingFilter === rating && styles.ratingDropdownItemActive,
                    ]}
                  >
                    <View style={styles.ratingDropdownRow}>
                      <Text
                        style={[
                          styles.ratingDropdownText,
                          selectedRatingFilter === rating && styles.ratingDropdownTextActive,
                        ]}
                      >
                        {rating} Star{rating > 1 ? 's' : ''}
                      </Text>
                      <View style={styles.ratingDropdownStars}>
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            size={12}
                            color={i < rating ? theme.colors.highlight : theme.colors.border}
                            fill={i < rating ? theme.colors.highlight : 'transparent'}
                          />
                        ))}
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : (
        <LegendList
          data={filteredItems}
          renderItem={renderListItem}
          keyExtractor={keyExtractor}
          ListEmptyComponent={ListEmptyComponent}
          contentContainerStyle={styles.listContent}
          estimatedItemSize={100}
        />
      )}

      {/* Add Button */}
      {selectedStatus === 'active' && (
        <TouchableOpacity onPress={() => setShowAddModal(true)} style={styles.fab}>
          <Plus size={24} color={theme.colors.background} />
        </TouchableOpacity>
      )}

      {/* Add/Edit Modal */}
      <Modal
        visible={showAddModal || showEditModal}
        transparent
        animationType="slide"
        onRequestClose={closeAddEditModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {showAddModal ? `Add ${selectedType}` : `Edit ${selectedType}`}
            </Text>

            <TextInput
              value={newTitle}
              onChangeText={setNewTitle}
              placeholder="Title"
              placeholderTextColor={theme.colors.textSecondary}
              style={styles.textInput}
            />

            <TextInput
              value={newNotes}
              onChangeText={setNewNotes}
              placeholder="Notes (optional)"
              placeholderTextColor={theme.colors.textSecondary}
              multiline
              numberOfLines={3}
              style={[styles.textInput, styles.textArea]}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={closeAddEditModal}
                style={[styles.modalButton, styles.modalButtonCancel]}
              >
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={showAddModal ? handleAddItem : handleEditItem}
                style={[styles.modalButton, styles.modalButtonPrimary]}
              >
                <Text style={[styles.modalButtonText, styles.modalButtonTextPrimary]}>
                  {showAddModal ? 'Add' : 'Save'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Rating Modal */}
      <Modal
        visible={showRatingModal}
        transparent
        animationType="slide"
        onRequestClose={closeRatingModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Complete Item</Text>

            <Text style={styles.ratingModalSubtitle}>
              How would you rate &quot;{completingItem?.title}&quot;?
            </Text>

            <View style={styles.ratingModalStars}>
              {renderStars(selectedRating, setSelectedRating)}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={closeRatingModal}
                style={[styles.modalButton, styles.modalButtonCancel]}
              >
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleCompleteItem}
                style={[styles.modalButton, styles.modalButtonPrimary]}
              >
                <Text style={[styles.modalButtonText, styles.modalButtonTextPrimary]}>
                  Complete
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
});

const createStyles = (theme: any, safeArea: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    filtersContainer: {
      padding: theme.spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
      gap: theme.spacing.sm,
    },
    filterRow: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
    },
    filterChip: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.xs,
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.lg,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    filterChipActive: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    filterChipText: {
      fontSize: theme.typography.fontSize.sm,
      fontWeight: theme.typography.fontWeight.medium as any,
      color: theme.colors.text,
    },
    filterChipTextActive: {
      color: theme.colors.background,
    },
    ratingFilterContainer: {
      marginTop: theme.spacing.md,
      position: 'relative',
      zIndex: 1000,
    },
    ratingFilterButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    ratingFilterButtonText: {
      fontSize: theme.typography.fontSize.md,
      color: theme.colors.text,
    },
    ratingDropdown: {
      position: 'absolute',
      top: '100%',
      left: 0,
      right: 0,
      marginTop: theme.spacing.xs,
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      ...theme.shadows.md,
    },
    ratingDropdownItem: {
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    ratingDropdownItemActive: {
      backgroundColor: theme.colors.primary + '20',
    },
    ratingDropdownRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    ratingDropdownText: {
      fontSize: theme.typography.fontSize.sm,
      color: theme.colors.text,
    },
    ratingDropdownTextActive: {
      color: theme.colors.primary,
      fontWeight: theme.typography.fontWeight.medium as any,
    },
    ratingDropdownStars: {
      flexDirection: 'row',
      gap: 2,
    },
    loadingContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    listContent: {
      padding: theme.spacing.md,
      paddingBottom: safeArea.bottom + theme.spacing.xl,
    },
    emptyContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: theme.spacing.xl,
    },
    emptyText: {
      fontSize: theme.typography.fontSize.md,
      textAlign: 'center',
    },
    starsContainer: {
      flexDirection: 'row',
      gap: theme.spacing.xs,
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
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.5)',
      justifyContent: 'center',
      padding: theme.spacing.lg,
    },
    modalContent: {
      backgroundColor: theme.colors.background,
      borderRadius: theme.borderRadius.lg,
      padding: theme.spacing.lg,
    },
    modalTitle: {
      fontSize: theme.typography.fontSize.lg,
      fontWeight: theme.typography.fontWeight.semibold as any,
      color: theme.colors.text,
      marginBottom: theme.spacing.md,
    },
    textInput: {
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadius.md,
      padding: theme.spacing.md,
      fontSize: theme.typography.fontSize.md,
      color: theme.colors.text,
      marginBottom: theme.spacing.md,
    },
    textArea: {
      marginBottom: theme.spacing.lg,
      textAlignVertical: 'top',
      minHeight: 80,
    },
    modalActions: {
      flexDirection: 'row',
      gap: theme.spacing.md,
    },
    modalButton: {
      flex: 1,
      paddingVertical: theme.spacing.md,
      borderRadius: theme.borderRadius.md,
      alignItems: 'center',
    },
    modalButtonCancel: {
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    modalButtonPrimary: {
      backgroundColor: theme.colors.primary,
    },
    modalButtonText: {
      fontSize: theme.typography.fontSize.md,
      color: theme.colors.text,
    },
    modalButtonTextPrimary: {
      fontWeight: theme.typography.fontWeight.medium as any,
      color: theme.colors.background,
    },
    ratingModalSubtitle: {
      fontSize: theme.typography.fontSize.md,
      color: theme.colors.textSecondary,
      marginBottom: theme.spacing.lg,
    },
    ratingModalStars: {
      alignItems: 'center',
      marginBottom: theme.spacing.lg,
    },
  });

const createItemStyles = (theme: any) =>
  StyleSheet.create({
    container: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.md,
      padding: theme.spacing.md,
      marginBottom: theme.spacing.sm,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    contentContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
    },
    textContainer: {
      flex: 1,
      marginRight: theme.spacing.sm,
    },
    title: {
      fontSize: theme.typography.fontSize.md,
      fontWeight: theme.typography.fontWeight.semibold as any,
      color: theme.colors.text,
      marginBottom: theme.spacing.xs,
    },
    notes: {
      fontSize: theme.typography.fontSize.sm,
      color: theme.colors.textSecondary,
      marginBottom: theme.spacing.xs,
    },
    completedInfoContainer: {
      marginTop: theme.spacing.xs,
      gap: theme.spacing.xs,
    },
    ratingContainer: {
      marginBottom: theme.spacing.xs,
    },
    completedDate: {
      fontSize: theme.typography.fontSize.xs,
      color: theme.colors.textSecondary,
      flexDirection: 'row',
      alignItems: 'center',
    },
    actionsContainer: {
      flexDirection: 'row',
      gap: theme.spacing.xs,
    },
    actionButton: {
      borderRadius: theme.borderRadius.sm,
      padding: theme.spacing.xs,
    },
    primaryButton: {
      backgroundColor: theme.colors.primary,
    },
    secondaryButton: {
      backgroundColor: theme.colors.secondary,
    },
    destructiveButton: {
      backgroundColor: theme.colors.destructive,
    },
  });
