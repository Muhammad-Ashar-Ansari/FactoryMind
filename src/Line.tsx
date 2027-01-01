import { ArrowUpRight } from "lucide-react";
import type { Result } from "./simulation";
import { stations } from "./simulation";
const clamp = (x: number) => Math.min(1, Math.max(0, x));
export default function Line({
  qc,
  upcoming,
  capProgress,
  phase,
  id,
  choose,
}: {
  qc: Result;
  upcoming: Result;
  capProgress: number;
  phase: number;
  id: number;
  choose: (i: number) => void;
}) {
  const u = phase % 1;
  const push = qc === "Pass" ? 0 : clamp((u - 0.17) / 0.29);
  const shift = (100 * (1 - Math.cos(Math.PI * clamp((u - 0.5) * 2)))) / 2;
  const level = clamp((u - 0.08) / 0.32);
  const capPress = 13 * Math.sin(Math.PI * capProgress);
  const press = 13 * Math.sin(Math.PI * clamp(u * 2));
  return (
    <article className="line" id="machines">
      <div className="row">
        <h2>Bottling line</h2>
        <a className="openTwin" href="#twin">
          Open digital twin <ArrowUpRight />
        </a>
        <small>01 / Indexed conveyor</small>
      </div>
      <svg
        className="belt"
        viewBox="0 0 900 190"
        role="img"
        aria-label="Bottles travel from left to right through filling and capping"
      >
        <defs>
          <linearGradient id="steel" x2="0" y2="1">
            <stop stopColor="#7890aa" />
            <stop offset=".15" stopColor="#415973" />
            <stop offset="1" stopColor="#1d3148" />
          </linearGradient>
          <linearGradient id="water" x2="0" y2="1">
            <stop stopColor="#59f6df" />
            <stop offset="1" stopColor="#097eaa" />
          </linearGradient>
        </defs>
        <g fill="#30465c">
          {[70, 280, 580, 830].map((x) => (
            <path key={x} d={`M${x} 151h14v25h6v5h-26v-5h6Z`} />
          ))}
        </g>
        {[350, 650].map((x, i) => (
          <g key={x} transform={`translate(${x} ${i === 8 ? push * 47 : 0})`}>
            <rect
              x="-64"
              y="12"
              width="128"
              height="121"
              rx="6"
              fill="#17304a"
              stroke="#446281"
            />
            <rect x="-53" y="28" width="106" height="105" fill="#0b1726" />
            <rect
              x="-70"
              y="6"
              width="140"
              height="31"
              rx="6"
              fill="url(#steel)"
            />
            <circle cx="-53" cy="21" r="4" fill="#5ff5ce" />
            <text
              x="5"
              y="26"
              textAnchor="middle"
              fill="white"
              fontSize="14"
              fontWeight="bold"
            >
              {i ? "CAPPER" : "FILLER"}
            </text>
            <rect
              x="-7"
              y="37"
              width="14"
              height={15 + (i ? capPress : press)}
              fill="#8ca4ba"
            />
            <rect
              x={i ? -15 : -9}
              y={48 + (i ? capPress : press)}
              width={i ? 30 : 18}
              height="11"
              rx="2"
              fill={i ? "#5e99fd" : "#30c3bb"}
            />
          </g>
        ))}
        <rect
          x="4"
          y="132"
          width="892"
          height="28"
          rx="14"
          fill="url(#steel)"
          stroke="#7991ac"
        />
        <path
          d="M20 146H880"
          stroke="#101c2e"
          strokeWidth="15"
          strokeLinecap="round"
        />
        <path
          d="M20 146H880"
          stroke="#607f98"
          strokeWidth="7"
          strokeDasharray="10 15"
          strokeDashoffset={-shift}
        />
        <rect x="817" y="162" width="66" height="23" rx="4" fill="#793647" />
        <text x="850" y="178" textAnchor="middle" fontSize="13" fill="white">
          REJECT
        </text>
        <text
          x="850"
          y="27"
          textAnchor="middle"
          fontSize="16"
          fill={qc === "Pass" ? "#48e3c6" : "#ff957e"}
        >
          QC
        </text>
        {Array.from({ length: 10 }, (_, k) => k - 1).map((i) => {
          const fault = i === 8 ? qc : i === 7 ? upcoming : "Pass";
          if (i === 8 && fault !== "Pass" && u >= 0.75) return null;
          const x = 50 + 100 * i + (i === 8 && fault !== "Pass" ? 0 : shift);
          const h =
            i < 3
              ? 0
              : i === 3
                ? level * 36
                : fault === "Underfill"
                  ? 30.24
                  : 36;
          return (
            <g
              key={i}
              transform={`translate(${x} ${i === 8 ? push * 47 : 0})`}
              opacity={clamp(Math.min(x, 900 - x) / 28)}
            >
              <path
                d="M-7 74h14v12l9 9v32q0 5-5 5h-22q-5 0-5-5V95l9-9Z"
                stroke={fault === "Pass" ? "#99cce3" : "#ff7755"}
                strokeWidth="2"
                fill="#7ddcfc"
                fillOpacity=".13"
              />
              <rect
                x="-14"
                y={130 - h}
                width="28"
                height={h}
                rx="3"
                fill="url(#water)"
              />
              <path
                d="M-10 99v23"
                stroke="white"
                opacity=".55"
                strokeWidth="3"
              />
              {((i > 6 && fault !== "Missing cap") ||
                (i === 6 && capProgress >= 0.5)) && (
                <rect
                  x="-10"
                  y="69"
                  width="20"
                  height="9"
                  rx="2"
                  fill="#78aaff"
                />
              )}
            </g>
          );
        })}
        {level > 0 && level < 1 && (
          <path
            d={`M350 ${59 + press}V${130 - level * 36}`}
            stroke="#50e7db"
            strokeWidth="5"
          />
        )}
        <text x="50" y="54" fill="#99afc9" fontSize="15">
          IN →
        </text>
        <text x="794" y="54" fill="#99afc9" fontSize="15">
          OUT →
        </text>
      </svg>
      <div className="tabs">
        {stations.map((n, i) => (
          <button key={n} aria-pressed={i === id} onClick={() => choose(i)}>
            <small>M-0{i + 1}</small>
            {n}
          </button>
        ))}
      </div>
    </article>
  );
}
