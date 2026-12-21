// Downloads the open datasets and converts them into compact JSON under public/data/.
// Run with `npm run import-data` (needs internet and the `unzip` command).
// The generated files are committed, so you only need this to refresh the data.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";
import { tmpdir } from "node:os";

const OUT = "public/data";
const LEVELS = ["n5", "n4", "n3", "n2", "n1"];
const OJ = "https://raw.githubusercontent.com/evanclan/OpenJLPT/HEAD/data/json";
mkdirSync(OUT, { recursive: true });

const get = async (url) => {
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res;
};
const save = (name, data) => {
  const text = JSON.stringify(data);
  writeFileSync(join(OUT, name), text);
  console.log(name.padEnd(24), (text.length / 1024).toFixed(0).padStart(6), "KB");
};

const datasets = [];
const today = new Date().toISOString().slice(0, 10);

// ---- OpenJLPT: vocabulary, kanji, grammar (CC BY-SA 4.0) ----
const meta = await (await get(`${OJ}/meta.json`)).json();
save("pos.json", await (await get(`${OJ}/pos.json`)).json());
const allKanji = new Set();
for (const kind of ["vocab", "kanji", "grammar"]) {
  for (const lv of LEVELS) {
    const rows = await (await get(`${OJ}/${kind}/${lv}.json`)).json();
    if (kind === "kanji") rows.forEach((k) => allKanji.add(k.character));
    save(`${kind}-${lv}.json`, rows);
    datasets.push({
      file: `${kind}-${lv}.json`, version: meta.version, source: "OpenJLPT (JMdict, KANJIDIC2, Tatoeba, Waller JLPT lists)",
      license: "CC BY-SA 4.0", retrievedAt: today, entries: rows.length,
    });
  }
}

// ---- JMdict (common words) for the dictionary (CC BY-SA 4.0, EDRDG) ----
// (Release tags come from the /releases/latest redirect, which avoids GitHub API rate limits.)
async function latestTag(repo) {
  const res = await fetch(`https://github.com/${repo}/releases/latest`, { redirect: "manual" });
  const loc = res.headers.get("location");
  if (!loc) throw new Error(`Could not find latest release of ${repo}`);
  return decodeURIComponent(loc.split("/tag/")[1]);
}
const jmTag = await latestTag("scriptin/jmdict-simplified");
const asset = {
  browser_download_url: `https://github.com/scriptin/jmdict-simplified/releases/download/${encodeURIComponent(jmTag)}/jmdict-eng-common-${encodeURIComponent(jmTag)}.json.zip`,
};
const tmp = join(tmpdir(), "nihongo-import");
rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });
writeFileSync(join(tmp, "jm.zip"), Buffer.from(await (await get(asset.browser_download_url)).arrayBuffer()));
execFileSync("unzip", ["-oq", join(tmp, "jm.zip"), "-d", tmp]);
const jmFile = readdirSync(tmp).find((f) => f.endsWith(".json"));
const jm = JSON.parse(readFileSync(join(tmp, jmFile), "utf8"));
const dict = jm.words.map((w) => ({
  i: Number(w.id),
  k: w.kanji.map((k) => k.text),
  r: w.kana.map((k) => k.text),
  s: w.sense.map((s) => ({ p: s.partOfSpeech, g: s.gloss.map((g) => g.text) })),
}));
save("dictionary.json", dict);
datasets.push({
  file: "dictionary.json", version: jm.version, source: "JMdict (common words, via jmdict-simplified)",
  license: "CC BY-SA 4.0 (EDRDG)", retrievedAt: today, entries: dict.length,
});

// ---- KanjiVG stroke paths for the kanji we ship (CC BY-SA 3.0) ----
const kvgTag = await latestTag("KanjiVG/kanjivg");
const kvgRel = { tag_name: kvgTag };
const kvgAsset = {
  browser_download_url: `https://github.com/KanjiVG/kanjivg/releases/download/${kvgTag}/kanjivg-${kvgTag.replace(/^r/, "")}.xml.gz`,
};
const xml = gunzipSync(Buffer.from(await (await get(kvgAsset.browser_download_url)).arrayBuffer())).toString("utf8");
const strokes = {};
for (const m of xml.matchAll(/<kanji id="kvg:kanji_([0-9a-f]+)">([\s\S]*?)<\/kanji>/g)) {
  const ch = String.fromCodePoint(parseInt(m[1], 16));
  if (!allKanji.has(ch)) continue;
  strokes[ch] = [...m[2].matchAll(/<path [^>]*\sd="([^"]+)"/g)].map((p) => p[1]);
}
save("strokes.json", strokes);
datasets.push({
  file: "strokes.json", version: kvgRel.tag_name, source: "KanjiVG", license: "CC BY-SA 3.0",
  retrievedAt: today, entries: Object.keys(strokes).length,
});

writeFileSync(join(OUT, "manifest.json"), JSON.stringify({ schemaVersion: 1, generatedAt: new Date().toISOString(), datasets }, null, 2));
const missing = [...allKanji].filter((c) => !strokes[c]);
console.log(`done. kanji without stroke data: ${missing.length}`);
