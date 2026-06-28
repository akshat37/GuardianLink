const required = (key: string): string => {
  const value = import.meta.env[key] as string | undefined;
  if (!value && import.meta.env.PROD) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value ?? '';
};

export const env = {
  VITE_API_URL: required('VITE_API_URL') || 'http://localhost:8000',
  VITE_WS_URL: required('VITE_WS_URL') || 'ws://localhost:8000',
  VITE_FIREBASE_API_KEY: import.meta.env.VITE_FIREBASE_API_KEY as string ?? '',
  VITE_FIREBASE_AUTH_DOMAIN: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string ?? '',
  VITE_FIREBASE_PROJECT_ID: import.meta.env.VITE_FIREBASE_PROJECT_ID as string ?? '',
  VITE_FIREBASE_MESSAGING_SENDER_ID: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string ?? '',
  VITE_FIREBASE_APP_ID: import.meta.env.VITE_FIREBASE_APP_ID as string ?? '',
};
