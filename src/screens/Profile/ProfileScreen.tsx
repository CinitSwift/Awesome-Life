import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { useTheme } from '@/providers/ThemeProvider';
import { useSafeAreaPadding } from '@/hooks/useSafeAreaPadding';
import { Header, PixelButton } from '@/components/base';
import { api } from '../../../convex/_generated/api';
import { useQuery } from 'convex/react';
import { ProfileEditModal } from '@/components/ProfileEditModal';
import { AchievementBadge, AchievementProgress } from '@/components/AchievementBadge';
import { AchievementDetailModal, AchievementData } from '@/components/AchievementDetailModal';
import { ACHIEVEMENT_TEMPLATES, AchievementTemplate, AchievementType } from '@/types/achievements';
import { AvatarLayers } from '@/components/AvatarEditor';
import { Edit2 } from 'lucide-react-native';

export function ProfileScreen(): React.ReactElement {
  const { theme } = useTheme();
  const safeArea = useSafeAreaPadding();
  
  const currentUser = useQuery(api.users.getCurrentUser);
  const achievements = useQuery(
    api.achievements.getAchievementsByCouple,
    currentUser?.coupleId ? { coupleId: currentUser.coupleId } : 'skip'
  );

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedAchievement, setSelectedAchievement] = useState<AchievementData | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<AchievementTemplate | null>(null);

  const processedAchievements = useMemo(() => {
    if (!achievements) return {};

    const grouped: Record<string, typeof achievements[0]> = {};

    Object.keys(ACHIEVEMENT_TEMPLATES).forEach((key) => {
      const type = key as AchievementType;
      const typeAchievements = achievements
        .filter((a) => a.achievementType === type)
        .sort((a, b) => a.targetValue - b.targetValue);

      if (typeAchievements.length > 0) {
        const active = typeAchievements.find((a) => !a.isCompleted) || typeAchievements[typeAchievements.length - 1];
        grouped[type] = active;
      }
    });

    return grouped;
  }, [achievements]);

  const handleAchievementPress = (template: AchievementTemplate, achievementRaw: any) => {
    setSelectedTemplate(template);
    
    if (achievementRaw) {
      const achievementData: AchievementData = {
        _id: achievementRaw._id,
        progress: achievementRaw.currentProgress,
        target: achievementRaw.targetValue,
        unlockedAt: achievementRaw.isCompleted ? (achievementRaw.completedAt || Date.now()) : null,
        reward: achievementRaw.rewardType ? {
          type: achievementRaw.rewardType as any,
          amount: achievementRaw.rewardData?.amount || 0
        } : undefined
      };
      setSelectedAchievement(achievementData);
    } else {
      setSelectedAchievement({
        progress: 0,
        target: 100,
        unlockedAt: null
      });
    }
    
    setDetailModalVisible(true);
  };

  const renderAvatarPreview = () => {
    if (!currentUser) return null;
    
    const layers = (currentUser.avatarLayers as AvatarLayers) || {
      skinTone: 0,
      hair: 0,
      outfit: 0,
      hat: 0,
    };

    const maxValues = {
      skinTone: 7,
      hair: 9,
      outfit: 4,
      hat: 2,
    };

    return (
      <View style={[styles.avatarPreview, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.avatarEmoji]}>🧑‍🌾</Text>
        <Text style={[styles.previewDetails, { color: theme.colors.textSecondary }]}>
          {`肤色: ${layers.skinTone + 1} | 发型: ${layers.hair + 1} | 服装: ${layers.outfit + 1} | 帽子: ${layers.hat + 1}`}
        </Text>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Header showBackButton={false} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: safeArea.bottom + theme.spacing.xl }
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.screenTitle, { color: theme.colors.text }]}>个人中心</Text>

        <View style={styles.section}>
          <View style={styles.profileHeader}>
            <View style={styles.profileInfo}>
              <Text style={[styles.displayName, { color: theme.colors.text }]}>
                {currentUser?.displayName || '未命名用户'}
              </Text>
              <Text style={[styles.email, { color: theme.colors.textSecondary }]}>
                {currentUser?.email}
              </Text>
            </View>
            <PixelButton
              onPress={() => setEditModalVisible(true)}
              icon={Edit2}
              size="small"
              variant="secondary"
              title="编辑"
            />
          </View>
          
          {renderAvatarPreview()}
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>我们的成就</Text>
          <Text style={[styles.sectionSubtitle, { color: theme.colors.textSecondary }]}>
            记录你们共同成长的点点滴滴
          </Text>
          
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.achievementsList}
          >
            {Object.values(ACHIEVEMENT_TEMPLATES).map((template) => {
              const activeAchievement = processedAchievements[template.id];
              
              const progress: AchievementProgress = activeAchievement ? {
                current: activeAchievement.currentProgress,
                target: activeAchievement.targetValue,
                unlocked: activeAchievement.isCompleted,
              } : {
                current: 0,
                target: 1,
                unlocked: false
              };

              return (
                <View key={template.id} style={styles.badgeWrapper}>
                  <AchievementBadge
                    template={template}
                    achievement={progress}
                    onPress={() => handleAchievementPress(template, activeAchievement)}
                  />
                  <Text 
                    style={[styles.badgeLabel, { color: theme.colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    {template.name}
                  </Text>
                </View>
              );
            })}
          </ScrollView>
        </View>
      </ScrollView>

      {currentUser && (
        <ProfileEditModal
          visible={editModalVisible}
          onClose={() => setEditModalVisible(false)}
          currentUser={currentUser}
        />
      )}

      {selectedTemplate && (
        <AchievementDetailModal
          visible={detailModalVisible}
          onClose={() => setDetailModalVisible(false)}
          achievement={selectedAchievement}
          template={selectedTemplate}
        />
      )}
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
    padding: 16,
  },
  screenTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 24,
    marginTop: 8,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    marginBottom: 16,
  },
  profileHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  profileInfo: {
    flex: 1,
  },
  displayName: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  email: {
    fontSize: 14,
  },
  avatarPreview: {
    width: '100%',
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: {
    fontSize: 64,
    marginBottom: 12,
  },
  previewDetails: {
    fontSize: 14,
    fontWeight: '500',
  },
  achievementsList: {
    gap: 16,
    paddingRight: 16,
  },
  badgeWrapper: {
    alignItems: 'center',
    width: 80,
    gap: 8,
  },
  badgeLabel: {
    fontSize: 12,
    textAlign: 'center',
  },
});
