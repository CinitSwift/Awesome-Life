import { useTheme } from '@/providers/ThemeProvider';
import { api } from '@convex/_generated/api';
import { useMutation, useQuery } from 'convex/react';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

interface PartnerLinkingModalProps {
  isVisible: boolean;
  onClose: () => void;
  onPartnerLinked: () => void;
}

type TabType = 'yourCode' | 'enterCode';

/**
 * Modal for partner linking with two tabs: sharing your code and entering a partner's code.
 * Implements CC-31, CC-32, and CC-33 user stories.
 */
export function PartnerLinkingModal({
  isVisible,
  onClose,
  onPartnerLinked,
}: PartnerLinkingModalProps): React.ReactElement {
  const { theme } = useTheme();
  const [activeTab, setActiveTab] = useState<TabType>('yourCode');
  const [enteredCode, setEnteredCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const getCurrentUserJoinCode = useMutation(api.couples.getCurrentUserJoinCode);
  const lookupUserByJoinCode = useQuery(
    api.couples.lookupUserByJoinCode,
    enteredCode.trim().length > 0 ? { joinCode: enteredCode.trim().toUpperCase() } : 'skip'
  );
  const linkWithPartner = useMutation(api.couples.linkWithPartner);

  const [userJoinCode, setUserJoinCode] = useState<string | null>(null);

  // Load user's join code when switching to "Your Code" tab
  useEffect(() => {
    if (activeTab === 'yourCode' && isVisible && !userJoinCode) {
      loadUserJoinCode();
    }
  }, [activeTab, isVisible, userJoinCode]);

  const loadUserJoinCode = async () => {
    setIsLoading(true);
    try {
      console.log('Loading join code...');
      const code = await getCurrentUserJoinCode();
      console.log('Join code loaded:', code);
      setUserJoinCode(code);
    } catch (error) {
      console.error('Failed to get join code:', error);
      setUserJoinCode(null);
      const message = error instanceof Error ? error.message : String(error);
      Alert.alert('Error', `Failed to generate join code: ${message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleShare = () => {
    if (!userJoinCode) return;

    // In a real app, this would use native sharing or copy to clipboard
    Alert.alert('Share Join Code', `Send this code to your partner: ${userJoinCode}`, [
      { text: 'Copy Code', onPress: () => {} }, // Would copy to clipboard
      { text: 'OK' },
    ]);
  };

  const handleLinkWithPartner = async () => {
    if (!lookupUserByJoinCode || !enteredCode.trim()) return;

    Alert.alert(
      'Link Accounts',
      `Are you sure you want to link with ${lookupUserByJoinCode.displayName}?\n\nThis will:\n• Combine your Seeds and Blooms\n• Clear both gardens (50% refund)\n• Merge your productivity data`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes, link accounts',
          onPress: async () => {
            setIsLoading(true);
            try {
              const result = await linkWithPartner({ joinCode: enteredCode.trim().toUpperCase() });

              // Show success message with merge details
              Alert.alert(
                'Accounts Linked Successfully!',
                `Welcome to your shared cottage!\n\n` +
                  `Combined Seeds: ${result.mergedSeeds}\n` +
                  `Combined Blooms: ${result.mergedBlooms}\n` +
                  `Garden Refund: ${result.refundAmount} Seeds\n\n` +
                  `Your garden has been reset with fresh opportunities!`,
                [
                  {
                    text: 'Continue',
                    onPress: () => {
                      onPartnerLinked();
                      onClose();
                    },
                  },
                ]
              );
            } catch (error) {
              console.error('Failed to link with partner:', error);
              const errorMessage =
                error instanceof Error ? error.message : 'Failed to link accounts';
              Alert.alert('Error', errorMessage);
            } finally {
              setIsLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleModalClose = () => {
    setEnteredCode('');
    setUserJoinCode(null);
    setActiveTab('yourCode');
    onClose();
  };

  if (!isVisible) return <></>;

  return (
    <Modal visible={isVisible} transparent animationType="slide" onRequestClose={handleModalClose}>
      <View style={styles.overlay}>
        <View style={[styles.modalContainer, { backgroundColor: theme.colors.background }]}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.colors.text }]}>Link with Partner</Text>
            <TouchableOpacity onPress={handleModalClose} style={styles.closeButton}>
              <Text style={[styles.closeButtonText, { color: theme.colors.textSecondary }]}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Tab Navigation */}
          <View style={styles.tabContainer}>
            <TouchableOpacity
              style={[
                styles.tab,
                { borderBottomColor: theme.colors.border },
                activeTab === 'yourCode' && {
                  borderBottomColor: theme.colors.primary,
                  borderBottomWidth: 2,
                },
              ]}
              onPress={() => setActiveTab('yourCode')}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: theme.colors.textSecondary },
                  activeTab === 'yourCode' && { color: theme.colors.primary },
                ]}
              >
                Your Code
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tab,
                { borderBottomColor: theme.colors.border },
                activeTab === 'enterCode' && {
                  borderBottomColor: theme.colors.primary,
                  borderBottomWidth: 2,
                },
              ]}
              onPress={() => setActiveTab('enterCode')}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: theme.colors.textSecondary },
                  activeTab === 'enterCode' && { color: theme.colors.primary },
                ]}
              >
                Enter Code
              </Text>
            </TouchableOpacity>
          </View>

          {/* Tab Content */}
          <View style={styles.content}>
            {activeTab === 'yourCode' && (
              <View style={styles.tabContent}>
                <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
                  Share this code with your partner
                </Text>

                {isLoading ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={theme.colors.primary} />
                    <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
                      Generating join code...
                    </Text>
                  </View>
                ) : userJoinCode ? (
                  <View style={styles.tabBodyContainer}>
                    <View
                      style={[
                        styles.codeContainer,
                        {
                          backgroundColor: theme.colors.surface,
                          borderColor: theme.colors.border,
                        },
                      ]}
                    >
                      <Text style={[styles.codeText, { color: theme.colors.text }]}>
                        {userJoinCode}
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={[styles.primaryButton, { backgroundColor: theme.colors.primary }]}
                      onPress={handleShare}
                    >
                      <Text style={[styles.primaryButtonText, { color: theme.colors.background }]}>
                        Share Code
                      </Text>
                    </TouchableOpacity>

                    <Text style={[styles.expiryText, { color: theme.colors.textSecondary }]}>
                      Code expires in 24 hours
                    </Text>
                  </View>
                ) : (
                  <View style={styles.errorContainer}>
                    <Text style={[styles.errorText, { color: theme.colors.destructive }]}>
                      Failed to generate join code
                    </Text>
                    <TouchableOpacity
                      style={[styles.retryButton, { backgroundColor: theme.colors.primary }]}
                      onPress={loadUserJoinCode}
                    >
                      <Text style={[styles.retryButtonText, { color: theme.colors.background }]}>
                        Retry
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}

            {activeTab === 'enterCode' && (
              <View style={styles.tabContent}>
                <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
                  Enter your partner&apos;s join code
                </Text>

                <View style={styles.tabBodyContainer}>
                  <TextInput
                    style={[
                      styles.codeInput,
                      {
                        backgroundColor: theme.colors.surface,
                        borderColor: theme.colors.border,
                        color: theme.colors.text,
                      },
                    ]}
                    value={enteredCode}
                    onChangeText={setEnteredCode}
                    placeholder="FLORA-123ABC"
                    placeholderTextColor={theme.colors.textSecondary}
                    autoCapitalize="characters"
                    autoCorrect={false}
                  />

                  {lookupUserByJoinCode && (
                    <>
                      <Text style={[styles.partnerFoundText, { color: theme.colors.primary }]}>
                        Partner found!
                      </Text>
                      <View
                        style={[
                          styles.partnerCard,
                          {
                            backgroundColor: theme.colors.surface,
                            borderColor: theme.colors.border,
                          },
                        ]}
                      >
                        <Text style={[styles.partnerNameText, { color: theme.colors.text }]}>
                          {lookupUserByJoinCode.displayName}
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={[
                          styles.primaryButton,
                          {
                            backgroundColor: theme.colors.primary,
                            opacity: isLoading ? 0.7 : 1,
                          },
                        ]}
                        onPress={handleLinkWithPartner}
                        disabled={isLoading}
                      >
                        <Text
                          style={[styles.primaryButtonText, { color: theme.colors.background }]}
                        >
                          {isLoading ? 'Linking...' : 'Link Accounts'}
                        </Text>
                      </TouchableOpacity>
                    </>
                  )}

                  {enteredCode.trim().length > 0 && !lookupUserByJoinCode && !isLoading && (
                    <View style={styles.errorContainer}>
                      <Text style={[styles.errorText, { color: theme.colors.destructive }]}>
                        Invalid or expired join code
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 16,
    minHeight: 400,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingBottom: 0,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 8,
  },
  closeButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginTop: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 1,
  },
  tabText: {
    fontSize: 16,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 20,
    minHeight: 250,
  },
  tabContent: {
    flex: 1,
    alignItems: 'center',
  },
  tabBodyContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
    marginTop: 16,
    textAlign: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  retryButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginTop: 16,
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  codeContainer: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 24,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
  },
  codeText: {
    fontSize: 20,
    fontWeight: 'bold',
    letterSpacing: 2,
  },
  codeInput: {
    width: '100%',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 16,
    letterSpacing: 1,
  },
  partnerCard: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 24,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
  },
  partnerFoundText: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 16,
  },
  partnerNameText: {
    fontSize: 20,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  partnerPreview: {
    alignItems: 'center',
    marginTop: 16,
  },
  partnerText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 16,
  },
  primaryButton: {
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    alignItems: 'center',
    minWidth: 200,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  expiryText: {
    fontSize: 12,
    marginTop: 16,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
  },
});
