// src/components/RiskDial/RiskDial.tsx
// SVG semi-circle arc dial. Score 0–1 maps to 0–180°.
// Colors: teal (<0.4), amber (0.4–0.74), red (>=0.75).
// Enlarged with glow effects for prominence.
import React from "react";
import type { RiskDialProps } from "../../types";

function dialColor(score: number): string {
  if (score >= 0.75) return "#ff4d6d";
  if (score >= 0.40) return "#ffbf00";
  return "#00d4aa";
}

function dialGlow(score: number): string {
  if (score >= 0.75) return "rgba(255, 77, 109, 0.4)";
  if (score >= 0.40) return "rgba(255, 191, 0, 0.3)";
  return "rgba(0, 212, 170, 0.3)";
}

export const RiskDial: React.FC<RiskDialProps> = ({ score }) => {
  const clamped  = Math.max(0, Math.min(1, score));
  const angleDeg = clamped * 180;
  const R = 80;
  const cx = 100; const cy = 95;

  // Arc end point from –180° (left) sweeping clockwise to 0° (right)
  const startRad = Math.PI;
  const endRad   = Math.PI - (angleDeg * Math.PI) / 180;
  const x1 = cx + R * Math.cos(startRad);
  const y1 = cy + R * Math.sin(startRad);
  const x2 = cx + R * Math.cos(endRad);
  const y2 = cy + R * Math.sin(endRad);
  const largeArc = angleDeg > 180 ? 1 : 0;
  const color = dialColor(clamped);
  const glow  = dialGlow(clamped);
  const pct   = Math.round(clamped * 100);
  const isHigh = clamped >= 0.75;

  return (
    <div style={{ position: "relative", display: "inline-flex", flexDirection: "column", alignItems: "center" }}>
      {/* Glow backdrop */}
      <div style={{
        position: "absolute",
        top: "50%", left: "50%",
        transform: "translate(-50%, -60%)",
        width: "140px", height: "100px",
        borderRadius: "50%",
        background: `radial-gradient(ellipse, ${glow} 0%, transparent 70%)`,
        filter: "blur(20px)",
        animation: isHigh ? "pulseGlow 2s ease-in-out infinite" : undefined,
        transition: "background 0.7s ease",
        pointerEvents: "none",
      }} />

      <svg width="200" height="120" viewBox="0 0 200 120" aria-label={`Risk ${pct}%`}
        style={{ position: "relative", zIndex: 1 }}>
        {/* Track */}
        <path d={`M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}`}
          fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="14" strokeLinecap="round" />
        {/* Fill */}
        {angleDeg > 0 && (
          <path d={`M ${x1} ${y1} A ${R} ${R} 0 ${largeArc} 1 ${x2} ${y2}`}
            fill="none" stroke={color} strokeWidth="14" strokeLinecap="round"
            style={{
              transition: "all 0.7s ease",
              filter: `drop-shadow(0 0 8px ${glow})`,
            }} />
        )}
        {/* Score */}
        <text x={cx} y={cy - 14} textAnchor="middle"
          fontSize="36" fontWeight="700" fill={color}
          style={{ transition: "fill 0.3s", fontFamily: "Outfit, sans-serif" }}>
          {pct}%
        </text>
        <text x={cx} y={cy + 4} textAnchor="middle"
          fontSize="10" fill="rgba(255,255,255,0.35)" letterSpacing="2.5"
          style={{ fontFamily: "Inter, sans-serif" }}>
          RISK SCORE
        </text>
      </svg>
    </div>
  );
};
