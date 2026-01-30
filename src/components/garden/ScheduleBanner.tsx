import { useTheme } from '@/providers/ThemeProvider';
import { Calendar, Clock, Sparkles } from 'lucide-react-native';
import React from 'react';
import { Animated, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

/**
 * @interface Event
 * @prop {string} id - Unique identifier for the event
 * @prop {string} title - Title of the event
 * @prop {string} time - Time of the event (e.g., "2:30 PM")
 * @prop {string[]} ownerAvatars - Array of avatar image URIs for the owners
 * @prop {boolean} isShared - Whether this is a shared event
 */
interface Event {
  id: string;
  title: string;
  time: string;
  ownerAvatars: string[];
  isShared: boolean;
}

/**
 * @interface ScheduleBannerProps
 * @prop {Event | null} nextUserEvent - The next event for the current user
 * @prop {Event | null} nextPartnerEvent - The next event for the partner (if coupled)
 * @prop {() => void} onEventPress - Function to call when an event is tapped
 * @prop {boolean} hasPartner - Whether the user has a linked partner
 */
interface ScheduleBannerProps {
  nextUserEvent: Event | null;
  nextPartnerEvent: Event | null;
  onEventPress: () => void;
  hasPartner: boolean;
}

/**
 * Displays upcoming events in an attractive banner format.
 * Shows user's next event and partner's next personal event if applicable.
 * @param {ScheduleBannerProps} props - The props for the component
 * @returns {React.ReactElement} A schedule banner showing upcoming events
 */
export const ScheduleBanner: React.FC<ScheduleBannerProps> = ({
  nextUserEvent,
  nextPartnerEvent,
  onEventPress,
  hasPartner,
}) => {
  const { theme } = useTheme();
  const pulseAnimation = React.useRef(new Animated.Value(1)).current;

  // Pulse animation for events
  React.useEffect(() => {
    const createPulse = () => {
      Animated.sequence([
        Animated.timing(pulseAnimation, {
          toValue: 1.05,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnimation, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]).start(() => createPulse());
    };
    createPulse();
  }, [pulseAnimation]);

  const renderEvent = (event: Event | null, isPrimary: boolean = true) => {
    if (!event) {
      return isPrimary ? (
        <View style={[styles.emptyState, { backgroundColor: theme.colors.surfaceVariant }]}>
          <Sparkles color={theme.colors.primary} size={24} />
          <Text style={[styles.emptyStateText, { color: theme.colors.text }]}>
            No more events today
          </Text>
          <Text style={[styles.emptyStateSubtext, { color: theme.colors.textSecondary }]}>
            Time to relax! 🌿
          </Text>
        </View>
      ) : null;
    }

    return (
      <Animated.View
        style={[
          isPrimary ? styles.primaryEvent : styles.secondaryEvent,
          { transform: isPrimary ? [{ scale: pulseAnimation }] : [] },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.eventCard,
            {
              backgroundColor: isPrimary ? theme.colors.primary : theme.colors.surface,
              borderColor: isPrimary ? theme.colors.primaryVariant : theme.colors.border,
            },
          ]}
          onPress={onEventPress}
          activeOpacity={0.8}
        >
          <View style={styles.eventContent}>
            <View style={styles.eventHeader}>
              <View style={styles.timeContainer}>
                <Clock
                  color={isPrimary ? theme.colors.background : theme.colors.primary}
                  size={16}
                />
                <Text
                  style={[
                    styles.eventTime,
                    { color: isPrimary ? theme.colors.background : theme.colors.primary },
                  ]}
                >
                  {event.time}
                </Text>
              </View>
              {event.isShared && (
                <View style={[styles.sharedBadge, { backgroundColor: theme.colors.accent + '20' }]}>
                  <Text style={[styles.sharedBadgeText, { color: theme.colors.accent }]}>
                    Shared
                  </Text>
                </View>
              )}
            </View>
            <Text
              style={[
                styles.eventTitle,
                { color: isPrimary ? theme.colors.background : theme.colors.text },
              ]}
              numberOfLines={1}
            >
              {event.title}
            </Text>
            <View style={styles.avatarsContainer}>
              {event.ownerAvatars.map((avatar, index) => (
                <View
                  key={index}
                  style={[styles.avatarWrapper, { marginLeft: index > 0 ? -8 : 0 }]}
                >
                  {avatar ? (
                    <Image source={{ uri: avatar }} style={styles.avatar} />
                  ) : (
                    <View
                      style={[
                        styles.avatarPlaceholder,
                        { backgroundColor: theme.colors.primary + '40' },
                      ]}
                    >
                      <Text style={[styles.avatarEmoji]}>🧑</Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          </View>
          <Calendar
            color={isPrimary ? theme.colors.background : theme.colors.textSecondary}
            size={20}
          />
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <View style={styles.container}>
      {renderEvent(nextUserEvent, true)}
      {hasPartner && nextPartnerEvent && renderEvent(nextPartnerEvent, false)}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 8,
    gap: 8,
  },
  primaryEvent: {
    // Primary event gets the pulse animation
  },
  secondaryEvent: {
    opacity: 0.9,
  },
  eventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    elevation: 3,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  eventContent: {
    flex: 1,
    marginRight: 12,
  },
  eventHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  eventTime: {
    fontSize: 14,
    fontWeight: '600',
  },
  sharedBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  sharedBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  avatarsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarWrapper: {
    width: 24,
    height: 24,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'white',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  avatarPlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: {
    fontSize: 14,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    marginTop: 4,
  },
});
