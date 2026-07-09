// src/pages/Analytics.tsx
// Page 2 — Analytics dashboard. Fetches data via useAnalytics hook and renders
// chart components + textual insights panel in a responsive layout.

import { useAnalytics } from "../hooks/useAnalytics";
import { PeakHoursHeatmap } from "../components/Analytics/PeakHoursHeatmap";
import { FocusQualityChart } from "../components/Analytics/FocusQualityChart";
import { ContextSwitchBar } from "../components/Analytics/ContextSwitchBar";
import { WeeklyTrendCard } from "../components/Analytics/WeeklyTrendCard";
import { InsightsPanel } from "../components/Analytics/InsightsPanel";
import "./Analytics.css";

export function Analytics() {
  const { data, isLoading, isError } = useAnalytics(7);

  const hasData = data && (
    data.peak_hours.length > 0 ||
    data.daily_scores.length > 0 ||
    data.context_switches.length > 0
  );

  return (
    <div className="analytics-page">
      {/* Header */}
      <div className="analytics-header">
        <div>
          <h1 className="analytics-title">Analytics</h1>
          <p className="analytics-subtitle">Last 7 days · Focus quality, patterns & insights</p>
        </div>
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="analytics-grid">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="analytics-skeleton" />
          ))}
        </div>
      )}

      {/* Error state */}
      {isError && (
        <div className="analytics-grid">
          <div className="analytics-empty">
            <div className="analytics-empty-icon">⚠️</div>
            <p className="analytics-empty-title">Unable to load analytics</p>
            <p className="analytics-empty-desc">
              Make sure the AttentionLens engine is running.
            </p>
          </div>
        </div>
      )}

      {/* Empty state */}
      {data && !hasData && (
        <div className="analytics-grid">
          <div className="analytics-empty">
            <div className="analytics-empty-icon">📊</div>
            <p className="analytics-empty-title">No data yet</p>
            <p className="analytics-empty-desc">
              Analytics will appear here once AttentionLens has tracked a few sessions.
              Keep working — data builds over time.
            </p>
          </div>
        </div>
      )}

      {/* Data loaded */}
      {data && hasData && (
        <>
          {/* Insights section — full width above charts */}
          <InsightsPanel data={data.insights} />

          {/* Section label */}
          <h2 className="analytics-section-title" style={{ marginTop: "24px" }}>
            Charts & Trends
          </h2>

          {/* Charts grid */}
          <div className="analytics-grid">
            <PeakHoursHeatmap data={data.peak_hours} />
            <FocusQualityChart data={data.daily_scores} />
            <ContextSwitchBar data={data.context_switches} />
            <WeeklyTrendCard data={data.weekly_trend} />
          </div>
        </>
      )}
    </div>
  );
}
