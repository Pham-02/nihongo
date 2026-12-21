export function Loading({ what = "data" }: { what?: string }) {
  return <p role="status" aria-busy className="text-sm text-muted">Loading {what}…</p>;
}

export function LoadError({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-md border border-warn p-3 text-sm text-warn">
      {message}. If you are offline, open this section once while online so it can be saved for offline use.
    </p>
  );
}
