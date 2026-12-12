import React from 'react';
import { FREEZE_HIDDEN_SCREENS } from '../utils/freezeHidden';
import { returnToOriginTab } from '../utils/tabReturn';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useProgramNav } from '../context/ProgramNavContext';
import { useRenderProbe } from '../utils/perfHud';
import EngageHome from '../screens/engage/EngageHome';
import LepEngageScreen from '../screens/lep/LepEngageScreen';
import { LepEventDetailScreen, LepEventTicketScreen } from '../screens/lep/LepFlowScreens';
import LepEngageMediaListScreen from '../screens/lep/LepEngageMediaListScreen';

const Stack = createNativeStackNavigator();

function EngageRoot(props) {
  useRenderProbe('Engage');
  const { program } = useProgramNav();
  return program === 'lep' ? <LepEngageScreen {...props} /> : <EngageHome {...props} />;
}

export default function EngageStack() {
  return (
    <Stack.Navigator screenListeners={returnToOriginTab} screenOptions={{ headerShown: false, freezeOnBlur: FREEZE_HIDDEN_SCREENS }}>
      <Stack.Screen name="LepEngage" component={EngageRoot} />
      <Stack.Screen name="EventDetail" component={LepEventDetailScreen} />
      <Stack.Screen name="EventTicket" component={LepEventTicketScreen} />
      <Stack.Screen name="EngageMediaList" component={LepEngageMediaListScreen} />
      {/* Not named GuestStories: a video page offers the Masterclass wherever that name exists. */}
      <Stack.Screen
        name="LepStories"
        getComponent={() => require('../screens/guest/GuestStoriesScreen').default}
        options={{ animation: 'fade' }}
      />
      <Stack.Screen
        name="LepWomen"
        getComponent={() => require('../screens/guest/GuestWomenScreen').default}
      />
      <Stack.Screen
        name="Feed"
        getComponent={() => require('../screens/engage/EngageHome').default}
      />
      <Stack.Screen
        name="PostDetail"
        getComponent={() => require('../screens/engage/PostDetailScreen').default}
      />
      <Stack.Screen
        name="CreatePost"
        getComponent={() => require('../screens/engage/CreatePostScreen').default}
      />
      <Stack.Screen
        name="Leaderboard"
        getComponent={() => require('../screens/engage/LeaderboardScreen').default}
      />
      <Stack.Screen
        name="Watch"
        getComponent={() => require('../screens/program/WatchScreen').default}
      />
    </Stack.Navigator>
  );
}
