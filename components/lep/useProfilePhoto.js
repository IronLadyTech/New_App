import { useState } from 'react';
import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../../context/AuthContext';
import { pickAndSaveProfilePhoto } from '../../services/profilePhoto';

/** Her profile photo, and a way to add it from wherever she is. Same upload as on Profile. */
export default function useProfilePhoto() {
  const { user, profile, patchProfile } = useAuth();
  const [busy, setBusy] = useState(false);
  const add = async () => {
    if (busy) return;
    setBusy(true);
    try {
      let photoURL = null;
      if (profile?.cmsPreview) {
        // The preview learner is made up: show the picture, save nothing.
        const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
        photoURL = r.canceled ? null : r.assets?.[0]?.uri;
      } else if (user?.uid) {
        photoURL = await pickAndSaveProfilePhoto(user.uid);
      }
      if (photoURL) patchProfile({ photoURL });
    } catch (err) {
      Alert.alert('Photo', err?.code === 'permission' ? err.message : 'Could not upload that photo. Try again.');
    } finally {
      setBusy(false);
    }
  };
  return { photo: profile?.photoURL || null, add, busy };
}
