// src/constants.ts
// Single source of truth for all thresholds and magic numbers.
// Import from here — never hardcode these values in components or hooks.

/** How often /live-status is polled (milliseconds). */
export const POLL_INTERVAL_MS = 5_000;

/** Seconds that elapse between each poll tick. */
export const POLL_INTERVAL_SEC = 5;

/** Number of polls representing 1 minute (1 × 60 / 5 = 12). */
export const ON_TRACK_WINDOW_POLLS = 12;

/** Number of polls representing 2 minutes (2 × 60 / 5 = 24). */
export const SLOWING_DOWN_MAX_POLLS = 24;

/** Consecutive idle/leisure polls before triggering off-track modal (10 min). */
export const OFF_TRACK_IDLE_POLLS = 120;

/** Risk score threshold for "high risk". */
export const HIGH_RISK_THRESHOLD = 0.75;

/** Consecutive high-risk polls before triggering off-track modal. */
export const HIGH_RISK_CONSECUTIVE_POLLS = 3;

/** The current_state value that counts as deep work. */
export const DEEP_WORK_STATE = "Deep_Work";

/** States considered idle / off-task. */
export const IDLE_STATES: readonly string[] = ["Idle_Away", "Passive_Leisure"];

/** Three consecutive minutes of high risk for the AlertBanner (existing feature). */
export const ALERT_BANNER_DELAY_MS = 3 * 60 * 1000;
