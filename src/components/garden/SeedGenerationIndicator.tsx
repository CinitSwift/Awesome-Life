import { useTheme } from '@/providers/ThemeProvider';
import { TrendingUp } from 'lucide-react-native';
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

/**
 * @interface SeedGenerationIndicatorProps
 * @prop {number} seedRate - Seeds generated per hour
 * @prop {number} totalSeeds - Current total seed count
 * @prop {number} bonusMultiplier - Prestige bonus multiplier (e.g., 1.1 for 10% bonus)
 */
interface SeedGenerationIndicatorProps {
  seedRate: number;
  totalSeeds: number;
  bonusMultiplier?: number;
}

/**
 * Displays current seed generation rate with animated visual feedback.
 * Shows seeds per hour and any active bonuses.
 * @param {SeedGenerationIndicatorProps} props - The props for the component
 * @returns {React.ReactElement} An animated seed generation indicator
 */
export const SeedGenerationIndicator: React.FC<SeedGenerationIndicatorProps> = ({
  seedRate,
  totalSeeds,
  bonusMultiplier = 1,
}) => {
  const { theme } = useTheme();
  const pulseAnimation = useRef(new Animated.Value(1)).current;
  const glowAnimation = useRef(new Animated.Value(0)).current;
  const counterAnimation = useRef(new Animated.Value(0)).current;

  // Pulse animation for the seed icon
  useEffect(() => {
    const createPulse = () => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnimation, {
            toValue: 1.2,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnimation, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      ).start();
    };
    createPulse();
  }, [pulseAnimation]);

  // Glow animation for bonus indicator
  useEffect(() => {
    if (bonusMultiplier > 1) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnimation, {
            toValue: 1,
            duration: 1500,
            useNativeDriver: true,
          }),
          Animated.timing(glowAnimation, {
            toValue: 0.3,
            duration: 1500,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [glowAnimation, bonusMultiplier]);

  // Counter animation when seeds change
  useEffect(() => {
    Animated.timing(counterAnimation, {
      toValue: totalSeeds,
      duration: 500,
      useNativeDriver: false,
    }).start();
  }, [counterAnimation, totalSeeds]);

  const hasBonus = bonusMultiplier > 1;
  const bonusPercentage = Math.round((bonusMultiplier - 1) * 100);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.content}>
        {/* Seed Rate Display */}
        <View style={styles.rateSection}>
          <Animated.View
            style={[styles.seedIconContainer, { transform: [{ scale: pulseAnimation }] }]}
          >
            <Text style={styles.seedEmoji}>🌱</Text>
          </Animated.View>
          <View style={styles.rateInfo}>
            <View style={styles.rateRow}>
              <TrendingUp color={theme.colors.primary} size={16} />
              <Text style={[styles.rateText, { color: theme.colors.text }]}>
                {seedRate.toFixed(1)}/hour
              </Text>
            </View>
            {hasBonus && (
              <Animated.View
                style={[
                  styles.bonusBadge,
                  {
                    backgroundColor: theme.colors.accent,
                    opacity: glowAnimation,
                  },
                ]}
              >
                <Text style={[styles.bonusText, { color: theme.colors.background }]}>
                  +{bonusPercentage}% bonus
                </Text>
              </Animated.View>
            )}
          </View>
        </View>

        {/* Divider */}
        <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

        {/* Total Seeds Display */}
        <View style={styles.totalSection}>
          <Text style={[styles.totalLabel, { color: theme.colors.textSecondary }]}>
            Total Seeds
          </Text>
          <Animated.Text style={[styles.totalValue, { color: theme.colors.primary }]}>
            {Math.round(totalSeeds)}
          </Animated.Text>
        </View>
      </View>

      {/* Animated particles for visual interest */}
      {Array.from({ length: 3 }).map((_, index) => (
        <FloatingParticle key={index} delay={index * 1000} />
      ))}
    </View>
  );
};

/**
 * Floating particle component for ambient animation
 */
const FloatingParticle: React.FC<{ delay: number }> = ({ delay }) => {
  const { theme } = useTheme();
  const animation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animate = () => {
      animation.setValue(0);
      Animated.sequence([
        Animated.delay(delay),
        Animated.loop(
          Animated.sequence([
            Animated.timing(animation, {
              toValue: 1,
              duration: 3000,
              useNativeDriver: true,
            }),
            Animated.timing(animation, {
              toValue: 0,
              duration: 0,
              useNativeDriver: true,
            }),
          ])
        ),
      ]).start();
    };
    animate();
  }, [animation, delay]);

  const translateY = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -30],
  });

  const opacity = animation.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, 1, 0],
  });

  return (
    <Animated.View
      style={[
        styles.particle,
        {
          backgroundColor: theme.colors.primary,
          opacity,
          transform: [{ translateY }],
          left: `${30 + Math.random() * 40}%`,
        },
      ]}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 16,
    elevation: 3,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    overflow: 'hidden',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  rateSection: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  seedIconContainer: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seedEmoji: {
    fontSize: 32,
  },
  rateInfo: {
    flex: 1,
  },
  rateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rateText: {
    fontSize: 16,
    fontWeight: '600',
  },
  bonusBadge: {
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  bonusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  divider: {
    width: 1,
    height: 40,
    marginHorizontal: 16,
  },
  totalSection: {
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 12,
    marginBottom: 2,
  },
  totalValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  particle: {
    position: 'absolute',
    bottom: 0,
    width: 4,
    height: 4,
    borderRadius: 2,
  },
});
