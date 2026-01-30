import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useTheme } from '@/providers/ThemeProvider';
import { useSafeAreaPadding } from '@/hooks/useSafeAreaPadding';
import { Header, HeaderIconButton, HeaderActionGroup } from '@/components/base';
import { SeedGenerationIndicator } from '@/components/garden';
import { TodaysTasks } from '@/components/dashboard';
import { useQuery } from 'convex/react';
import { api } from '@convex/_generated/api';
import { Bell } from 'lucide-react-native';

/**
 * Dashboard screen - Main hub showing today's overview.
 * Displays today's tasks, seed generation, and quick actions.
 * @returns {React.ReactElement} The dashboard screen component
 */
export function DashboardScreen(): React.ReactElement {
  const { theme } = useTheme();
  const safeArea = useSafeAreaPadding();

  // Queries
  const currentCouple = useQuery(api.couples.getCurrentCouple);
  const userProfile = useQuery(api.users.getCurrentUser);
  const todaysAgenda = useQuery(api.events.getTodaysAgenda);

  // Calculate total seed generation rate
  const calculateSeedRate = () => {
    if (!currentCouple?.gardenGrid) return 0;

    let totalRate = 0;
    currentCouple.gardenGrid.forEach(cell => {
      if (cell && typeof cell === 'object' && 'plantId' in cell) {
        // Note: We'd need to fetch plant details to get rarity
        // For now, using a default rate
        const baseRate = 1; // Default rate per plant
        const levelMultiplier = cell.level || 1;
        totalRate += baseRate * levelMultiplier;
      }
    });
    return totalRate * (1 + (currentCouple?.prestigeBonus || 0));
  };

  const seedRate = calculateSeedRate();

  // Determine user's role in the couple
  const userRole = useMemo(() => {
    if (!userProfile || !currentCouple) return undefined;
    return currentCouple.partnerAId === userProfile._id ? 'partnerA' : 'partnerB';
  }, [userProfile, currentCouple]);

  // Filter today's incomplete events
  const incompleteEvents = useMemo(() => {
    if (!todaysAgenda || !userRole) return [];

    return todaysAgenda
      .filter(event => {
        // Show only user's own events + shared events
        const isUserEvent = event.owners === userRole || event.owners === 'both';
        const isIncomplete = event.status !== 'completed';
        return isUserEvent && isIncomplete;
      })
      .sort((a, b) => a.startDateTime - b.startDateTime);
  }, [todaysAgenda, userRole]);

  // Get next upcoming event
  const nextEvent = useMemo(() => {
    if (!incompleteEvents.length) return null;
    const now = Date.now();
    return incompleteEvents.find(event => event.startDateTime > now) || incompleteEvents[0];
  }, [incompleteEvents]);

  // Loading state
  if (!currentCouple || !userProfile) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Header showBackButton={false} seedCount={0} bloomCount={0} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
            Loading your dashboard...
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Header
        showBackButton={false}
        seedCount={currentCouple.seeds || 0}
        bloomCount={currentCouple.blooms || 0}
        rightAction={
          <HeaderActionGroup>
            <HeaderIconButton
              icon={Bell}
              onPress={() => {
                /* TODO: Add notifications */
              }}
              accessibilityLabel="Notifications"
            />
          </HeaderActionGroup>
        }
      />

      <View style={[styles.content, { paddingBottom: safeArea.bottom }]}>
        {/* Welcome Section */}
        <View style={styles.welcomeSection}>
          <Text style={[styles.welcomeText, { color: theme.colors.text }]}>
            Welcome back, {userProfile.displayName}!
          </Text>
          <Text style={[styles.dateText, { color: theme.colors.textSecondary }]}>
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </Text>
        </View>

        {/* Seed Generation */}
        <View style={{ marginHorizontal: -20 }}>
          <SeedGenerationIndicator
            seedRate={seedRate}
            totalSeeds={currentCouple.seeds || 0}
            bonusMultiplier={1 + (currentCouple.prestigeBonus || 0)}
          />
        </View>

        {/* Today's Overview */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Today&apos;s Overview
          </Text>

          {/* Tasks Summary */}
          <View style={[styles.overviewCard, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.cardTitle, { color: theme.colors.text }]}>📋 Tasks</Text>
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                  {incompleteEvents.length}
                </Text>
                <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                  Remaining
                </Text>
              </View>
              <View style={[styles.statDivider, { backgroundColor: theme.colors.border }]} />
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: theme.colors.accent }]}>
                  {todaysAgenda?.filter(e => e.status === 'completed').length || 0}
                </Text>
                <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                  Completed
                </Text>
              </View>
            </View>
          </View>

          {/* Next Event */}
          {nextEvent && (
            <View style={[styles.overviewCard, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.cardTitle, { color: theme.colors.text }]}>⏰ Next Event</Text>
              <Text style={[styles.eventTitle, { color: theme.colors.text }]}>
                {nextEvent.title}
              </Text>
              <Text style={[styles.eventTime, { color: theme.colors.textSecondary }]}>
                {new Date(nextEvent.startDateTime).toLocaleTimeString('en-US', {
                  hour: 'numeric',
                  minute: '2-digit',
                })}
              </Text>
            </View>
          )}
        </View>

        {/* Today's Tasks */}
        <View style={[styles.section, styles.tasksSection]}>
          <TodaysTasks userRole={userRole} style={{ flex: 1 }} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    textAlign: 'center',
  },
  welcomeSection: {
    paddingTop: 16,
    paddingBottom: 8,
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  dateText: {
    fontSize: 14,
  },
  section: {
    marginBottom: 12,
  },
  tasksSection: {
    flex: 1,
    marginBottom: 0,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  overviewCard: {
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    elevation: 2,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 32,
    fontWeight: '700',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
  },
  statDivider: {
    width: 1,
    height: 40,
    marginHorizontal: 16,
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  eventTime: {
    fontSize: 14,
  },
});
