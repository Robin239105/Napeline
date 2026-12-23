import { Fragment } from "react";

const inline = (text: string) => text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : <Fragment key={i}>{part}</Fragment>));

/** The small markdown subset editors use: "## " headings, "- " lists, **bold** and paragraphs. */
export function Prose({ text }: { text: string }) {
  return (
    <div className="grid max-w-[66ch] gap-5 text-[1.125rem] leading-[1.7]">
      {text.split(/\n\s*\n/).filter((b) => b.trim()).map((block, i) => {
        const lines = block.trim().split("\n");
        if (lines[0].startsWith("## ")) return <h2 key={i} className="display mt-6 text-heading">{lines[0].slice(3)}</h2>;
        if (lines.every((l) => l.startsWith("- "))) return <ul key={i} className="grid list-disc gap-2 pl-6 marker:text-red">{lines.map((l) => <li key={l}>{inline(l.slice(2))}</li>)}</ul>;
        return <p key={i}>{inline(lines.join(" "))}</p>;
      })}
    </div>
  );
}
