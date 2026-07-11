// src/components/Insights/AttentionDNA.tsx
// 3×3 stat card grid showing the user's all-time attention profile.
// Zero logic in JSX — all formatting via insightsUtils.
import React from "react";
import type { AttentionDNA as AttentionDNAType } from "../../types/index";
import { formatPeakHour } from "../../utils/insightsUtils";
import "./Insights.css";

interface AttentionDNAProps {
  dna: AttentionDNAType;
}

const STAT_CARDS = (dna: AttentionDNAType) => [
  { icon: "⚡", label: "Peak Focus Hour", value: formatPeakHour(dna.peak_focus_hour) },
  { icon: "🔋", label: "Avg Session Length", value: `${dna.avg_session_length_minutes.toFixed(1)} min` },
  { icon: "🎯", label: "Most Productive App", value: dna.best_app },
  { icon: "⚠️", label: "Biggest Time Leak", value: dna.worst_app },
  { icon: "🔄", label: "Switches Per Hour", value: dna.avg_switches_per_hour.toFixed(1) },
  { icon: "📊", label: "Sessions Recorded", value: dna.total_sessions_recorded },
  { icon: "💚", label: "Total Deep Work", value: `${dna.total_deep_work_hours.toFixed(1)}h` },
  { icon: "💤", label: "Total Idle Time", value: `${dna.total_idle_hours.toFixed(1)}h` },
  { icon: "🏆", label: "Focus Consistency", value: `${(dna.focus_consistency_score * 100).toFixed(0)}%` },
];

function isAllZero(dna: AttentionDNAType): boolean {
  return (
    dna.peak_focus_hour === 0 &&
    dna.avg_session_length_minutes === 0 &&
    dna.avg_switches_per_hour === 0 &&
    dna.total_sessions_recorded === 0 &&
    dna.total_deep_work_hours === 0 &&
    dna.total_idle_hours === 0 &&
    dna.focus_consistency_score === 0
  );
}

export const AttentionDNA: React.FC<AttentionDNAProps> = ({ dna }) => {
  if (isAllZero(dna)) {
    return (
      <div className="glass-card ins-empty-state">
        <span className="ins-empty-icon">🧬</span>
        <p>Not enough data yet — keep using AttentionLens</p>
      </div>
    );
  }

  const cards = STAT_CARDS(dna);

  return (
    <div className="ins-dna-grid">
      {cards.map((card) => (
        <div key={card.label} className="glass-card ins-stat-card">
          <span className="ins-stat-icon">{card.icon}</span>
          <span className="ins-stat-label">{card.label}</span>
          <span className="ins-stat-value">{card.value}</span>
        </div>
      ))}
    </div>
  );
};
