// src/types/index.ts
// Single source of truth for all TypeScript interfaces.

// ── API response shapes ──────────────────────────────────────────────────────

export interface LiveStatus {
  timestamp: string;
  active_process: string;
  active_window_title: string;
  current_state: string;
  risk_score: number;
  fired_protocol: string | null;
  data_quality: string;
}

export interface SessionBlock {
  start_time: string;
  end_time: string;
  state: string;
  risk_score: number;
  primary_process: string;
}

export interface DailySummary {
  date: string;
  sessions: SessionBlock[];
  deep_work_minutes: number;
  idle_minutes: number;
  model_session_count: number;
  model_last_trained: string | null;
}

export interface HealthStatus {
  status: string;
  port: number;
}

export interface AlertInfo {
  actionable_prompt: string;
  suggested_action: string;
}

// ── Component prop shapes ────────────────────────────────────────────────────

export interface RiskDialProps { score: number }
export interface StateTagProps { state: string }
export interface AlertBannerProps { risk: number; alert: AlertInfo | null; sinceMs: number }
export interface TimelineProps { sessions: SessionBlock[] }
export interface ModelStatusProps { health: HealthStatus | undefined; summary: DailySummary | undefined }

// ── Today's Tasks ────────────────────────────────────────────────────────────

export interface Task {
  id: string;
  name: string;
  targetMinutes: number;
  earnedMinutes: number;    // accumulated deep work minutes (tracked per-poll)
  completed: boolean;
  isActive: boolean;        // only one task active at a time
  addedAt: number;          // Date.now() timestamp
}

export type TaskTrackingStatus = "on-track" | "slowing-down" | "off-track";

// ── Hook return types ────────────────────────────────────────────────────────

export interface UseTasksReturn {
  tasks: Task[];
  activeTask: Task | null;
  addTask: (name: string, targetMinutes: number) => void;
  removeTask: (id: string) => void;
  toggleComplete: (id: string) => void;
  setActiveTask: (id: string | null) => void;
  incrementEarnedMinutes: (id: string, seconds: number) => void;
}

export interface OffTrackModalState {
  visible: boolean;
  taskName: string;
  minutesLost: number;
}

export interface UseTaskTrackerReturn {
  taskStatuses: Record<string, TaskTrackingStatus>;
  offTrackModal: OffTrackModalState;
  dismissOffTrack: () => void;
}

// ── Updated component prop shapes ────────────────────────────────────────────

export interface DashboardProps {
  status: LiveStatus | undefined;
  isLoading: boolean;
  activeTaskName?: string;
  activeTaskStatus?: TaskTrackingStatus;
  isCountingDeepWork?: boolean;
}

export interface TaskPanelProps {
  tasks: Task[];
  activeTaskId: string | null;
  taskStatuses: Record<string, TaskTrackingStatus>;
  onAddTask: (name: string, targetMinutes: number) => void;
  onRemoveTask: (id: string) => void;
  onToggleComplete: (id: string) => void;
  onSetActiveTask: (id: string | null) => void;
}

export interface OffTrackPopupProps {
  visible: boolean;
  taskName: string;
  minutesLost: number;
  onDismiss: () => void;
}

// ── Analytics API response shapes ────────────────────────────────────────────

export interface PeakHourEntry {
  hour: number;
  quality: number;
  deep_work_count: number;
}

export interface DailyScoreEntry {
  date: string;
  quality: number;
  deep_work_count: number;
}

export interface ContextSwitchEntry {
  date: string;
  total: number;
  high_cost: number;
}

export interface WeeklyTrend {
  current_avg_minutes: number;
  previous_avg_minutes: number;
  percent_change: number;
  direction: "improving" | "declining" | "stable";
}

export interface FocusWindow {
  hour: number;
  quality: number;
  label: string;
}

export interface DistractorEntry {
  process: string;
  session_count: number;
  avg_risk: number;
}

export interface InsightTip {
  icon: string;
  title: string;
  body: string;
}

export interface InsightsData {
  best_focus_window: FocusWindow | null;
  worst_focus_window: FocusWindow | null;
  top_distractors: DistractorEntry[];
  focus_streak_minutes: number;
  tips: InsightTip[];
}

export interface AnalyticsResponse {
  peak_hours: PeakHourEntry[];
  daily_scores: DailyScoreEntry[];
  context_switches: ContextSwitchEntry[];
  weekly_trend: WeeklyTrend;
  insights: InsightsData;
}

// ── Blueprint types ──────────────────────────────────────────────────────────

export interface PlannedTask {
  id: string;
  name: string;
  targetMinutes: number;
  createdAt: string;
  completedMinutes: number;
  status: 'not-started' | 'on-track' | 'behind' | 'at-risk' | 'done';
  isActive: boolean;
}

export interface PacePrediction {
  taskId: string;
  estimatedFinishTime: Date | null;
  focusRateRequired: number;
  isRealistic: boolean;
  minutesRemaining: number;
}

export interface TodayBreakdown {
  process_breakdown: ProcessStat[];
  total_deep_work_minutes: number;
  total_idle_minutes: number;
  total_leisure_minutes: number;
  leaked_time: LeakedApp[];
}

export interface ProcessStat {
  process: string;
  category: string;
  total_minutes: number;
  deep_work_minutes: number;
  idle_minutes: number;
  leisure_minutes: number;
}

export interface LeakedApp {
  app: string;
  minutes: number;
  category: string;
}

export interface AttentionDNA {
  peak_focus_hour: number;
  avg_session_length_minutes: number;
  best_app: string;
  worst_app: string;
  avg_switches_per_hour: number;
  total_sessions_recorded: number;
  total_deep_work_hours: number;
  total_idle_hours: number;
  focus_consistency_score: number;
}

export interface RuleLogEntry {
  timestamp: string;
  process: string;
  state: string;
  risk_score: number;
  category: string;
}

export interface RuleLogResponse {
  entries: RuleLogEntry[];
  total_count: number;
}

export interface InsightsData {
  dna: AttentionDNA;
  ruleLog: RuleLogResponse;
}
