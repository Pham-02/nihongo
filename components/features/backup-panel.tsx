"use client";

import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getDb } from "@/lib/indexeddb/db";
import { exportBackup, importBackup, type ImportMode } from "@/lib/indexeddb/backup";
import { useDbStats } from "@/hooks/use-db-stats";

function download(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function BackupPanel() {
  const stats = useDbStats();
  const fileRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<ImportMode>("merge");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function onExport() {
    const text = await exportBackup(getDb());
    const stamp = new Date().toISOString().slice(0, 10);
    download(`nihongo-backup-${stamp}.json`, text);
    setMessage({ ok: true, text: "Backup downloaded. Keep the file somewhere safe." });
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (mode === "replace" && !confirm("Replace ALL progress on this device with the backup?")) {
      return;
    }
    try {
      const r = await importBackup(getDb(), await file.text(), mode);
      setMessage({
        ok: true,
        text:
          r.mode === "replace"
            ? `Restored ${r.added} records.`
            : `Added ${r.added} new records, skipped ${r.skipped} duplicates.`,
      });
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : "Import failed." });
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <Card className="space-y-4">
      <div>
        <h2 className="font-semibold">Backup and restore</h2>
        <p className="mt-1 text-sm text-muted">
          Progress is stored only on this device. To move it to another device (for example
          Windows to Android), export here and import there.
        </p>
        <p className="mt-1 text-sm text-muted">
          Last backup: {stats?.lastBackup ? stats.lastBackup.toLocaleString() : "never"}
        </p>
      </div>

      <Button onClick={onExport}>
        <Download size={16} /> Export backup
      </Button>

      <div className="space-y-2 border-t border-line pt-4">
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name="mode" checked={mode === "merge"} onChange={() => setMode("merge")} />
          Merge: keep this device&apos;s progress and add what is new
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name="mode" checked={mode === "replace"} onChange={() => setMode("replace")} />
          Replace: overwrite this device with the backup
        </label>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => onFile(e.target.files?.[0])}
        />
        <Button variant="outline" onClick={() => fileRef.current?.click()}>
          <Upload size={16} /> Import backup
        </Button>
      </div>

      {message && (
        <p role="status" className={message.ok ? "text-sm" : "text-sm text-warn"}>
          {message.text}
        </p>
      )}
    </Card>
  );
}
