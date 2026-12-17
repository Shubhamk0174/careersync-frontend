import { useState } from 'react';

import { Button } from '@/components/button';
import { GoogleMark } from '@/components/google-mark';
import { signInWithNativeGoogle } from '@/services/google-auth';

interface GoogleSignInButtonProps {
  disabled?: boolean;
  onIdToken: (idToken: string) => Promise<void>;
  onError: (message: string) => void;
}

export function GoogleSignInButton({ disabled, onIdToken, onError }: GoogleSignInButtonProps) {
  const [submitting, setSubmitting] = useState(false);

  const handlePress = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const result = await signInWithNativeGoogle();
      if (result.status === 'cancelled') {
        return;
      }
      if (result.status === 'error') {
        onError(result.message);
        return;
      }
      await onIdToken(result.idToken);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Button
      title="Continue with Google"
      variant="outline"
      size="lg"
      loading={submitting}
      disabled={disabled}
      leftElement={<GoogleMark size={24} />}
      onPress={handlePress}
    />
  );
}
