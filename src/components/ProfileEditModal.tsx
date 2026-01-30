import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Modal, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useMutation } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { AvatarEditor, AvatarLayers } from './AvatarEditor';
import { Button } from './base/Button';
import { TextInput } from './base/TextInput';
import { useTheme } from '@/providers/ThemeProvider';
import { Id } from '../../convex/_generated/dataModel';

interface User {
  _id: Id<'users'>;
  displayName?: string;
  avatarLayers?: AvatarLayers;
}

interface ProfileEditModalProps {
  visible: boolean;
  onClose: () => void;
  currentUser: User;
}

export function ProfileEditModal({ visible, onClose, currentUser }: ProfileEditModalProps): React.ReactElement {
  const { theme } = useTheme();
  const createOrUpdateProfile = useMutation(api.users.createOrUpdateProfile);

  const [displayName, setDisplayName] = useState(currentUser.displayName || '');
  const [avatarLayers, setAvatarLayers] = useState<AvatarLayers>(
    currentUser.avatarLayers || {
      skinTone: 0,
      hair: 0,
      outfit: 0,
      hat: 0,
    }
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible) {
      setDisplayName(currentUser.displayName || '');
      setAvatarLayers(
        currentUser.avatarLayers || {
          skinTone: 0,
          hair: 0,
          outfit: 0,
          hat: 0,
        }
      );
      setError('');
    }
  }, [visible, currentUser]);

  const handleSave = async () => {
    if (!displayName.trim()) {
      setError('请输入昵称');
      return;
    }

    setIsSubmitting(true);
    try {
      await createOrUpdateProfile({
        displayName: displayName.trim(),
        avatarLayers,
      });
      onClose();
    } catch (err) {
      console.error('Failed to update profile:', err);
      Alert.alert('Error', 'Failed to update profile. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalOverlay}
      >
        <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.header}>
              <Button
                title="取消"
                variant="secondary"
                size="sm"
                onPress={onClose}
                disabled={isSubmitting}
              />
              <Button
                title="保存"
                variant="primary"
                size="sm"
                onPress={handleSave}
                loading={isSubmitting}
              />
            </View>

            <View style={styles.formContainer}>
              <TextInput
                label="昵称"
                value={displayName}
                onChangeText={(text) => {
                  setDisplayName(text);
                  if (error) setError('');
                }}
                error={error}
                placeholder="请输入您的昵称"
                autoCapitalize="none"
                containerStyle={styles.inputContainer}
              />

              <AvatarEditor
                initialLayers={avatarLayers}
                onLayersChange={setAvatarLayers}
              />
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    height: '90%',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  formContainer: {
    gap: 24,
    paddingBottom: 40,
  },
  inputContainer: {
    marginBottom: 8,
  },
});
