import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.onestep.app',
  appName: 'One Step',
  webDir: 'dist',
  ios: {
    contentInset: 'always',
  },
  plugins: {
    SpeechRecognition: {
      // uses native Apple Speech Framework
    },
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
  },
};

export default config;
