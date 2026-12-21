# Nihongo Local

A personal, local-first Japanese learning app (kana → JLPT N1). It runs entirely in the
browser: no accounts, no server, no cloud database. Your progress is stored on your own
device (IndexedDB) and the app works offline once opened.

**Status: all 12 phases are implemented and tested** (unit and component tests pass; the Playwright
browser tests are included but were not run in the environment that built this project).

What it does:

- **Kana:** hiragana and katakana (basic, dakuten, handakuten, yōon), audio, writing pad, quizzes, matching game
- **Vocabulary:** 7,811 JLPT N5–N1 words with readings, romaji, parts of speech, Tatoeba example sentences with furigana, quizzes
- **Kanji:** 2,383 JLPT kanji with on/kun readings, meanings, radicals, stroke-order animation, compounds, quizzes
- **Grammar:** 526 JLPT N5–N1 patterns with formation, notes, examples and quizzes
- **Review:** FSRS spaced repetition (ts-fsrs), daily limits, custom decks, study-ahead, review history
- **Reading:** graded sentence sets with furigana and translation toggles and comprehension questions
- **Dictionary:** ~22,700 common JMdict entries; search by kanji, kana, romaji or English
- **Audio:** device Japanese voice; optional local VOICEVOX with cached output
- **Statistics, dashboard, backup/restore, light/dark themes, offline use**

Limits worth knowing:

- Reading practice uses example sentences, not long passages (no open licensed passage dataset was available).
- Grammar practice is a translation-choice quiz built from the example sentences.
- Forvo is not included (it needs a paid, authorized API key).
- Handwriting is not graded; the writing pad is for tracing and comparison.
- The audio voice comes from your device. Android and Windows normally include a Japanese voice; if not, install one in the system text-to-speech settings.

## Put it online and use it on Windows and Android (no installs needed)

1. Create a new GitHub repository and upload everything in this folder to it
   (default branch `main`).
2. In the repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
   (One-time click.)
3. Open the **Actions** tab and wait for "Deploy to GitHub Pages" to finish (~2 minutes).
   Your app is at `https://<your-username>.github.io/<repo-name>/`.
4. Install it:
   - **Android (Chrome):** open the link → menu (⋮) → **Install app** / **Add to Home screen**.
   - **Windows (Edge or Chrome):** open the link → click the install icon in the address bar
     (or menu → **Apps → Install this site as an app**).

Every push to `main` redeploys automatically.

### Your progress lives on each device

Windows and Android each keep their own progress. To move it between them, use
**Settings → Export backup** on one device and **Import backup** on the other
(choose *Merge* to combine, *Replace* to copy exactly). The app reminds you on the
dashboard when you have progress without a recent backup. Clearing the browser's site
data deletes progress, so keep backups.

## Run locally (optional, needs Node 22+)

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # unit tests
npm run typecheck
npm run build      # static site in ./out
npm run test:e2e   # Playwright (run `npx playwright install chromium` once first)
```

## Architecture

- `app/` – Next.js App Router pages (static export, no API routes)
- `components/` – UI (`ui/` primitives, `layout/` shell, `features/` panels)
- `lib/indexeddb/` – Dexie schema, repositories, backup/restore, storage persistence
- `lib/fsrs/` – ts-fsrs wrapper and flashcard factory
- `lib/japanese-data/` – loaders for static datasets
- `lib/audio/` – audio service (device voice, optional VOICEVOX with IndexedDB cache)
- `lib/study/` – card creation, review queue, quiz generators, statistics
- `public/data/` – generated datasets (OpenJLPT, JMdict, KanjiVG) with `manifest.json`; refresh with `npm run import-data`
- `public/sw.js` + `scripts/build-sw.mjs` – offline caching, generated at build time
- `types/` – content and progress types
- `tests/` – Vitest unit tests, Playwright smoke tests

Static content and personal progress are kept separate: progress only stores stable
content ids such as `kanji:日`.

## Data and licenses

Contains data from OpenJLPT (CC BY-SA 4.0), which uses JMdict and KANJIDIC2 (EDRDG), Jonathan Waller's JLPT lists and
Tatoeba (CC BY 2.0 FR); dictionary entries from JMdict via jmdict-simplified; stroke order from KanjiVG (CC BY-SA 3.0).
Because of the share-alike licenses, the datasets in `public/data/` stay under CC BY-SA. The full list with versions is on
the Settings page. JLPT levels are community lists (the JLPT has published no official lists since 2010).

The first visit downloads about 13 MB so the whole app works offline.
