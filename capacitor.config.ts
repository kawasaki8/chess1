/**
 * Mobile Native Wrapper Configuration (Capacitor-ready)
 * To package TemurLang Chess for Android & iOS:
 *   npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios
 *   npx cap init "TemurLang Chess" "com.temurlang.chess"
 *   npx cap add android && npx cap add ios
 *   npx cap sync
 */
const capacitorConfig = {
  appId: "com.temurlang.chess",
  appName: "TemurLang Chess",
  webDir: "out",
  server: {
    androidScheme: "https",
  },
  ios: {
    contentInset: "automatic",
  },
  android: {
    backgroundColor: "#0B0B0F",
  },
};

export default capacitorConfig;
