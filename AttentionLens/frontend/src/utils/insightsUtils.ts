import { INSIGHTS_CONSTANTS } from '../constants/blueprint';

/**
 * Converts a 24-hour number (0–23) into a readable range string.
 * Example: 9 → "9:00 AM - 10:00 AM"
 */
export function formatPeakHour(hour: number): string {
  const fmt = (h: number): string => {
    const normalized = ((h % 24) + 24) % 24;
    if (normalized === 0) return '12:00 AM';
    if (normalized < 12) return `${normalized}:00 AM`;
    if (normalized === 12) return '12:00 PM';
    return `${normalized - 12}:00 PM`;
  };
  return `${fmt(hour)} - ${fmt(hour + 1)}`;
}

/**
 * Returns a human-readable label for a calculated state.
 *   "Deep_Work"        → "Deep Work"
 *   "Idle_Away"        → "Idle / Away"
 *   "Passive_Leisure"  → "Passive Leisure"
 *   "Pondering"        → "Pondering"
 *   anything else      → state as-is
 */
export function formatState(state: string): string {
  switch (state) {
    case 'Deep_Work':
      return 'Deep Work';
    case 'Idle_Away':
      return 'Idle / Away';
    case 'Passive_Leisure':
      return 'Passive Leisure';
    case 'Pondering':
      return 'Pondering';
    default:
      return state;
  }
}

/**
 * Returns a risk level label based on the 0.0–1.0 score.
 *   0.0–0.3 → "Low"
 *   0.3–0.6 → "Medium"
 *   0.6–0.8 → "High"
 *   0.8–1.0 → "Critical"
 */
export function formatRiskLevel(score: number): string {
  if (score < 0.3) return 'Low';
  if (score < 0.6) return 'Medium';
  if (score < 0.8) return 'High';
  return 'Critical';
}

/**
 * Calculates ML weight from session count.
 * min(MAX_ML_WEIGHT, sessionCount / 500)
 */
export function calculateMLWeight(sessionCount: number): number {
  return Math.min(INSIGHTS_CONSTANTS.MAX_ML_WEIGHT, sessionCount / 500);
}

/**
 * Calculates sessions remaining until the next retrain checkpoint.
 * Returns 0 if the session count hasn't yet reached the first threshold.
 */
export function sessionsUntilRetrain(sessionCount: number): number {
  if (sessionCount < INSIGHTS_CONSTANTS.FIRST_RETRAIN_THRESHOLD) {
    return INSIGHTS_CONSTANTS.FIRST_RETRAIN_THRESHOLD - sessionCount;
  }
  const remainder = sessionCount % 100;
  return remainder === 0 ? 0 : 100 - remainder;
}
