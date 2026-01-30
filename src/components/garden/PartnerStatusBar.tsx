import { useTheme } from '@/providers/ThemeProvider';
import { ChevronDown, ChevronUp, Users } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Animated,
  LayoutAnimation,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
  View,
} from 'react-native';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

/**
 * @interface RecentActivity
 * @prop {string} id - Unique identifier for the activity
 * @prop {string} activity - Description of the activity
 * @prop {string} time - Time when the activity occurred
 * @prop {'task' | 'goal' | 'plant'} type - Type of activity
 */
interface RecentActivity {
  id: string;
  activity: string;
  time: string;
  type: 'task' | 'list' | 'plant';
}

/**
 * @interface PartnerStatusBarProps
 * @prop {string | null} partnerName - Name of the partner, null if no partner
 * @prop {RecentActivity[]} recentActivities - List of recent partner activities
 * @prop {() => void} onLinkPartner - Function to call when linking a partner
 */
interface PartnerStatusBarProps {
  partnerName: string | null;
  recentActivities: RecentActivity[];
  onLinkPartner: () => void;
}

/**
 * Displays partner status and recent activities with an expandable view.
 * Shows a link button for solo users or partner activities for coupled users.
 * @param {PartnerStatusBarProps} props - The props for the component
 * @returns {React.ReactElement} A partner status bar with expandable activity list
 */
export const PartnerStatusBar: React.FC<PartnerStatusBarProps> = ({
  partnerName,
  recentActivities,
  onLinkPartner,
}) => {
  const { theme } = useTheme();
  const [isExpanded, setIsExpanded] = useState(false);
  const [animation] = useState(new Animated.Value(0));

  const toggleExpanded = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsExpanded(!isExpanded);

    Animated.timing(animation, {
      toValue: isExpanded ? 0 : 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  // No partner - show link button
  if (!partnerName) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
        <TouchableOpacity
          style={[styles.linkButton, { backgroundColor: theme.colors.primary }]}
          onPress={onLinkPartner}
          activeOpacity={0.8}
        >
          <Users color={theme.colors.background} size={20} strokeWidth={2} />
          <Text style={[styles.linkButtonText, { color: theme.colors.background }]}>
            Link with Partner
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Has partner - show activities
  const latestActivity = recentActivities[0];
  const iconRotation = animation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <TouchableOpacity style={styles.headerContainer} onPress={toggleExpanded} activeOpacity={0.7}>
        <View style={styles.headerContent}>
          <Text style={[styles.partnerName, { color: theme.colors.primary }]}>{partnerName}</Text>
          {latestActivity && (
            <Text style={[styles.latestActivity, { color: theme.colors.textSecondary }]}>
              {latestActivity.time} - {latestActivity.activity}
            </Text>
          )}
        </View>
        <Animated.View style={{ transform: [{ rotate: iconRotation }] }}>
          {isExpanded ? (
            <ChevronUp color={theme.colors.textSecondary} size={20} />
          ) : (
            <ChevronDown color={theme.colors.textSecondary} size={20} />
          )}
        </Animated.View>
      </TouchableOpacity>

      {isExpanded && (
        <View style={[styles.expandedContent, { borderTopColor: theme.colors.border }]}>
          {recentActivities.length === 0 ? (
            <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
              No recent activities
            </Text>
          ) : (
            recentActivities.slice(1).map(activity => (
              <View key={activity.id} style={styles.activityItem}>
                <View
                  style={[
                    styles.activityDot,
                    {
                      backgroundColor:
                        activity.type === 'task'
                          ? theme.colors.primary
                          : activity.type === 'list'
                            ? theme.colors.accent
                            : theme.colors.highlight,
                    },
                  ]}
                />
                <Text style={[styles.activityTime, { color: theme.colors.textSecondary }]}>
                  {activity.time}
                </Text>
                <Text style={[styles.activityText, { color: theme.colors.text }]} numberOfLines={1}>
                  {activity.activity}
                </Text>
              </View>
            ))
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 12,
    elevation: 2,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    gap: 8,
    borderRadius: 12,
  },
  linkButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  headerContent: {
    flex: 1,
    marginRight: 8,
  },
  partnerName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  latestActivity: {
    fontSize: 12,
  },
  expandedContent: {
    borderTopWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    gap: 8,
  },
  activityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  activityTime: {
    fontSize: 11,
    width: 45,
  },
  activityText: {
    fontSize: 12,
    flex: 1,
  },
  emptyText: {
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 8,
  },
});
