import { Platform } from 'react-native';

/* Our films live with the website (public/films), so phones stream them from there.
   Bump ?v= whenever a file is replaced, so nobody gets a stale copy. */
const base = Platform.OS === 'web' ? '' : 'https://lmsironlady-app.web.app';

/** "Meet Iron Lady", the intro film. */
export const IRON_LADY_FILM = `${base}/films/meet-iron-lady.mp4?v=5`;

/** The free 100 Board Members Fast Track session, in 25 seconds. */
export const FAST_TRACK_FILM = `${base}/films/fast-track.mp4?v=1`;
