import { CalendarScreen } from '@/screens/Schedule/CalendarScreen';
import { ScheduleScreen } from '@/screens/Schedule/ScheduleScreen';
import { WeeklyTimetableScreen } from '@/screens/Schedule/WeeklyTimetableScreen';
import { createStackNavigator } from '@react-navigation/stack';
import React from 'react';

export type ScheduleStackParamList = {
  ScheduleMain: undefined;
  WeeklyTimetable: undefined;
  Calendar: undefined;
  CategoryManagement: undefined;
};

const Stack = createStackNavigator<ScheduleStackParamList>();

/**
 * Stack navigator for the Schedule section of the app.
 * Contains the main schedule screen and weekly timetable screen.
 */
export function ScheduleStackNavigator(): React.ReactElement {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: true,
      }}
    >
      <Stack.Screen
        name="ScheduleMain"
        component={ScheduleScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="WeeklyTimetable"
        component={WeeklyTimetableScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="Calendar"
        component={CalendarScreen}
        options={{
          headerShown: false,
        }}
      />
    </Stack.Navigator>
  );
}
