# Awesome-Life setup!

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app). It uses a [Convex](https://convex.dev)

## Get started

1. You will need to set up Convex (a free instance is fine). Run the following to set up your Convex deployment. Call your project `awesome-life`, and ensure it is a cloud deployment (local will probably also work, but the original project hasn't been tested on it). Ensure you keep the convex instance running while you test the app.

   ```bash
   npx convex dev
   ```

2. In another terminal, install dependencies

   ```bash
   yarn install
   ```

3. Start the app

   ```bash
   yarn start
   ```

In the output, you'll be able to open the app in [Expo Go](https://expo.dev/go), a limited sandbox for quickly reviewing App features. You can download this app on your mobile device and scan the QR code, or launch it in an Android/iOS simulator on your machine (you will have to set this up yourself, however).

## 变更文件清单
- src/navigation/BottomTabNavigator.tsx - 修改Tab配置
- src/navigation/ProfileStackNavigator.tsx - 新增
- src/screens/Profile/ProfileScreen.tsx - 新增
- src/components/ProfileEditModal.tsx - 新增
- src/components/AvatarEditor.tsx - 新增（未复用AvatarCreator）
- src/components/AchievementBadge.tsx - 新增
- src/components/AchievementDetailModal.tsx - 新增（缺少解锁时间）
- src/types/achievements.ts - 新增
- convex/achievements.ts - 新增getAchievementsByCouple query
- convex/friends.ts - 保留未修改
