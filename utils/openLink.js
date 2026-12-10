import { Alert, Linking, Platform } from 'react-native';
import { isInAppVideoUri, youtubeIdFromUri } from './videoSource';
import { navigateWatch } from './watchNav';
import { isInAppDocument, isWordDocx } from './taskDocumentUri';
import { navigateTaskDocument } from './navigateTaskDocument';

/**
 * Open a link from content (task materials, events, CMS links).
 * Videos — in-app Watch. PDFs — in-app TaskDocument. Other links open as before.
 */
export function openLink(url, { navigation, title, cmsType, mimeType } = {}) {
  if (!url) return;
  // iPhones cannot play WebM (web LMS recordings): say so instead of a player that never starts.
  if (Platform.OS === 'ios' && /\.webm(\?|#|$)/i.test(String(url))) {
    Alert.alert(
      'Open this video on the web',
      'This video was recorded on the web and can’t play on iPhone. Open it on the web LMS or an Android phone.'
    );
    return;
  }
  if (isInAppVideoUri(url)) {
    if (navigation) navigateWatch(navigation, { videoUrl: url, title });
    if (navigation || youtubeIdFromUri(url)) return;
  }
  if (navigation && isInAppDocument(url, { cmsType, mimeType })) {
    navigateTaskDocument(navigation, { url, label: title || 'Document' });
    return;
  }
  if (navigation && Platform.OS !== 'web' && isWordDocx(url, { mimeType })) {
    navigateTaskDocument(navigation, { url, label: title || 'Document', mimeType });
    return;
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }
  Linking.openURL(url).catch(() => {});
}
