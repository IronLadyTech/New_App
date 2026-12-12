import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { navigateWatch } from '../../utils/watchNav';

function navigateInStack(navigation, name, params) {
  const names = navigation.getState?.()?.routeNames;
  if (Array.isArray(names) && names.includes(name)) {
    navigation.navigate(name, params);
    return;
  }
  const parent = navigation.getParent?.();
  if (parent) {
    navigateInStack(parent, name, params);
    return;
  }
  navigation.navigate(name, params);
}

export function useGuestActions() {
  const navigation = useNavigation();
  const { enterAuthFromGuest, enterLepPreview, enterJourneyPreview } = useAuth();
  return {
    findRegistration: enterAuthFromGuest,
    previewRegisteredHome: () => enterLepPreview('registered'),
    previewEnrolledHome: () => enterLepPreview('enrolled'),
    previewJourney: enterJourneyPreview,
    goPrograms: () => navigation.navigate('Programs'),
    goEngage: () => navigation.navigate('Engage'),
    goEngageEvents: () => navigation.navigate('Engage', { tab: 'Events' }),
    goHome: () => navigation.navigate('Home'),
    goProgram: (id) => navigateInStack(navigation, 'ProgramDetail', { id }),
    goDrill: (id) => navigateInStack(navigation, 'GuestDrill', { id }),
    goStories: (topic, startId) => navigateInStack(navigation, 'GuestStories', { topic, startId }),
    goWomen: (topic) => navigateInStack(navigation, 'GuestWomen', { topic }),
    goWatch: (params) => navigateWatch(navigation, { ...params, guest: true }),
    /** Every podcast episode, or every C-suite talk, in one list. */
    goMediaList: (kind) => navigateInStack(navigation, 'EngageMediaList', { kind, guest: true }),
    goChallenge: () => {
      const names = navigation.getState?.()?.routeNames;
      if (Array.isArray(names) && names.includes('ChallengeHub')) {
        navigation.navigate('ChallengeHub');
        return;
      }
      navigation.navigate('Home', { initial: false, screen: 'ChallengeHub' });
    },
  };
}
