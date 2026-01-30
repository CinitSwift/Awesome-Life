import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  FlatList,
  ViewStyle,
  ActivityIndicator,
  TextInput,
  Alert,
  ScrollView,
} from 'react-native';
import { useTheme } from '@/providers/ThemeProvider';
import { useQuery, useMutation } from 'convex/react';
import { api } from '@convex/_generated/api';
import { Id } from '@convex/_generated/dataModel';
import { Plus, Trash2 } from 'lucide-react-native';
import { Button } from './Button';
import { HueColorPicker } from './HueColorPicker';

interface Category {
  _id: Id<'categories'>;
  name: string;
  color: string;
  isDefault: boolean;
}

interface CategoryPickerProps {
  value?: Id<'categories'>;
  onValueChange: (categoryId: Id<'categories'>) => void;
  label?: string;
  error?: string;
  placeholder?: string;
  containerStyle?: ViewStyle;
  required?: boolean;
}

/**
 * A themed category picker component for selecting event categories.
 * Displays a modal with visual category options.
 */
export function CategoryPicker({
  value,
  onValueChange,
  label,
  error,
  placeholder = 'Select a category',
  containerStyle,
  required = false,
}: CategoryPickerProps): React.ReactElement {
  const { theme } = useTheme();
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryColor, setNewCategoryColor] = useState('#FF6B6B');
  const [isCreating, setIsCreating] = useState(false);

  // Fetch categories from the database
  const categories = useQuery(api.categories.getCategories);
  const createCategory = useMutation(api.categories.createCategory);
  const deleteCategory = useMutation(api.categories.deleteCategory);
  const selectedCategory = categories?.find(cat => cat._id === value);

  const handleSelect = (categoryId: Id<'categories'>) => {
    onValueChange(categoryId);
    setIsModalVisible(false);
  };

  const handleAddNew = () => {
    setShowCreateForm(true);
  };

  const handleDelete = async (
    categoryId: Id<'categories'>,
    categoryName: string,
    isDefault: boolean
  ) => {
    if (isDefault) {
      Alert.alert('Cannot Delete', 'Default categories cannot be deleted.');
      return;
    }

    Alert.alert(
      'Delete Category',
      `Are you sure you want to delete "${categoryName}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteCategory({ categoryId });
              // If the deleted category was selected, clear the selection
              if (value === categoryId) {
                onValueChange(undefined as any);
              }
            } catch (error: any) {
              Alert.alert(
                'Cannot Delete',
                error.message || 'This category is being used by events and cannot be deleted.'
              );
            }
          },
        },
      ]
    );
  };

  const handleCreateCategory = async () => {
    if (!newCategoryName.trim() || !newCategoryColor) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setIsCreating(true);
    try {
      const newCategory = await createCategory({
        name: newCategoryName.trim(),
        color: newCategoryColor,
      });

      // Select the newly created category
      if (newCategory) {
        onValueChange(newCategory._id);
      }

      // Reset form and close
      setNewCategoryName('');
      setNewCategoryColor('#FF6B6B');
      setShowCreateForm(false);
      setIsModalVisible(false);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to create category');
    } finally {
      setIsCreating(false);
    }
  };

  const resetAndClose = () => {
    setShowCreateForm(false);
    setNewCategoryName('');
    setNewCategoryColor('#FF6B6B');
    setIsModalVisible(false);
  };

  const renderCategoryItem = ({ item }: { item: Category }) => (
    <TouchableOpacity
      style={[
        styles.categoryItem,
        {
          backgroundColor: theme.colors.surface,
          borderRadius: theme.borderRadius.md,
          marginBottom: theme.spacing.sm,
          padding: theme.spacing.md,
          borderWidth: value === item._id ? 2 : 1,
          borderColor: value === item._id ? theme.colors.primary : theme.colors.border,
        },
      ]}
      onPress={() => handleSelect(item._id)}
    >
      <View style={styles.categoryContent}>
        <View style={styles.categoryInfo}>
          <View style={[styles.categoryDot, { backgroundColor: item.color }]} />
          <Text
            style={[
              styles.categoryLabel,
              {
                color: theme.colors.text,
                fontSize: theme.typography.fontSize.md,
                fontWeight:
                  value === item._id
                    ? theme.typography.fontWeight.semibold
                    : theme.typography.fontWeight.regular,
              },
            ]}
          >
            {item.name}
          </Text>
          {item.isDefault && (
            <Text
              style={[
                styles.defaultBadge,
                {
                  color: theme.colors.textSecondary,
                  fontSize: theme.typography.fontSize.xs,
                  marginLeft: theme.spacing.xs,
                },
              ]}
            >
              Default
            </Text>
          )}
        </View>
        {!item.isDefault && (
          <TouchableOpacity
            style={[
              styles.deleteButton,
              {
                padding: theme.spacing.xs,
              },
            ]}
            onPress={e => {
              e.stopPropagation();
              handleDelete(item._id, item.name, item.isDefault);
            }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Trash2 size={18} color={theme.colors.destructive} />
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, containerStyle]}>
      {label && (
        <Text
          style={[
            styles.label,
            {
              color: theme.colors.text,
              fontSize: theme.typography.fontSize.sm,
              fontWeight: theme.typography.fontWeight.medium,
              marginBottom: theme.spacing.xs,
            },
          ]}
        >
          {label}
          {required && <Text style={{ color: theme.colors.destructive }}> *</Text>}
        </Text>
      )}

      <TouchableOpacity
        style={[
          styles.picker,
          {
            backgroundColor: theme.colors.background,
            borderRadius: theme.borderRadius.md,
            borderWidth: 1,
            borderColor: error ? theme.colors.destructive : theme.colors.border,
            padding: theme.spacing.md,
            minHeight: 44,
          },
        ]}
        onPress={() => setIsModalVisible(true)}
        accessibilityRole="button"
        accessibilityLabel={`Select category, current: ${selectedCategory?.name || 'none'}`}
      >
        <View style={styles.pickerContent}>
          {selectedCategory ? (
            <>
              <View style={[styles.categoryDot, { backgroundColor: selectedCategory.color }]} />
              <Text
                style={[
                  styles.pickerText,
                  { color: theme.colors.text, fontSize: theme.typography.fontSize.md },
                ]}
              >
                {selectedCategory.name}
              </Text>
            </>
          ) : (
            <Text
              style={[
                styles.placeholderText,
                { color: theme.colors.textSecondary, fontSize: theme.typography.fontSize.md },
              ]}
            >
              {placeholder}
            </Text>
          )}
          <Text style={[styles.chevron, { color: theme.colors.textSecondary }]}>▼</Text>
        </View>
      </TouchableOpacity>

      {error && (
        <Text
          style={[
            styles.errorText,
            {
              color: theme.colors.destructive,
              fontSize: theme.typography.fontSize.xs,
              marginTop: theme.spacing.xs,
            },
          ]}
        >
          {error}
        </Text>
      )}

      <Modal
        visible={isModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={resetAndClose}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContent,
              {
                backgroundColor: theme.colors.background,
                borderRadius: theme.borderRadius.lg,
                margin: theme.spacing.lg,
              },
              theme.shadows.md,
            ]}
          >
            <View style={styles.modalHeader}>
              <Text
                style={[
                  styles.modalTitle,
                  {
                    color: theme.colors.text,
                    fontSize: theme.typography.fontSize.lg,
                    fontWeight: theme.typography.fontWeight.semibold,
                  },
                ]}
              >
                Select Category
              </Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => {
                  if (showCreateForm) {
                    setShowCreateForm(false);
                  } else {
                    setIsModalVisible(false);
                  }
                }}
                accessibilityRole="button"
                accessibilityLabel="Close category picker"
              >
                <Text style={[styles.closeButtonText, { color: theme.colors.textSecondary }]}>
                  ✕
                </Text>
              </TouchableOpacity>
            </View>

            {categories === undefined ? (
              <View style={[styles.loadingContainer, { padding: theme.spacing.xl }]}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
              </View>
            ) : (
              <>
                {showCreateForm ? (
                  <ScrollView style={{ padding: theme.spacing.md }}>
                    <View style={styles.createForm}>
                      <Text
                        style={[
                          styles.formTitle,
                          {
                            color: theme.colors.text,
                            fontSize: theme.typography.fontSize.lg,
                            fontWeight: theme.typography.fontWeight.semibold,
                            marginBottom: theme.spacing.md,
                          },
                        ]}
                      >
                        Create New Category
                      </Text>

                      <View style={styles.formGroup}>
                        <Text style={[styles.formLabel, { color: theme.colors.text }]}>Name</Text>
                        <TextInput
                          style={[
                            styles.input,
                            {
                              backgroundColor: theme.colors.surface,
                              borderColor: theme.colors.border,
                              color: theme.colors.text,
                              borderRadius: theme.borderRadius.md,
                              padding: theme.spacing.sm,
                            },
                          ]}
                          value={newCategoryName}
                          onChangeText={setNewCategoryName}
                          placeholder="Category name"
                          placeholderTextColor={theme.colors.textSecondary}
                        />
                      </View>

                      <View style={styles.formGroup}>
                        <Text style={[styles.formLabel, { color: theme.colors.text }]}>Color</Text>
                        <View
                          style={[styles.colorPreview, { backgroundColor: newCategoryColor }]}
                        />
                        <HueColorPicker
                          value={newCategoryColor}
                          onChange={setNewCategoryColor}
                          height={40}
                        />
                      </View>

                      <View style={styles.formActions}>
                        <Button
                          title="Cancel"
                          variant="secondary"
                          onPress={() => setShowCreateForm(false)}
                          style={{ flex: 1, marginRight: theme.spacing.sm }}
                        />
                        <Button
                          title="Create"
                          variant="primary"
                          onPress={handleCreateCategory}
                          loading={isCreating}
                          disabled={isCreating}
                          style={{ flex: 1 }}
                        />
                      </View>
                    </View>
                  </ScrollView>
                ) : (
                  <FlatList
                    data={categories}
                    renderItem={renderCategoryItem}
                    keyExtractor={item => item._id}
                    style={[styles.categoryList, { padding: theme.spacing.md }]}
                    showsVerticalScrollIndicator={false}
                    ListFooterComponent={
                      <TouchableOpacity
                        style={[
                          styles.addNewButton,
                          {
                            backgroundColor: theme.colors.surface,
                            borderRadius: theme.borderRadius.md,
                            marginTop: theme.spacing.sm,
                            padding: theme.spacing.md,
                            borderWidth: 1,
                            borderColor: theme.colors.border,
                          },
                        ]}
                        onPress={handleAddNew}
                      >
                        <View style={styles.addNewContent}>
                          <Plus size={20} color={theme.colors.primary} style={{ marginRight: 8 }} />
                          <Text
                            style={[
                              styles.addNewText,
                              {
                                color: theme.colors.primary,
                                fontSize: theme.typography.fontSize.md,
                                fontWeight: theme.typography.fontWeight.medium,
                              },
                            ]}
                          >
                            Add New Category
                          </Text>
                        </View>
                      </TouchableOpacity>
                    }
                  />
                )}
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    // Container styles applied through theme
  },
  label: {
    // Label styles applied through theme
  },
  picker: {
    justifyContent: 'center',
  },
  pickerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pickerText: {
    flex: 1,
  },
  placeholderText: {
    flex: 1,
  },
  chevron: {
    fontSize: 12,
  },
  errorText: {
    // Error text styles applied through theme
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
  },
  modalContent: {
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  modalTitle: {
    flex: 1,
  },
  closeButton: {
    padding: 8,
  },
  closeButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  categoryList: {
    // List styles applied through theme
  },
  categoryItem: {
    // Category item styles applied through theme
  },
  categoryContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  categoryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  categoryLabel: {
    // Label styles
  },
  defaultBadge: {
    // Badge styles applied through theme
  },
  deleteButton: {
    // Delete button styles
  },
  categoryDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 8,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  addNewButton: {
    // Add new button styles applied through theme
  },
  addNewContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addNewText: {
    // Add new text styles applied through theme
  },
  createForm: {
    // Create form styles
  },
  formTitle: {
    // Form title styles applied through theme
  },
  formGroup: {
    marginBottom: 16,
  },
  formLabel: {
    marginBottom: 8,
    fontSize: 14,
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    height: 44,
  },
  colorPreview: {
    width: '100%',
    height: 40,
    borderRadius: 8,
    marginBottom: 12,
  },
  formActions: {
    flexDirection: 'row',
    marginTop: 20,
  },
});
