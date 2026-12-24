import type { ReactNode } from "react";
import type { Lang } from "../data";

/** Small animated diagrams. Every quantity shown comes from the project copy in data.ts. */
export default function ProjectVisual({ id, lang }: { id: string; lang: Lang }) {
  const es = lang === "es";
  switch (id) {
    case "wazuh-cluster":
      return (
        <Frame title={es ? "2 servidores, 3 indexers y un nodo cold" : "2 servers, 3 indexers and a cold node"}>
          {[55, 105].flatMap((a) => [35, 80, 125].map((b) => <Flow key={`${a}-${b}`} d={`M92 ${a} C130 ${a} 130 ${b} 168 ${b}`} />))}
          {[35, 80, 125].map((b) => <Flow key={b} d={`M212 ${b} C250 ${b} 250 80 288 80`} />)}
          {[55, 105].map((y) => <Node key={y} x={70} y={y} />)}
          {[35, 80, 125].map((y) => <Node key={y} x={190} y={y} />)}
          <Node x={310} y={80} dim />
          <Label x={70}>{es ? "2 servidores" : "2 servers"}</Label>
          <Label x={190}>3 indexers</Label>
          <Label x={310}>{es ? "nodo cold" : "cold node"}</Label>
        </Frame>
      );
    case "fortisiem-ha":
      return (
        <Frame title={es ? "Par en alta disponibilidad con unos 100 spokes SD-WAN" : "High-availability pair with about 100 SD-WAN spokes"}>
          {Array.from({ length: 100 }, (_, i) => {
            const a = (i / 100) * Math.PI * 2;
            const reach = i % 2 ? 1 : 0.84;
            const [x, y] = [Math.cos(a), Math.sin(a)];
            const p = [190 + x * 52, 78 + y * 28, 190 + x * 150 * reach, 78 + y * 66 * reach].map((v) => v.toFixed(1));
            return (
              <g key={i}>
                <path d={`M${p[2]} ${p[3]} L${p[0]} ${p[1]}`} className={i % 9 === 0 ? "viz-flow" : "viz-line"} />
                <circle cx={p[2]} cy={p[3]} r="1.6" className={i % 9 === 0 ? "fill-gold" : "fill-bone-400"} />
              </g>
            );
          })}
          <Node x={164} y={78} />
          <Node x={216} y={78} />
          <Label x={190}>{es ? "HA + ~100 spokes SD-WAN" : "HA + ~100 SD-WAN spokes"}</Label>
        </Frame>
      );
    case "wazuh-gcp":
      return (
        <Frame title={es ? "GCP hacia Pub/Sub, Wazuh y 36 casos de uso" : "GCP to Pub/Sub, Wazuh and 36 use cases"}>
          <Flow d="M72 80 H112" />
          <Flow d="M158 80 H198" />
          <Flow d="M244 80 H276" />
          <Node x={50} y={80} />
          <Node x={135} y={80} />
          <Node x={221} y={80} />
          {Array.from({ length: 36 }, (_, i) => (
            <rect
              key={i}
              x={284 + (i % 6) * 13}
              y={42 + Math.floor(i / 6) * 13}
              width="9"
              height="9"
              className="viz-cell"
              style={{ animationDelay: `${((i * 7) % 36) * 0.09}s` }}
            />
          ))}
          <Label x={50}>GCP</Label>
          <Label x={135}>Pub/Sub</Label>
          <Label x={221}>Wazuh</Label>
          <Label x={321}>{es ? "36 casos" : "36 cases"}</Label>
        </Frame>
      );
    case "thesis":
      return (
        <Frame title={es ? "AUC 0.852 en falsos positivos y 0.97 en criticidad" : "AUC 0.852 for false positives and 0.97 for criticality"}>
          {([
            [es ? "Falsos positivos" : "False positives", 0.852, 42],
            [es ? "Criticidad" : "Criticality", 0.97, 108],
          ] as const).map(([label, value, y]) => (
            <g key={label}>
              <text x="20" y={y} className="viz-text">{label}</text>
              <text x="360" y={y} textAnchor="end" className="viz-text viz-strong">AUC {value}</text>
              <rect x="20" y={y + 12} width="340" height="8" className="fill-bone-100/10" />
              <rect x="20" y={y + 12} width={340 * value} height="8" className="viz-bar fill-gold" />
            </g>
          ))}
        </Frame>
      );
    default:
      return null;
  }
}

function Frame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 380 180" role="img" aria-label={title} className="w-full max-w-[460px] mx-auto h-auto block">
      {children}
    </svg>
  );
}

function Flow({ d }: { d: string }) {
  return (
    <>
      <path d={d} className="viz-line" />
      <path d={d} className="viz-flow" />
    </>
  );
}

function Node({ x, y, dim = false }: { x: number; y: number; dim?: boolean }) {
  return (
    <g>
      <rect x={x - 21} y={y - 14} width="42" height="28" className={`fill-ink-700 ${dim ? "stroke-bone-400" : "stroke-gold"}`} />
      <path d={`M${x - 12} ${y - 4} h16 M${x - 12} ${y + 4} h16`} className={dim ? "stroke-bone-400" : "stroke-bone-200"} />
      <circle cx={x + 11} cy={y - 4} r="1.8" className={dim ? "fill-bone-400" : "fill-gold"} />
    </g>
  );
}

function Label({ x, children }: { x: number; children: ReactNode }) {
  return <text x={x} y="172" textAnchor="middle" className="viz-text">{children}</text>;
}
