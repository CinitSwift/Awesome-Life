import { useTheme } from '@/providers/ThemeProvider';
import { BlurView } from 'expo-blur';
import React from 'react';
import { Dimensions, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

/**
 * @interface LetterSelectionModalProps
 * @prop {boolean} isVisible - Whether the modal is visible
 * @prop {() => void} onClose - Function to call when closing the modal
 * @prop {(letter: string) => void} onLetterSelect - Function to call when a letter is selected
 * @prop {string | null} selectedLetter - Currently selected letter
 * @prop {() => void} onConfirm - Function to call when confirming selection
 * @prop {string | null} originalLetter - The original letter that was on the tile (if any)
 */
interface LetterSelectionModalProps {
  isVisible: boolean;
  onClose: () => void;
  onLetterSelect: (letter: string) => void;
  selectedLetter: string | null;
  onConfirm: () => void;
  originalLetter?: string | null;
}

/**
 * Modal component for selecting letters in the garden grid.
 * Displays a grid of A-Z letters for user selection.
 * @param {LetterSelectionModalProps} props - The props for the component.
 * @returns {React.ReactElement} A modal with letter selection interface.
 */
export const LetterSelectionModal: React.FC<LetterSelectionModalProps> = ({
  isVisible,
  onClose,
  onLetterSelect,
  selectedLetter,
  onConfirm,
  originalLetter,
}) => {
  const { theme } = useTheme();

  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

  // Check if user is trying to replace letter with itself
  const isReplacingWithSame = Boolean(originalLetter && selectedLetter === originalLetter);
  const isConfirmDisabled = Boolean(!selectedLetter || isReplacingWithSame);

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={isVisible}
      onRequestClose={onClose}
      presentationStyle="overFullScreen"
    >
      <BlurView intensity={20} style={styles.modalOverlay}>
        <View style={[styles.modalContainer, { backgroundColor: theme.colors.background }]}>
          <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Choose a Letter</Text>

          <View
            style={[
              styles.selectedLetterDisplay,
              {
                backgroundColor: selectedLetter
                  ? theme.colors.primary
                  : theme.colors.surfaceVariant,
                borderColor: selectedLetter ? theme.colors.primary : theme.colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.selectedLetterLabel,
                { color: selectedLetter ? theme.colors.background : theme.colors.textSecondary },
              ]}
            >
              Selected Letter:
            </Text>
            <View
              style={[
                styles.selectedLetterBox,
                {
                  backgroundColor: selectedLetter ? theme.colors.background : 'transparent',
                  borderColor: selectedLetter ? theme.colors.primary : theme.colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.selectedLetterLarge,
                  { color: selectedLetter ? theme.colors.primary : theme.colors.textSecondary },
                ]}
              >
                {selectedLetter || '?'}
              </Text>
            </View>
          </View>

          <View style={styles.letterGrid}>
            {letters.map(letter => (
              <TouchableOpacity
                key={letter}
                style={[
                  styles.letterButton,
                  {
                    backgroundColor:
                      selectedLetter === letter ? theme.colors.primary : theme.colors.surface,
                    borderColor:
                      selectedLetter === letter ? theme.colors.primary : theme.colors.border,
                    borderWidth: selectedLetter === letter ? 3 : 1,
                    shadowColor: selectedLetter === letter ? theme.colors.primary : 'transparent',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: selectedLetter === letter ? 0.3 : 0,
                    shadowRadius: 4,
                    elevation: selectedLetter === letter ? 4 : 1,
                  },
                ]}
                onPress={() => onLetterSelect(letter)}
              >
                <Text
                  style={[
                    styles.letterButtonText,
                    {
                      color:
                        selectedLetter === letter ? theme.colors.background : theme.colors.text,
                      fontWeight: selectedLetter === letter ? 'bold' : '600',
                    },
                  ]}
                >
                  {letter}
                </Text>
                {selectedLetter === letter && (
                  <View style={[styles.checkmark, { backgroundColor: theme.colors.background }]}>
                    <Text style={[styles.checkmarkText, { color: theme.colors.primary }]}>✓</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={[
                styles.modalButton,
                styles.cancelButton,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
              ]}
              onPress={onClose}
            >
              <Text style={[styles.modalButtonText, { color: theme.colors.text }]}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.modalButton,
                styles.confirmButton,
                {
                  backgroundColor: !isConfirmDisabled
                    ? theme.colors.primary
                    : theme.colors.surfaceVariant,
                  shadowColor: !isConfirmDisabled ? theme.colors.primary : 'transparent',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: !isConfirmDisabled ? 0.3 : 0,
                  shadowRadius: 4,
                  elevation: !isConfirmDisabled ? 4 : 1,
                },
                isConfirmDisabled && styles.disabledButton,
              ]}
              onPress={onConfirm}
              disabled={isConfirmDisabled}
            >
              <Text
                style={[
                  styles.modalButtonText,
                  {
                    color: !isConfirmDisabled
                      ? theme.colors.background
                      : theme.colors.textSecondary,
                  },
                ]}
              >
                Plant Letter
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </BlurView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: Dimensions.get('window').width * 0.9,
    maxWidth: 400,
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  selectedLetterDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 2,
    marginBottom: 20,
  },
  selectedLetterLabel: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  selectedLetterBox: {
    width: 40,
    height: 40,
    borderRadius: 8,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedLetterLarge: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  letterGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
  },
  letterButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  letterButtonText: {
    fontSize: 20,
    fontWeight: '600',
  },
  checkmark: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmarkText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButton: {
    borderWidth: 1,
  },
  confirmButton: {
    // Additional styles handled inline
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.5,
  },
});
