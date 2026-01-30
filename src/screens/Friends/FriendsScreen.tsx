import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useTheme } from '@/providers/ThemeProvider';
import { useSafeAreaPadding } from '@/hooks/useSafeAreaPadding';
import { Header, PixelButton } from '@/components/base';
import { api } from '@convex/_generated/api';
import { useMutation, useQuery } from 'convex/react';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { ProfileStackParamList } from '@/navigation/ProfileStackNavigator';
import { Plus, UserMinus, Check, X } from 'lucide-react-native';
import { Id } from '@/types/convex';

type FriendsScreenNavigationProp = StackNavigationProp<ProfileStackParamList, 'ProfileHome'>;

// Type for friend data returned by getFriends query
type Friend = {
  friendshipId: Id<'friendships'>;
  coupleId: Id<'couples'>;
  displayNames: string[];
  gardenPreview: {
    plantCount: number;
    prestigeLevel: number;
    seeds: number;
    blooms: number;
  };
};

// Type for pending request data returned by getPendingRequests query
type PendingRequest = {
  friendshipId: Id<'friendships'>;
  coupleId: Id<'couples'>;
  displayNames: string[];
  isIncoming: boolean;
};

/**
 * Friends screen - displays friends list and pending requests
 * All UI components are embedded within this screen
 */
export function FriendsScreen(): React.ReactElement {
  const { theme } = useTheme();
  const safeArea = useSafeAreaPadding();
  const navigation = useNavigation<FriendsScreenNavigationProp>();
  const [displayNameInput, setDisplayNameInput] = useState('');
  const [isAddingFriend, setIsAddingFriend] = useState(false);

  // Queries
  const friends = (useQuery(api.friends.getFriends) ?? []) as Friend[];
  const pendingRequests = (useQuery(api.friends.getPendingRequests) ?? []) as PendingRequest[];

  // Mutations
  const sendFriendRequest = useMutation(api.friends.sendFriendRequest);
  const acceptFriendRequest = useMutation(api.friends.acceptFriendRequest);
  const rejectFriendRequest = useMutation(api.friends.rejectFriendRequest);
  const removeFriend = useMutation(api.friends.removeFriend);

  const handleAddFriend = async () => {
    if (!displayNameInput.trim()) {
      Alert.alert('Error', 'Please enter a display name');
      return;
    }

    setIsAddingFriend(true);
    try {
      const result = await sendFriendRequest({ displayName: displayNameInput.trim() });
      if (result.success) {
        Alert.alert('Success', result.message);
        setDisplayNameInput('');
      } else {
        Alert.alert('Error', result.message);
      }
    } catch {
      Alert.alert('Error', 'Failed to send friend request');
    } finally {
      setIsAddingFriend(false);
    }
  };

  const handleAcceptRequest = async (friendshipId: Id<'friendships'>) => {
    try {
      const result = await acceptFriendRequest({ friendshipId });
      if (result.success) {
        Alert.alert('Success', result.message);
      } else {
        Alert.alert('Error', result.message);
      }
    } catch {
      Alert.alert('Error', 'Failed to accept friend request');
    }
  };

  const handleRejectRequest = async (friendshipId: Id<'friendships'>) => {
    try {
      const result = await rejectFriendRequest({ friendshipId });
      if (result.success) {
        Alert.alert('Success', result.message);
      } else {
        Alert.alert('Error', result.message);
      }
    } catch {
      Alert.alert('Error', 'Failed to reject friend request');
    }
  };

  const handleRemoveFriend = (friendshipId: Id<'friendships'>, displayNames: string[]) => {
    Alert.alert('Remove Friend', `Remove ${displayNames.join(' & ')} from your friends?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            const result = await removeFriend({ friendshipId });
            if (result.success) {
              Alert.alert('Success', result.message);
            } else {
              Alert.alert('Error', result.message);
            }
          } catch {
            Alert.alert('Error', 'Failed to remove friend');
          }
        },
      },
    ]);
  };

  const navigateToGarden = (coupleId: Id<'couples'>, displayNames: string[]) => {
    navigation.navigate('FriendGarden', { coupleId, displayNames });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Header showBackButton={false} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingBottom: safeArea.bottom + theme.spacing.lg,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Screen Title */}
        <Text style={[styles.screenTitle, { color: theme.colors.text }]}>Friends</Text>
        {/* Add Friend Section */}
        <View style={[styles.section, { marginTop: theme.spacing.md }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Add Friend</Text>
          <View style={styles.addFriendContainer}>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  color: theme.colors.text,
                },
              ]}
              placeholder="Enter display name"
              placeholderTextColor={theme.colors.textSecondary}
              value={displayNameInput}
              onChangeText={setDisplayNameInput}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <PixelButton
              title={isAddingFriend ? 'Adding...' : 'Add'}
              icon={isAddingFriend ? undefined : Plus}
              onPress={handleAddFriend}
              disabled={isAddingFriend}
              size="small"
              style={styles.addButton}
            />
          </View>
        </View>

        {/* Pending Requests Section */}
        {pendingRequests.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Pending Requests
            </Text>
            {pendingRequests.map(request => (
              <View
                key={request.friendshipId}
                style={[
                  styles.listItem,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                  },
                ]}
              >
                <View style={styles.listItemContent}>
                  <Text style={[styles.displayNames, { color: theme.colors.text }]}>
                    {request.displayNames.join(' & ')}
                  </Text>
                  <Text style={[styles.requestType, { color: theme.colors.textSecondary }]}>
                    {request.isIncoming ? 'Incoming request' : 'Outgoing request'}
                  </Text>
                </View>
                <View style={styles.requestActions}>
                  {request.isIncoming ? (
                    <>
                      <TouchableOpacity
                        onPress={() => handleAcceptRequest(request.friendshipId)}
                        style={[styles.iconButton, { backgroundColor: theme.colors.accent }]}
                      >
                        <Check size={16} color={theme.colors.background} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleRejectRequest(request.friendshipId)}
                        style={[styles.iconButton, { backgroundColor: theme.colors.destructive }]}
                      >
                        <X size={16} color={theme.colors.background} />
                      </TouchableOpacity>
                    </>
                  ) : (
                    <TouchableOpacity
                      onPress={() => handleRejectRequest(request.friendshipId)}
                      style={[styles.iconButton, { backgroundColor: theme.colors.destructive }]}
                    >
                      <X size={16} color={theme.colors.background} />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Friends List Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Your Friends</Text>
          {friends.length === 0 ? (
            <View style={[styles.emptyState, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
                No friends yet. Add friends using their display name!
              </Text>
            </View>
          ) : (
            friends.map(friend => (
              <TouchableOpacity
                key={friend.friendshipId}
                onPress={() => navigateToGarden(friend.coupleId, friend.displayNames)}
              >
                <View
                  style={[
                    styles.listItem,
                    {
                      backgroundColor: theme.colors.surface,
                      borderColor: theme.colors.border,
                    },
                  ]}
                >
                  <View style={styles.listItemContent}>
                    <Text style={[styles.displayNames, { color: theme.colors.text }]}>
                      {friend.displayNames.join(' & ')}
                    </Text>
                    <View style={styles.gardenStats}>
                      <Text style={[styles.statText, { color: theme.colors.textSecondary }]}>
                        🌱 {friend.gardenPreview.plantCount} plants
                      </Text>
                      <Text style={[styles.statText, { color: theme.colors.textSecondary }]}>
                        ✨ Season {friend.gardenPreview.prestigeLevel}
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    onPress={e => {
                      e.stopPropagation();
                      handleRemoveFriend(friend.friendshipId, friend.displayNames);
                    }}
                    style={[styles.iconButton, { backgroundColor: theme.colors.destructive }]}
                  >
                    <UserMinus size={16} color={theme.colors.background} />
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 16,
  },
  screenTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 16,
    marginTop: 8,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  addFriendContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  input: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
  },
  addButton: {
    width: 80,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 8,
  },
  listItemContent: {
    flex: 1,
    marginRight: 12,
  },
  displayNames: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  gardenStats: {
    flexDirection: 'row',
    gap: 12,
  },
  statText: {
    fontSize: 14,
  },
  requestType: {
    fontSize: 14,
    fontStyle: 'italic',
  },
  requestActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyState: {
    padding: 24,
    borderRadius: 8,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
});
