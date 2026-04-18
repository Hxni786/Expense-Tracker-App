/**
 * @fileoverview App.js – Root component.
 */

import 'react-native-gesture-handler';
import React from 'react';
import { Platform } from 'react-native';

// Polyfills for browser compatibility
if (Platform.OS === 'web') {
  window.global = window;
}

import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator }           from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator }         from '@react-navigation/native-stack';
import { GestureHandlerRootView }             from 'react-native-gesture-handler';
import { SafeAreaProvider }                   from 'react-native-safe-area-context';

import { ExpenseProvider } from './context/ExpenseContext';
import HomeScreen          from './components/HomeScreen';
import ReportsScreen       from './components/ReportsScreen';
import AddExpenseScreen    from './components/AddExpenseScreen';
import ExpenseDetailScreen from './components/ExpenseDetailScreen';
import BudgetScreen        from './components/BudgetScreen';
import { COLORS, FONTS }   from './constants/theme';

const Tab   = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const NAV_THEME = {
  ...DefaultTheme,
  dark: true,
  colors: {
    ...DefaultTheme.colors,
    background:   COLORS.bg,
    card:         COLORS.bgCard,
    text:         COLORS.textPrimary,
    border:       COLORS.border,
    notification: COLORS.primary,
    primary:      COLORS.primary,
  },
};

function TabIcon({ emoji, focused }) {
  const { Text } = require('react-native');
  return (
    <Text style={{ fontSize: focused ? 22 : 20, opacity: focused ? 1 : 0.5 }}>
      {emoji}
    </Text>
  );
}

function HomeTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor:    COLORS.bgCard,
          borderTopColor:     COLORS.border,
          borderTopWidth:     1,
          paddingBottom:      8,
          paddingTop:         6,
          height:             62,
        },
        tabBarActiveTintColor:   COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarLabelStyle: {
          ...FONTS.labelSmall,
          marginTop: 0,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ focused }) => <TabIcon emoji="🏠" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Reports"
        component={ReportsScreen}
        options={{
          tabBarLabel: 'Reports',
          tabBarIcon: ({ focused }) => <TabIcon emoji="📊" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Budget"
        component={BudgetScreen}
        options={{
          tabBarLabel: 'Budget',
          tabBarIcon: ({ focused }) => <TabIcon emoji="🎯" focused={focused} />,
        }}
      />
    </Tab.Navigator>
  );
}

const COMMON_HEADER_OPTS = {
  headerStyle:      { backgroundColor: COLORS.bgCard },
  headerTintColor:  COLORS.primary,
  headerTitleStyle: { ...FONTS.titleMedium, color: COLORS.textPrimary },
  headerBackTitle:  'Back',
  headerShadowVisible: false,
};

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1, minHeight: Platform.OS === 'web' ? '100vh' : 'auto' }}>
      <SafeAreaProvider>
        <ExpenseProvider>
          <NavigationContainer theme={NAV_THEME}>
            <StatusBar style="light" />

            <Stack.Navigator screenOptions={COMMON_HEADER_OPTS}>
              <Stack.Screen
                name="MainTabs"
                component={HomeTabs}
                options={{ headerShown: false }}
              />
              <Stack.Screen
                name="AddExpense"
                component={AddExpenseScreen}
                options={({ route }) => ({
                  title: route.params?.expense ? 'Edit Expense' : 'Add Expense',
                })}
              />
              <Stack.Screen
                name="ExpenseDetail"
                component={ExpenseDetailScreen}
                options={{ title: 'Expense Detail' }}
              />
            </Stack.Navigator>
          </NavigationContainer>
        </ExpenseProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
