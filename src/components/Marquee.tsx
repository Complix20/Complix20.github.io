import type { ReactNode } from "react";

export default function Marquee({ items }: { items: ReactNode[] }) {
  const row = [...items, ...items];
  return (
    <div className="overflow-hidden py-6 border-y hairline">
      <div className="flex whitespace-nowrap marquee">
        {row.map((it, i) => (
          <div key={i} className="flex items-center gap-6 px-6">
            <span className="text-bone-100 font-display italic text-3xl md:text-4xl">{it}</span>
            <span className="text-gold text-xl">✦</span>
          </div>
        ))}
      </div>
    </div>
  );
}
