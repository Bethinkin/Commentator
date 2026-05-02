import type { ExpoConfig } from "expo/config";

const config: ExpoConfig = {
  name: "Commentator",
  slug: "commentator",
  version: "0.1.0",
  orientation: "portrait",
  scheme: "commentator",
  userInterfaceStyle: "automatic",
  newArchEnabled: true,
  ios: {
    bundleIdentifier: "com.commentator.app",
    supportsTablet: false,
    infoPlist: {
      NSMicrophoneUsageDescription:
        "Commentator listens to the conversation around you so it can suggest comments and questions in real time. Audio is processed live and never saved unless you opt in.",
      NSSpeechRecognitionUsageDescription:
        "Used in Local Mode so transcription happens entirely on your device.",
      UIBackgroundModes: ["audio"],
    },
  },
  plugins: [
    "expo-router",
    [
      "expo-build-properties",
      {
        ios: {
          deploymentTarget: "16.0",
        },
      },
    ],
    "./modules/expo-pcm-audio/plugin.js",
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    workerBaseUrl: process.env.EXPO_PUBLIC_WORKER_URL ?? "http://localhost:8787",
  },
};

export default config;
