import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import GuestHomeScreen from '../screens/guest/GuestHomeScreen';
import GuestProgramsScreen from '../screens/guest/GuestProgramsScreen';
import GuestEngageScreen from '../screens/guest/GuestEngageScreen';
import GuestProgramDetailScreen from '../screens/guest/GuestProgramDetailScreen';
import GuestChallengeHubScreen from '../screens/guest/GuestChallengeHubScreen';
import GuestChallengeDayScreen from '../screens/guest/GuestChallengeDayScreen';
import GuestChallengeBonusScreen from '../screens/guest/GuestChallengeBonusScreen';
import GuestChallengeCompleteScreen from '../screens/guest/GuestChallengeCompleteScreen';
import GuestChallengeDoneScreen from '../screens/guest/GuestChallengeDoneScreen';
import GuestDrillScreen from '../screens/guest/GuestDrillScreen';
import GuestStoriesScreen from '../screens/guest/GuestStoriesScreen';
import GuestWomenScreen from '../screens/guest/GuestWomenScreen';
import GuestTabBar from '../components/il/GuestTabBar';
import { useGuestTracking } from '../hooks/useGuestTracking';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function GuestHomeStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="GuestHome" component={GuestHomeScreen} />
      <Stack.Screen name="ChallengeHub" component={GuestChallengeHubScreen} />
      <Stack.Screen name="ChallengeDay" component={GuestChallengeDayScreen} />
      <Stack.Screen name="ChallengeComplete" component={GuestChallengeCompleteScreen} />
      <Stack.Screen name="ChallengeBonus" component={GuestChallengeBonusScreen} />
      <Stack.Screen name="ChallengeDone" component={GuestChallengeDoneScreen} />
    </Stack.Navigator>
  );
}

function GuestTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <GuestTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        // Not frozen: a frozen page is laid out again from scratch on every return, and these three
        // pages are long. Nothing in them updates while hidden, so freezing saved nothing.
        freezeOnBlur: false,
        tabBarStyle: {
          position: 'absolute',
          backgroundColor: 'transparent',
          borderTopWidth: 0,
          elevation: 0,
          shadowOpacity: 0,
        },
        safeAreaInsets: { bottom: 0 },
      }}
    >
      <Tab.Screen name="Home" component={GuestHomeStack} options={{ tabBarLabel: 'Home' }} />
      <Tab.Screen
        name="Programs"
        component={GuestProgramsScreen}
        options={{ tabBarLabel: 'Programs' }}
      />
      <Tab.Screen name="Engage" component={GuestEngageScreen} options={{ tabBarLabel: 'Engage' }} />
    </Tab.Navigator>
  );
}

export default function GuestNavigator() {
  useGuestTracking();
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="GuestTabs" component={GuestTabs} />
      <Stack.Screen name="ProgramDetail" component={GuestProgramDetailScreen} />
      <Stack.Screen name="GuestDrill" component={GuestDrillScreen} />
      <Stack.Screen
        name="AboutIronLady"
        getComponent={() => require('../screens/guest/AboutIronLadyScreen').default}
      />
      <Stack.Screen
        name="IronLadyFilm"
        options={{ animation: 'fade' }}
        getComponent={() => require('../screens/guest/IronLadyFilmScreen').default}
      />
      <Stack.Screen name="GuestMe" getComponent={() => require('../screens/guest/GuestMeScreen').default} />
      <Stack.Screen name="GuestWomen" component={GuestWomenScreen} />
      <Stack.Screen name="GuestStories" component={GuestStoriesScreen} options={{ animation: 'fade' }} />
      <Stack.Screen
        name="EngageMediaList"
        getComponent={() => require('../screens/lep/LepEngageMediaListScreen').default}
      />
      <Stack.Screen
        name="Notifications"
        getComponent={() => require('../screens/notifications/NotificationsScreen').default}
      />
      <Stack.Screen
        name="Watch"
        getComponent={() => require('../screens/program/WatchScreen').default}
      />
    </Stack.Navigator>
  );
}
