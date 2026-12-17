import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useRef, useState } from 'react';

import { GOOGLE_AUTH_CONFIG, hasGoogleWebClientId } from '@/api/config';
import { Button } from '@/components/button';
import { GoogleMark } from '@/components/google-mark';

WebBrowser.maybeCompleteAuthSession();

interface GoogleSignInButtonProps {
  disabled?: boolean;
  onIdToken: (idToken: string) => Promise<void>;
  onError: (message: string) => void;
}

function ConfiguredWebGoogleButton({ disabled, onIdToken, onError }: GoogleSignInButtonProps) {
  const [submitting, setSubmitting] = useState(false);
  const handledTokenRef = useRef<string | null>(null);

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    webClientId: GOOGLE_AUTH_CONFIG.webClientId,
    selectAccount: true,
  });

  useEffect(() => {
    if (!response) return;

    if (response.type === 'error') {
      onError(response.error?.message || 'Google sign-in failed. Please try again.');
      return;
    }

    if (response.type === 'success') {
      const idToken = response.params?.id_token || response.authentication?.idToken || '';
      if (!idToken) {
        onError('Google did not return an ID token. Check your Web OAuth Client ID.');
        return;
      }

      if (handledTokenRef.current === idToken) return;
      handledTokenRef.current = idToken;

      setSubmitting(true);
      onIdToken(idToken).finally(() => {
        setSubmitting(false);
      });
    }
  }, [response, onIdToken, onError]);

  const handlePress = async () => {
    handledTokenRef.current = null;
    try {
      await promptAsync();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to open Google sign-in right now.');
    }
  };

  return (
    <Button
      title="Continue with Google"
      variant="outline"
      size="lg"
      loading={submitting}
      disabled={disabled || !request}
      leftElement={<GoogleMark size={24} />}
      onPress={handlePress}
    />
  );
}

export function GoogleSignInButton(props: GoogleSignInButtonProps) {
  if (!hasGoogleWebClientId()) {
    return (
      <Button
        title="Continue with Google"
        variant="outline"
        size="lg"
        disabled={props.disabled}
        leftElement={<GoogleMark size={24} />}
        onPress={() =>
          props.onError('Set EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID in .env to enable Google Sign-In.')
        }
      />
    );
  }

  return <ConfiguredWebGoogleButton {...props} />;
}
