// src/components/Insights/WeeklyReport.tsx
// Plain English behavioral report derived purely from props.
// Zero API calls, zero hooks — all logic from props data.
import React from "react";
import type { AttentionDNA, RuleLogEntry } from "../../types/index";
import "./Insights.css";

interface WeeklyReportProps {
  dna: AttentionDNA;
  entries: RuleLogEntry[];
}

function extractDate(ts: string): string {
  return ts.split(" ")[0] ?? ts;
}

function countByDay(entries: RuleLogEntry[], state: string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const e of entries) {
    if (e.state === state) {
      const day = extractDate(e.timestamp);
      counts[day] = (counts[day] ?? 0) + 1;
    }
  }
  return counts;
}

function topDay(counts: Record<string, number>): string | null {
  let best: string | null = null;
  let max = 0;
  for (const [day, n] of Object.entries(counts)) {
    if (n > max) {
      max = n;
      best = day;
    }
  }
  return best;
}

function deriveSuggestion(dna: AttentionDNA): string {
  if (dna.peak_focus_hour > 17) {
    return "Consider moving deep work to morning hours";
  }
  if (dna.avg_switches_per_hour > 10) {
    return "Try reducing app switching — aim for under 5 per hour";
  }
  if (dna.focus_consistency_score < 0.5) {
    return "Your focus consistency needs improvement — try the Pomodoro technique";
  }
  if (dna.total_idle_hours > dna.total_deep_work_hours) {
    return "Idle time exceeds deep work — check for Ghost Focus patterns";
  }
  return "Great consistency — keep your current routine";
}

function deriveImprovement(entries: RuleLogEntry[]): string {
  const now = new Date();
  const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

  let thisWeek = 0;
  let lastWeek = 0;
  for (const e of entries) {
    if (e.state !== "Deep_Work") continue;
    const d = new Date(e.timestamp.replace(" ", "T"));
    if (d >= oneWeekAgo) {
      thisWeek++;
    } else if (d >= twoWeeksAgo) {
      lastWeek++;
    }
  }

  if (lastWeek === 0) {
    return thisWeek > 0 ? "First week of data — keep going!" : "No data yet";
  }
  const pct = Math.round(((thisWeek - lastWeek) / lastWeek) * 100);
  if (pct >= 0) return `Up ${pct}% from last week`;
  return `Down ${Math.abs(pct)}% from last week`;
}

export const WeeklyReport: React.FC<WeeklyReportProps> = ({ dna, entries }) => {
  const deepWorkDays = countByDay(entries, "Deep_Work");
  const idleDays = countByDay(entries, "Idle_Away");
  const bestDay = topDay(deepWorkDays);
  const worstDay = topDay(idleDays);
  const improvement = deriveImprovement(entries);
  const suggestion = deriveSuggestion(dna);

  const cards = [
    { icon: "📅", title: "Best Focus Day", body: bestDay ?? "Not enough data" },
    { icon: "😴", title: "Most Idle Day", body: worstDay ?? "Not enough data" },
    { icon: "📈", title: "Week-over-Week", body: improvement },
    { icon: "💡", title: "Suggestion", body: suggestion },
  ];

  return (
    <div className="ins-report-grid">
      {cards.map((card) => (
        <div key={card.title} className="glass-card ins-report-card">
          <div className="ins-report-card-header">
            <span className="ins-report-card-icon">{card.icon}</span>
            <span className="ins-report-card-title">{card.title}</span>
          </div>
          <p className="ins-report-card-body">{card.body}</p>
        </div>
      ))}
    </div>
  );
};
