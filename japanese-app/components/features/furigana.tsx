import { parseFurigana } from "@/lib/japanese-data/furigana";

/** Renders OpenJLPT furigana markup as <ruby>. With show=false the readings are hidden. */
export function Furigana({ markup, fallback, show = true }: { markup?: string; fallback: string; show?: boolean }) {
  if (!markup || !show) return <span lang="ja">{fallback}</span>;
  return (
    <span lang="ja">
      {parseFurigana(markup).map((s, i) =>
        s.ruby ? (
          <ruby key={i}>
            {s.text}
            <rt className="text-[0.55em] text-muted">{s.ruby}</rt>
          </ruby>
        ) : (
          <span key={i}>{s.text}</span>
        ),
      )}
    </span>
  );
}
