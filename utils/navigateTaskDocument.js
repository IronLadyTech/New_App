import { usageTap } from '../services/appUsage';
import { findNavigator } from './watchNav';
import { findTabNavigator, focusedTabInState, openInTab } from './tabReturn';

function stackHasCourseFlow(names, state) {
  if (!names?.length) return false;
  if (names.includes('TaskDocument') || names.includes('CourseTask')) return true;
  const active = state?.routes?.[state.index ?? 0];
  return (
    state?.routes?.some((r) => r.name === 'CourseTask' || r.name === 'TaskDocument') ||
    active?.name === 'CourseTask' ||
    active?.name === 'TaskDocument'
  );
}

/**
 * Open in-app PDF viewer on the same tab stack as the current CourseTask.
 * Walking parent navigators keeps Home / Learn / My Program behavior identical on iOS and Android.
 */
export function navigateTaskDocument(navigation, params) {
  if (!navigation) return;
  usageTap('document');

  let nav = navigation;
  while (nav) {
    const state = nav.getState?.();
    if (state && stackHasCourseFlow(state.routeNames || [], state)) {
      nav.navigate('TaskDocument', params);
      return;
    }
    nav = nav.getParent?.();
  }

  const onStack = findNavigator(navigation, (names) => names.includes('TaskDocument') || names.includes('CourseTask'));
  if (onStack) {
    onStack.navigate('TaskDocument', params);
    return;
  }

  const tabs = findTabNavigator(navigation);
  const tab = (tabs && focusedTabInState(tabs.getState())) || 'MyProgram';
  openInTab(navigation, tab, 'TaskDocument', params);
}