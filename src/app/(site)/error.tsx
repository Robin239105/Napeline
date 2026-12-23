"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="wrap py-24 lg:py-36">
      <h1 className="display max-w-[16ch] text-title text-oxblood">Something snagged</h1>
      <p className="mt-6 max-w-[48ch] text-lead text-mute">That&apos;s our fault, not yours. Try again, and if it keeps happening, give us a call.</p>
      <button type="button" onClick={reset} className="btn btn-red mt-8 px-8">Try again</button>
    </div>
  );
}
