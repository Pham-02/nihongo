import { getDb } from "@/lib/indexeddb/db";
import { getSettings } from "@/lib/indexeddb/repositories/settings";

/**
 * Central audio service.
 *  1. If a local VOICEVOX engine is configured, synthesize with it and cache the WAV in
 *     IndexedDB (one file per text + speaker + speed, never generated twice).
 *  2. Otherwise use the device's Japanese text-to-speech voice (works offline).
 * Missing audio never throws: speak() resolves to false and the UI shows a hint.
 */

let current: HTMLAudioElement | null = null;

export function stopAudio() {
  if (typeof window === "undefined") return;
  window.speechSynthesis?.cancel();
  current?.pause();
  current = null;
}

export async function textHash(text: string, voice: string, rate: number): Promise<string> {
  const data = new TextEncoder().encode(`${voice}|${rate}|${text}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function pickJapaneseVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  return voices.find((v) => v.lang === "ja-JP") ?? voices.find((v) => v.lang.toLowerCase().startsWith("ja"));
}

export function isSpeechAvailable(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && !!pickJapaneseVoice();
}

function speakWithDevice(text: string, rate: number): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return resolve(false);
    const voice = pickJapaneseVoice();
    if (!voice) return resolve(false);
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "ja-JP";
    u.voice = voice;
    u.rate = rate;
    u.onend = () => resolve(true);
    u.onerror = () => resolve(false);
    window.speechSynthesis.speak(u);
  });
}

async function voicevoxBlob(text: string, baseUrl: string, speaker: number, rate: number): Promise<Blob> {
  const db = getDb();
  const voice = `voicevox:${speaker}`;
  const id = await textHash(text, voice, rate);
  const cached = await db.audioBlobs.get(id);
  if (cached) return cached.blob;

  const base = baseUrl.replace(/\/$/, "");
  const q = await fetch(`${base}/audio_query?text=${encodeURIComponent(text)}&speaker=${speaker}`, { method: "POST" });
  if (!q.ok) throw new Error("VOICEVOX audio_query failed");
  const query = await q.json();
  query.speedScale = rate;
  const s = await fetch(`${base}/synthesis?speaker=${speaker}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(query),
  });
  if (!s.ok) throw new Error("VOICEVOX synthesis failed");
  const blob = await s.blob();
  const now = new Date();
  await db.transaction("rw", db.audioBlobs, db.audioMeta, async () => {
    await db.audioBlobs.put({ id, blob, createdAt: now });
    await db.audioMeta.put({
      id, textHash: id, source: "voicevox", voice, createdAt: now,
      license: "VOICEVOX: credit the voice character when publishing generated audio",
      path: `idb:audioBlobs/${id}`,
    });
  });
  return blob;
}

export async function speak(text: string, opts: { rate?: number } = {}): Promise<boolean> {
  if (!text.trim()) return false;
  stopAudio();
  const settings = await getSettings(getDb());
  const rate = opts.rate ?? settings.ttsRate;
  if (settings.voicevoxUrl) {
    try {
      const blob = await voicevoxBlob(text, settings.voicevoxUrl, settings.voicevoxSpeaker, rate);
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      current = audio;
      await new Promise<void>((resolve, reject) => {
        audio.onended = () => resolve();
        audio.onerror = () => reject(new Error("playback failed"));
        audio.play().catch(reject);
      });
      URL.revokeObjectURL(url);
      return true;
    } catch {
      // VOICEVOX not running: fall back to the device voice
    }
  }
  return speakWithDevice(text, rate);
}

/** Kana and kanji with a spoken reading work best when speaking the reading text. */
export const spokenText = (word: string, reading?: string) => reading || word;
