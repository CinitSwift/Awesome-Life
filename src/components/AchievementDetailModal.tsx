import React from 'react';
import { Modal, StyleSheet, Text, View, Pressable, TouchableOpacity } from 'react-native';
import { BlurView } from 'expo-blur';
import * as Icons from 'lucide-react-native';
import { PixelCard } from './base/PixelCard';
import { AchievementTemplate } from '@/types/achievements';
import { colors } from '@/theme/colors';
import { typography } from '@/theme/typography';
import { useTheme } from '@/providers/ThemeProvider';

// Mapping for reward names as per requirements
const REWARD_NAMES: Record<string, string> = {
  seeds: '种子',
  plants: '植物',
  garden_slot: '花园槽位',
  prestige: '声望',
  unlock: '解锁',
};

// Define Achievement interface based on usage requirements
// Since we couldn't find the global definition, we define what we need here
export interface AchievementData {
  _id?: string;
  progress: number;
  target: number;
  unlockedAt?: number | string | null;
  reward?: {
    type: keyof typeof REWARD_NAMES;
    amount: number;
  };
}

interface AchievementDetailModalProps {
  visible: boolean;
  onClose: () => void;
  achievement?: AchievementData | null;
  template: AchievementTemplate;
}

export const AchievementDetailModal: React.FC<AchievementDetailModalProps> = ({
  visible,
  onClose,
  achievement,
  template,
}) => {
  const { theme } = useTheme();

  // Requirement: If achievement is null, do not render
  if (!achievement) return null;

  const IconComponent = (Icons as any)[template.icon] || Icons.Award;
  const CloseIcon = Icons.X;
  const isUnlocked = !!achievement.unlockedAt;

  const progressText = isUnlocked 
    ? '✓ 已完成' 
    : `${achievement.progress}/${achievement.target}`;

  const renderReward = () => {
    if (!achievement.reward) return null;
    const name = REWARD_NAMES[achievement.reward.type] || achievement.reward.type;
    return `${name} x${achievement.reward.amount}`;
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        
        <View style={styles.centeredView}>
          <PixelCard style={styles.modalContent} padding="large">
            <TouchableOpacity 
              style={styles.closeButton} 
              onPress={onClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <CloseIcon size={24} color={theme.colors.textSecondary} />
            </TouchableOpacity>

            <View style={[styles.iconContainer, { backgroundColor: theme.colors.surfaceVariant }]}>
              <IconComponent 
                size={48} 
                color={isUnlocked ? theme.colors.primary : theme.colors.textSecondary} 
                strokeWidth={1.5}
              />
            </View>

            <Text style={[styles.title, { color: theme.colors.text }]}>
              {template.name}
            </Text>

            <Text style={[styles.description, { color: theme.colors.textSecondary }]}>
              {template.description}
            </Text>

            <View style={[styles.progressContainer, { 
              backgroundColor: isUnlocked ? theme.colors.primary + '20' : theme.colors.surfaceVariant 
            }]}>
              <Text style={[styles.progressText, { 
                color: isUnlocked ? theme.colors.primary : theme.colors.textSecondary,
                fontWeight: isUnlocked ? '700' : '400'
              }]}>
                {progressText}
              </Text>
            </View>

            {achievement.reward && (
              <View style={styles.rewardContainer}>
                <Text style={[styles.rewardLabel, { color: theme.colors.textSecondary }]}>
                  奖励:
                </Text>
                <Text style={[styles.rewardValue, { color: theme.colors.highlight }]}>
                  {renderReward()}
                </Text>
              </View>
            )}
          </PixelCard>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  centeredView: {
    width: '85%',
    maxWidth: 340,
    alignItems: 'center',
  },
  modalContent: {
    width: '100%',
    alignItems: 'center',
    position: 'relative',
  },
  closeButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 1,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    marginTop: 8,
  },
  title: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    textAlign: 'center',
    marginBottom: 8,
  },
  description: {
    fontSize: typography.fontSize.sm,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: typography.lineHeight.normal,
  },
  progressContainer: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  progressText: {
    fontSize: typography.fontSize.sm,
  },
  rewardContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  rewardLabel: {
    fontSize: typography.fontSize.sm,
    marginRight: 6,
  },
  rewardValue: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
  },
});
