import React, { forwardRef, useEffect } from 'react';
import { View } from 'react-native';
import { RecaptchaVerifier } from 'firebase/auth';
import { auth } from '../../services/firebase';

/**
 * Invisible reCAPTCHA for web phone SMS. The ref is the Firebase ApplicationVerifier
 * passed to signInWithPhoneNumber.
 */
const WebPhoneRecaptcha = forwardRef(function WebPhoneRecaptcha(_props, ref) {
  useEffect(() => {
    const verifier = new RecaptchaVerifier(auth, 'phone-recaptcha', {
      size: 'invisible',
    });
    if (typeof ref === 'function') ref(verifier);
    else if (ref) ref.current = verifier;
    return () => {
      verifier.clear();
      if (typeof ref === 'function') ref(null);
      else if (ref) ref.current = null;
    };
  }, [ref]);

  return <View nativeID="phone-recaptcha" collapsable={false} />;
});

export default WebPhoneRecaptcha;
