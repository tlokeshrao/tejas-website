import { doc, getDoc, getFirestore } from "firebase/firestore";
import { getFirebaseApp } from "../firebase";

// Some data ships encrypted (public/data/experiments/extra.enc). The key sits in Firestore at
// private/experiments and the rules only let listed uids read it, so signed-out visitors can't open the file.
export type Extra = { games: string; fd: string; picks: string; ticks: string };

const b64 = (s: string) => Uint8Array.from(atob(s.trim()), (c) => c.charCodeAt(0));

export async function fetchExtra(): Promise<Extra | null> {
  try {
    const db = getFirestore(await getFirebaseApp());
    const snap = await getDoc(doc(db, "private", "experiments"));
    const key = snap.exists() ? (snap.data().key as string | undefined) : undefined;
    if (!key) return null;
    const res = await fetch("/data/experiments/extra.enc", { cache: "no-cache" });
    if (!res.ok) return null;
    const buf = new Uint8Array(await res.arrayBuffer());
    const k = await crypto.subtle.importKey("raw", b64(key), "AES-GCM", false, ["decrypt"]);
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: buf.slice(0, 12) }, k, buf.slice(12));
    const text = await new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
    return JSON.parse(text) as Extra;
  } catch {
    return null; // permission denied, no doc, or not signed in
  }
}
