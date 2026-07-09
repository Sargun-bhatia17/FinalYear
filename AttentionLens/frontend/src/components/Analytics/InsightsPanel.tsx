// src/components/Analytics/InsightsPanel.tsx
// Full-width insights panel with focus windows, top distractors,
// focus streak, and actionable productivity tips derived from real data.

import { Clock, Flame, Shield, AlertTriangle } from "lucide-react";
import type { InsightsData } from "../../types";

interface Props {
  data: InsightsData;
}

export function InsightsPanel({ data }: Props) {
  const { best_focus_window, worst_focus_window, top_distractors, focus_streak_minutes, tips } = data;

  const hasAnyInsight = best_focus_window || worst_focus_window || top_distractors.length > 0 || tips.length > 0;
  if (!hasAnyInsight) return null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px", animation: "slideUp 0.4s ease 0.3s both" }}>

      {/* ── Focus Windows + Streak Row ────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px" }}>

        {/* Best Focus Window */}
        {best_focus_window && (
          <div className="glass-card" style={{ padding: "1.25rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
              <div style={{
                width: "32px", height: "32px", borderRadius: "10px",
                background: "rgba(0, 212, 170, 0.1)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <Clock size={16} style={{ color: "var(--accent-teal)" }} />
              </div>
              <div>
                <p style={{
                  fontSize: "0.65rem", fontWeight: 600, color: "var(--text-muted)",
                  textTransform: "uppercase", letterSpacing: "1px",
                }}>Best Focus</p>
              </div>
            </div>
            <p style={{
              fontSize: "1.3rem", fontWeight: 700, fontFamily: "Outfit, sans-serif",
              color: "var(--accent-teal)",
              textShadow: "0 0 20px var(--glow-teal)",
              marginBottom: "4px",
            }}>
              {best_focus_window.label}
            </p>
            <p style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>
              {Math.round(best_focus_window.quality * 100)}% quality · Your sharpest window
            </p>
          </div>
        )}

        {/* Worst Focus Window */}
        {worst_focus_window && (
          <div className="glass-card" style={{ padding: "1.25rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
              <div style={{
                width: "32px", height: "32px", borderRadius: "10px",
                background: "rgba(255, 77, 109, 0.1)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <AlertTriangle size={16} style={{ color: "var(--accent-rose)" }} />
              </div>
              <div>
                <p style={{
                  fontSize: "0.65rem", fontWeight: 600, color: "var(--text-muted)",
                  textTransform: "uppercase", letterSpacing: "1px",
                }}>Distraction Zone</p>
              </div>
            </div>
            <p style={{
              fontSize: "1.3rem", fontWeight: 700, fontFamily: "Outfit, sans-serif",
              color: "var(--accent-rose)",
              textShadow: "0 0 20px var(--glow-rose)",
              marginBottom: "4px",
            }}>
              {worst_focus_window.label}
            </p>
            <p style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>
              {Math.round(worst_focus_window.quality * 100)}% quality · Schedule breaks here
            </p>
          </div>
        )}

        {/* Focus Streak */}
        <div className="glass-card" style={{ padding: "1.25rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
            <div style={{
              width: "32px", height: "32px", borderRadius: "10px",
              background: "rgba(255, 191, 0, 0.1)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Flame size={16} style={{ color: "var(--accent-amber)" }} />
            </div>
            <div>
              <p style={{
                fontSize: "0.65rem", fontWeight: 600, color: "var(--text-muted)",
                textTransform: "uppercase", letterSpacing: "1px",
              }}>Focus Streak</p>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: "6px" }}>
            <p style={{
              fontSize: "2rem", fontWeight: 700, fontFamily: "Outfit, sans-serif",
              color: "var(--accent-amber)",
              textShadow: "0 0 20px var(--glow-amber)",
              lineHeight: 1,
            }}>
              {focus_streak_minutes}
            </p>
            <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>min</span>
          </div>
          <p style={{ fontSize: "0.72rem", color: "var(--text-secondary)", marginTop: "4px" }}>
            Longest unbroken deep work block
          </p>
        </div>
      </div>

      {/* ── Top Distractors ───────────────────────────────────────── */}
      {top_distractors.length > 0 && (
        <div className="glass-card" style={{ padding: "1.25rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px" }}>
            <Shield size={14} style={{ color: "var(--accent-rose)" }} />
            <h2 style={{
              fontSize: "0.7rem", fontWeight: 600, color: "var(--text-muted)",
              textTransform: "uppercase", letterSpacing: "1.5px",
              fontFamily: "Outfit, sans-serif",
            }}>
              Top Distractors
            </h2>
          </div>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
            {top_distractors.map((d) => {
              const name = d.process.replace(".exe", "").replace(".app", "");
              const riskPct = Math.round(d.avg_risk * 100);
              return (
                <div
                  key={d.process}
                  style={{
                    display: "flex", alignItems: "center", gap: "10px",
                    padding: "8px 14px", borderRadius: "10px",
                    background: "rgba(255, 77, 109, 0.06)",
                    border: "1px solid rgba(255, 77, 109, 0.12)",
                  }}
                >
                  <div>
                    <p style={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--text-primary)", textTransform: "capitalize" }}>
                      {name}
                    </p>
                    <p style={{ fontSize: "0.65rem", color: "var(--text-muted)" }}>
                      {d.session_count} sessions · {riskPct}% risk
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Actionable Tips ────────────────────────────────────────── */}
      {tips.length > 0 && (
        <div className="glass-card" style={{ padding: "1.25rem" }}>
          <h2 style={{
            fontSize: "0.7rem", fontWeight: 600, color: "var(--text-muted)",
            textTransform: "uppercase", letterSpacing: "1.5px", marginBottom: "14px",
            fontFamily: "Outfit, sans-serif",
          }}>
            💡 Personalized Tips
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {tips.map((tip, idx) => (
              <div
                key={idx}
                style={{
                  display: "flex", gap: "12px", alignItems: "flex-start",
                  padding: "12px 14px", borderRadius: "10px",
                  background: "var(--bg-elevated)",
                  border: "1px solid var(--border-subtle)",
                  transition: "border-color 0.2s ease",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = "var(--border-active)")}
                onMouseLeave={(e) => (e.currentTarget.style.borderColor = "var(--border-subtle)")}
              >
                <span style={{ fontSize: "1.2rem", flexShrink: 0, marginTop: "1px" }}>{tip.icon}</span>
                <div>
                  <p style={{
                    fontSize: "0.8rem", fontWeight: 600, color: "var(--text-primary)",
                    marginBottom: "4px", fontFamily: "Outfit, sans-serif",
                  }}>
                    {tip.title}
                  </p>
                  <p style={{
                    fontSize: "0.73rem", color: "var(--text-secondary)",
                    lineHeight: 1.5,
                  }}>
                    {tip.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
