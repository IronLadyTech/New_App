import { Share } from 'react-native';

/**
 * Her brand video script as plain text, in the three parts she records it in.
 * @param {{ title: string, lines: string[] }[]} parts from teleprompterParts()
 */
export function brandScriptText(parts = [], name = '') {
  const head = name ? `My brand video script · ${name}` : 'My brand video script';
  const body = parts
    .filter((p) => p?.lines?.length)
    .map((p) => `${p.title.toUpperCase()}\n\n${p.lines.join('\n\n')}`)
    .join('\n\n\n');
  return `${head}\n\n${body}\n`;
}

/**
 * Opens the phone's share sheet with the script, so she can keep it in WhatsApp, Notes, email
 * or Drive, or print it. (A PDF file needs expo-print / expo-sharing: a new app build.)
 */
export async function shareBrandScript(parts, name) {
  const message = brandScriptText(parts, name);
  try {
    await Share.share({ title: 'My brand video script', message });
    return true;
  } catch {
    return false;
  }
}
