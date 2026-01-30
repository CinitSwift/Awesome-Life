import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Flower2, CheckSquare, Sprout, Award, Calendar, Palmtree, Dumbbell, LucideIcon } from 'lucide-react-native';
import { AchievementTemplate } from '@/types/achievements';

export interface AchievementProgress {
  current: number;
  target: number;
  unlocked: boolean;
}

interface AchievementBadgeProps {
  achievement: AchievementProgress;
  template: AchievementTemplate;
  onPress?: () => void;
}

const ICONS: Record<string, LucideIcon> = {
  Flower2,
  CheckSquare,
  Sprout,
  Award,
  Calendar,
  Palmtree,
  Dumbbell,
};

export const AchievementBadge: React.FC<AchievementBadgeProps> = ({
  achievement,
  template,
  onPress,
}) => {
  const { unlocked, current, target } = achievement;
  const progressPercent = target > 0 ? Math.min(Math.max(current / target, 0), 1) : 0;
  
  const IconComponent = ICONS[template.icon] || Award;

  return (
    <TouchableOpacity 
      style={[
        styles.container, 
        unlocked ? styles.unlockedBackground : styles.lockedBackground
      ]} 
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={styles.content}>
        {unlocked ? (
          <IconComponent color="#FFF" size={32} strokeWidth={2.5} />
        ) : (
          <Text style={styles.lockedText}>?</Text>
        )}
      </View>
      
      <View style={styles.progressBarContainer}>
        <View 
          style={[
            styles.progressBarFill, 
            { width: `${progressPercent * 100}%` },
            unlocked && styles.progressBarComplete
          ]} 
        />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    width: 80,
    height: 80,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  unlockedBackground: {
    backgroundColor: '#FFB800',
  },
  lockedBackground: {
    backgroundColor: '#E5E7EB',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
    width: '100%',
  },
  lockedText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#9CA3AF',
  },
  progressBarContainer: {
    height: 6,
    width: '100%',
    backgroundColor: 'rgba(0,0,0,0.1)',
    position: 'absolute',
    bottom: 0,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#10B981',
  },
  progressBarComplete: {
    backgroundColor: '#FFF',
    opacity: 0.8,
  },
});
