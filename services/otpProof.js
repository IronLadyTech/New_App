import { auth } from './firebase';

/**
 * Trade a Firebase custom token for an ID token WITHOUT signing the app in.
 *
 * The WhatsApp OTP server answers a correct code with a custom token for the Firebase account
 * that holds the phone number. Signing the app in with it opens that account — for a learner
 * with a leftover phone-only account, the wrong one. The ID token is only the proof the server
 * asks for (claimPhoneAccess) before it hands out her real account.
 */
export async function idTokenForCustomToken(customToken) {
  const key = auth?.app?.options?.apiKey;
  if (!key || !customToken) throw new Error('Verify the code first.');
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${encodeURIComponent(key)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: customToken, returnSecureToken: true }),
    }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.idToken) throw new Error('Could not confirm your number. Request a new code.');
  return data.idToken;
}
