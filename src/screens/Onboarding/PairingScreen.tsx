import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, StyleSheet, Alert } from 'react-native';
import { useMutation } from 'convex/react';
import { api } from '@convex/_generated/api';
import { useTheme } from '@/providers/ThemeProvider';

interface PairingScreenProps {
  onComplete: () => void;
}

type PairingMode = 'choice' | 'invite' | 'join';

/**
 * Pairing screen that handles solo/partner choice and join code flow.
 * Implements CC-03 (Continue Alone), CC-04 (Invite Partner), and CC-29 (Merge Confirmation).
 */
export function PairingScreen({ onComplete }: PairingScreenProps): React.ReactElement {
  const { theme } = useTheme();
  const [mode, setMode] = useState<PairingMode>('choice');
  const [joinCode, setJoinCode] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const createCouple = useMutation(api.couples.createCouple);
  const generateJoinCode = useMutation(api.couples.generateJoinCode);
  const joinWithCode = useMutation(api.couples.joinWithCode);

  const handleContinueAlone = async () => {
    setIsLoading(true);
    try {
      await createCouple({});
      onComplete();
    } catch (error) {
      console.error('Failed to create solo couple:', error);
      Alert.alert('Error', 'Failed to set up your account. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleInvitePartner = async () => {
    setIsLoading(true);
    try {
      // First create a couple for this user
      await createCouple({});
      // Then generate a join code
      const code = await generateJoinCode();
      setGeneratedCode(code);
      setMode('invite');
    } catch (error) {
      console.error('Failed to generate join code:', error);
      Alert.alert('Error', 'Failed to create invite code. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleJoinWithCode = async () => {
    if (!joinCode.trim()) {
      Alert.alert('Error', 'Please enter a join code');
      return;
    }

    setIsLoading(true);
    try {
      await joinWithCode({ joinCode: joinCode.trim().toUpperCase() });
      onComplete();
    } catch (error) {
      console.error('Failed to join with code:', error);
      Alert.alert('Error', 'Invalid or expired join code. Please check and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleShare = () => {
    // In a real app, this would use native sharing
    Alert.alert('Share Join Code', `Send this code to your partner: ${generatedCode}`, [
      { text: 'Copy Code', onPress: () => {} }, // Would copy to clipboard
      { text: 'OK' },
    ]);
  };

  if (mode === 'choice') {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.content}>
          <Text style={[styles.title, { color: theme.colors.text }]}>Choose Your Journey</Text>
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
            Start solo or invite a partner to share your cottage life
          </Text>

          <View style={styles.choiceContainer}>
            <TouchableOpacity
              style={[
                styles.primaryButton,
                { backgroundColor: theme.colors.primary },
                isLoading && { opacity: 0.6 },
              ]}
              onPress={handleInvitePartner}
              disabled={isLoading}
            >
              <Text style={[styles.primaryButtonText, { color: theme.colors.background }]}>
                Invite a Partner
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.secondaryButton,
                { borderColor: theme.colors.primary },
                isLoading && { opacity: 0.6 },
              ]}
              onPress={handleContinueAlone}
              disabled={isLoading}
            >
              <Text style={[styles.secondaryButtonText, { color: theme.colors.primary }]}>
                Continue Alone
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.tertiaryButton]} onPress={() => setMode('join')}>
              <Text style={[styles.tertiaryButtonText, { color: theme.colors.textSecondary }]}>
                Have a join code?
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  if (mode === 'invite') {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.content}>
          <Text style={[styles.title, { color: theme.colors.text }]}>Invite Your Partner</Text>
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
            Share this code with your partner
          </Text>

          <View style={[styles.codeContainer, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.codeText, { color: theme.colors.text }]}>{generatedCode}</Text>
          </View>

          <TouchableOpacity
            style={[styles.primaryButton, { backgroundColor: theme.colors.primary }]}
            onPress={handleShare}
          >
            <Text style={[styles.primaryButtonText, { color: theme.colors.background }]}>
              Share Code
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.secondaryButton, { borderColor: theme.colors.primary }]}
            onPress={onComplete}
          >
            <Text style={[styles.secondaryButtonText, { color: theme.colors.primary }]}>
              Continue Without Partner
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (mode === 'join') {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.content}>
          <Text style={[styles.title, { color: theme.colors.text }]}>Join Your Partner</Text>
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
            Enter the join code your partner shared
          </Text>

          <TextInput
            style={[
              styles.codeInput,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                color: theme.colors.text,
              },
            ]}
            value={joinCode}
            onChangeText={setJoinCode}
            placeholder="FLORA-123ABC"
            placeholderTextColor={theme.colors.textSecondary}
            autoCapitalize="characters"
            autoCorrect={false}
          />

          <TouchableOpacity
            style={[
              styles.primaryButton,
              { backgroundColor: theme.colors.primary },
              isLoading && { opacity: 0.6 },
            ]}
            onPress={handleJoinWithCode}
            disabled={isLoading}
          >
            <Text style={[styles.primaryButtonText, { color: theme.colors.background }]}>
              {isLoading ? 'Joining...' : 'Join Partner'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.tertiaryButton]} onPress={() => setMode('choice')}>
            <Text style={[styles.tertiaryButtonText, { color: theme.colors.textSecondary }]}>
              Back to choices
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return <View />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  content: {
    alignItems: 'center',
    maxWidth: 400,
    width: '100%',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 48,
  },
  choiceContainer: {
    width: '100%',
    gap: 16,
  },
  primaryButton: {
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  tertiaryButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  tertiaryButtonText: {
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  codeContainer: {
    padding: 24,
    borderRadius: 12,
    marginBottom: 32,
    width: '100%',
    alignItems: 'center',
  },
  codeText: {
    fontSize: 24,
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
    marginBottom: 32,
    letterSpacing: 1,
  },
});
