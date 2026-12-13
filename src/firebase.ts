// Firebase web config is public by design. On Firebase Hosting it is served at
// /__/firebase/init.json, so nothing is hardcoded here. For local dev, put the same JSON in
// VITE_FIREBASE_CONFIG (in a git-ignored .env.local).
import { initializeApp, type FirebaseApp, type FirebaseOptions } from "firebase/app";

let appPromise: Promise<FirebaseApp> | null = null;

async function loadConfig(): Promise<FirebaseOptions> {
  try {
    const res = await fetch("/__/firebase/init.json");
    if (res.ok) {
      const cfg = await res.json();
      if (cfg && cfg.apiKey) return cfg as FirebaseOptions;
    }
  } catch { /* not on Firebase Hosting, or no web app registered */ }
  const env = import.meta.env.VITE_FIREBASE_CONFIG as string | undefined;
  if (env) return JSON.parse(env) as FirebaseOptions;
  throw new Error("Sign-in isn't set up on this site yet.");
}

export function getFirebaseApp(): Promise<FirebaseApp> {
  if (!appPromise) {
    appPromise = loadConfig().then((cfg) => initializeApp(cfg));
    appPromise.catch(() => { appPromise = null; });
  }
  return appPromise;
}
