// src/navigation/BottomTabNavigator.tsx
import { DashboardStackNavigator } from '@/navigation/DashboardStackNavigator';
import { GardenStackNavigator } from '@/navigation/GardenStackNavigator';
import { TrackingStackNavigator } from '@/navigation/TrackingStackNavigator';
import { ScheduleStackNavigator } from '@/navigation/ScheduleStackNavigator';
import { ProfileStackNavigator } from '@/navigation/ProfileStackNavigator';
import { useTheme } from '@/providers/ThemeProvider';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Home, Calendar, List, TreePine, User } from 'lucide-react-native';
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';

const Tab = createBottomTabNavigator();

/**
 * Custom tab bar button component with conditional label display.
 */
interface TabBarIconProps {
  focused: boolean;
  color: string;
  size: number;
  icon: React.ComponentType<{ color: string; size: number; strokeWidth: number }>;
  label: string;
}

function TabBarIcon({ focused, color, size, icon: Icon }: TabBarIconProps) {
  return (
    <View style={styles.tabIconContainer}>
      <Icon color={color} size={size} strokeWidth={focused ? 2.5 : 2} />
    </View>
  );
}

/**
 * Bottom tab navigator for the main app screens.
 */
export function BottomTabNavigator(): React.ReactElement {
  const { theme } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
          borderTopWidth: 1,
          height: Platform.OS === 'ios' ? 88 : 70,
          paddingBottom: Platform.OS === 'ios' ? 24 : 8,
          paddingTop: 8,
          elevation: 8,
          shadowColor: '#000',
          shadowOffset: {
            width: 0,
            height: -2,
          },
          shadowOpacity: 0.1,
          shadowRadius: 3,
        },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textSecondary,
        tabBarItemStyle: {
          paddingVertical: 4,
        },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardStackNavigator}
        options={{
          tabBarLabel: () => null,
          tabBarIcon: ({ color, size, focused }) => (
            <TabBarIcon focused={focused} color={color} size={24} icon={Home} label="Home" />
          ),
        }}
      />
      <Tab.Screen
        name="Garden"
        component={GardenStackNavigator}
        options={{
          tabBarLabel: () => null,
          tabBarIcon: ({ color, size, focused }) => (
            <TabBarIcon focused={focused} color={color} size={24} icon={TreePine} label="Garden" />
          ),
        }}
      />
      <Tab.Screen
        name="Schedule"
        component={ScheduleStackNavigator}
        options={{
          tabBarLabel: () => null,
          tabBarIcon: ({ color, size, focused }) => (
            <TabBarIcon
              focused={focused}
              color={color}
              size={24}
              icon={Calendar}
              label="Schedule"
            />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileStackNavigator}
        options={{
          tabBarLabel: () => null,
          tabBarIcon: ({ color, size, focused }) => (
            <TabBarIcon focused={focused} color={color} size={24} icon={User} label="Profile" />
          ),
        }}
      />
      <Tab.Screen
        name="Tracking"
        component={TrackingStackNavigator}
        options={{
          tabBarLabel: () => null,
          tabBarIcon: ({ color, size, focused }) => (
            <TabBarIcon focused={focused} color={color} size={24} icon={List} label="Tracking" />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
});
