"use client";

export default function PanelError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div role="alert">
      <h1 className="display text-4xl">Something went wrong</h1>
      <p className="mt-3">This page didn&apos;t load. Your last change may not have been saved, so check before repeating it.</p>
      <button type="button" className="btn btn-red mt-5" onClick={() => retry()}>
        Try again
      </button>
    </div>
  );
}
