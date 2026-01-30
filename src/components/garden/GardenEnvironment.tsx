import { useTheme } from '@/providers/ThemeProvider';
import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, StyleSheet, View } from 'react-native';

/**
 * @interface GardenEnvironmentProps
 * @prop {boolean} isDaytime - Whether it's currently daytime (affects visual style)
 */
interface GardenEnvironmentProps {
  isDaytime?: boolean;
}

/**
 * Creates ambient background effects for the garden screen.
 * Includes animated clouds, floating particles, and atmospheric elements.
 * @param {GardenEnvironmentProps} props - The props for the component
 * @returns {React.ReactElement} Background environment with ambient animations
 */
export const GardenEnvironment: React.FC<GardenEnvironmentProps> = ({ isDaytime = true }) => {
  const { theme } = useTheme();
  const screenWidth = Dimensions.get('window').width;

  // Animation values for clouds
  const cloud1Animation = useRef(new Animated.Value(-100)).current;
  const cloud2Animation = useRef(new Animated.Value(-150)).current;
  const cloud3Animation = useRef(new Animated.Value(-120)).current;

  // Animation values for floating particles (like pollen or fireflies)
  const particleAnimations = useRef(
    Array.from({ length: 6 }, () => ({
      x: new Animated.Value(0),
      y: new Animated.Value(0),
      opacity: new Animated.Value(0),
    }))
  ).current;

  // Start cloud animations
  useEffect(() => {
    const animateCloud = (animation: Animated.Value, duration: number, delay: number) => {
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(animation, {
            toValue: screenWidth + 100,
            duration,
            useNativeDriver: true,
          }),
          Animated.timing(animation, {
            toValue: -100,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      ).start();
    };

    animateCloud(cloud1Animation, 30000, 0);
    animateCloud(cloud2Animation, 40000, 5000);
    animateCloud(cloud3Animation, 35000, 10000);
  }, [cloud1Animation, cloud2Animation, cloud3Animation, screenWidth]);

  // Start particle animations
  useEffect(() => {
    particleAnimations.forEach((particle, index) => {
      const animateParticle = () => {
        // Random starting position
        particle.x.setValue(Math.random() * screenWidth);
        particle.y.setValue(Math.random() * 300 + 100);

        Animated.parallel([
          // Floating movement
          Animated.loop(
            Animated.sequence([
              Animated.timing(particle.x, {
                toValue: Math.random() * 40 - 20,
                duration: 3000 + Math.random() * 2000,
                useNativeDriver: true,
              }),
              Animated.timing(particle.x, {
                toValue: 0,
                duration: 3000 + Math.random() * 2000,
                useNativeDriver: true,
              }),
            ])
          ),
          // Vertical bobbing
          Animated.loop(
            Animated.sequence([
              Animated.timing(particle.y, {
                toValue: -30,
                duration: 4000 + Math.random() * 2000,
                useNativeDriver: true,
              }),
              Animated.timing(particle.y, {
                toValue: 0,
                duration: 4000 + Math.random() * 2000,
                useNativeDriver: true,
              }),
            ])
          ),
          // Fade in and out
          Animated.loop(
            Animated.sequence([
              Animated.timing(particle.opacity, {
                toValue: 0.6,
                duration: 2000,
                useNativeDriver: true,
              }),
              Animated.timing(particle.opacity, {
                toValue: 0.2,
                duration: 2000,
                useNativeDriver: true,
              }),
            ])
          ),
        ]).start();
      };

      // Start with delay for staggered effect
      setTimeout(animateParticle, index * 500);
    });
  }, [particleAnimations, screenWidth]);

  const renderCloud = (animation: Animated.Value, style: any) => (
    <Animated.View
      style={[
        styles.cloud,
        style,
        {
          transform: [{ translateX: animation }],
          backgroundColor: isDaytime ? '#FFFFFF90' : '#44444440',
        },
      ]}
    >
      <View style={[styles.cloudPuff, styles.cloudPuff1]} />
      <View style={[styles.cloudPuff, styles.cloudPuff2]} />
      <View style={[styles.cloudPuff, styles.cloudPuff3]} />
    </Animated.View>
  );

  const renderParticle = (particle: any, index: number) => (
    <Animated.View
      key={`particle-${index}`}
      style={[
        styles.particle,
        {
          opacity: particle.opacity,
          transform: [{ translateX: particle.x }, { translateY: particle.y }],
          backgroundColor: isDaytime ? theme.colors.highlight : '#FFE4B5',
        },
      ]}
    />
  );

  return (
    <View style={styles.container} pointerEvents="none">
      {/* Sky gradient */}
      <View
        style={[
          styles.skyGradient,
          {
            backgroundColor: isDaytime ? '#87CEEB20' : '#19197020',
          },
        ]}
      />

      {/* Clouds */}
      <View style={styles.cloudsContainer}>
        {renderCloud(cloud1Animation, { top: 20 })}
        {renderCloud(cloud2Animation, { top: 80 })}
        {renderCloud(cloud3Animation, { top: 140 })}
      </View>

      {/* Floating particles */}
      <View style={styles.particlesContainer}>
        {particleAnimations.map((particle, index) => renderParticle(particle, index))}
      </View>

      {/* Ground decoration */}
      <View style={styles.groundDecoration}>
        <View
          style={[
            styles.grass,
            {
              backgroundColor: theme.colors.primary + '20',
            },
          ]}
        />
        <View style={styles.flowersContainer}>
          {Array.from({ length: 5 }).map((_, i) => (
            <View
              key={`flower-${i}`}
              style={[
                styles.flower,
                {
                  left: `${20 + i * 15}%`,
                  backgroundColor: theme.colors.accent,
                },
              ]}
            />
          ))}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: -1,
  },
  skyGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '40%',
    opacity: 0.3,
  },
  cloudsContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 200,
  },
  cloud: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
  },
  cloudPuff: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'inherit',
    marginHorizontal: -10,
  },
  cloudPuff1: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  cloudPuff2: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginTop: -10,
  },
  cloudPuff3: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
  },
  particlesContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  particle: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  groundDecoration: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 100,
  },
  grass: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 40,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  flowersContainer: {
    position: 'absolute',
    bottom: 30,
    left: 0,
    right: 0,
    height: 20,
  },
  flower: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
