// src/components/Insights/Insights.tsx
// Page container — calls useInsights() hook, passes data as props. Zero calculations here.
import React from "react";
import { useInsights } from "../../hooks/useInsights";
import { AttentionDNA } from "./AttentionDNA";
import { RuleEngineLog } from "./RuleEngineLog";
import { MLModelProgress } from "./MLModelProgress";
import { WeeklyReport } from "./WeeklyReport";
import { Brain } from "lucide-react";
import "./Insights.css";

export const Insights: React.FC = () => {
  const { dna, ruleLog, loading, error } = useInsights();

  return (
    <main className="ins-container">
      {/* Page header */}
      <div className="ins-page-header">
        <h1 className="ins-page-title">
          <Brain size={20} className="ins-page-title-icon" />
          Insights
        </h1>
        <p className="ins-page-subtitle">
          Your behavioral profile, model status, and rule engine activity
        </p>
      </div>

      {/* Error banner — still renders last known data below */}
      {error && (
        <div className="ins-error-banner">
          <span className="ins-error-icon">⚠️</span>
          <span>{error}</span>
        </div>
      )}

      {/* Loading spinner */}
      {loading && (
        <div className="ins-loading">
          <div className="ins-spinner" />
          <p>Loading insights…</p>
        </div>
      )}

      {/* Empty state */}
      {!loading && dna === null && (
        <div className="glass-card ins-empty-state ins-empty-hero">
          <span className="ins-empty-icon">🧬</span>
          <p>Start using AttentionLens to generate insights</p>
        </div>
      )}

      {/* Main content — two column layout */}
      {dna !== null && (
        <div className="ins-grid">
          {/* Left column (60%) */}
          <div className="ins-col-left">
            <h2 className="ins-section-header">
              <span className="ins-section-icon">🧬</span>
              Your Attention DNA
            </h2>
            <AttentionDNA dna={dna} />

            <h2 className="ins-section-header">
              <span className="ins-section-icon">📊</span>
              Weekly Behavioral Report
            </h2>
            <WeeklyReport
              dna={dna}
              entries={ruleLog?.entries ?? []}
            />
          </div>

          {/* Right column (40%) */}
          <div className="ins-col-right">
            <h2 className="ins-section-header">
              <span className="ins-section-icon">🤖</span>
              ML Model Progress
            </h2>
            <MLModelProgress
              sessionCount={dna.total_sessions_recorded}
              lastTrained={null}
            />

            <h2 className="ins-section-header">
              <span className="ins-section-icon">⚙️</span>
              Rule Engine Activity Log
            </h2>
            <RuleEngineLog
              entries={ruleLog?.entries ?? []}
              totalCount={ruleLog?.total_count ?? 0}
            />
          </div>
        </div>
      )}
    </main>
  );
};
