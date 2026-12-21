"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { isStoragePersistent } from "@/lib/indexeddb/storage";
import { getDb, SCHEMA_VERSION } from "@/lib/indexeddb/db";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 py-1.5 text-sm">
      <span className="text-muted">{label}</span>
      <span className="text-right">{value}</span>
    </div>
  );
}

export function SystemCheck() {
  const [db, setDb] = useState("Checking…");
  const [persistent, setPersistent] = useState("Checking…");
  const [offline, setOffline] = useState("Checking…");

  useEffect(() => {
    getDb()
      .open()
      .then(() => setDb(`Working (schema v${SCHEMA_VERSION})`))
      .catch(() => setDb("Unavailable. Private browsing may block local storage."));
    isStoragePersistent().then((p) =>
      setPersistent(p === null ? "Not supported" : p ? "Protected from clean-up" : "Not guaranteed (browser may clear it if space runs low)"),
    );
    if (!("serviceWorker" in navigator)) setOffline("Not supported");
    else if (process.env.NODE_ENV !== "production") setOffline("Off in development mode");
    else
      navigator.serviceWorker.getRegistration().then((r) =>
        setOffline(r?.active ? "Ready" : "Not ready yet. Reload once while online."),
      );
  }, []);

  return (
    <Card>
      <h2 className="mb-2 font-semibold">System check</h2>
      <div className="divide-y divide-line">
        <Row label="Local database" value={db} />
        <Row label="Storage" value={persistent} />
        <Row label="Offline use" value={offline} />
      </div>
    </Card>
  );
}
