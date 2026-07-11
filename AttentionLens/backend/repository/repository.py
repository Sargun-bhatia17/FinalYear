"""
repository.py (Revised Phase 1, Step 1.3)
------------------------------------------
DataRepository: The single gateway between all backend logic and the SQLite database.

Code quality contract:
  - Context manager (``__enter__`` / ``__exit__``)
  - Single persistent ``sqlite3.Connection`` (check_same_thread=False, isolation_level=None)
  - Every public method is fully type-annotated
  - No bare ``except:`` — only specific exception types
  - Parameterized queries exclusively (``?`` placeholders, never string formatting)
  - Methods are 15-30 lines max; longer logic is extracted to private helpers
  - ``logging`` module only — zero ``print()`` statements
  - Zero module-level side effects; instantiation is the only trigger

Usage::

    from backend.repository.repository import DataRepository

    with DataRepository() as repo:
        row_id = repo.insert_raw_event("Code.exe", "main.py - VSCode", 42, 3, -240)
        events = repo.get_last_n_minutes_events(5)
"""

from __future__ import annotations

import json
import logging
import sqlite3
from pathlib import Path
from typing import Optional

from backend.repository.db_init import initialize, get_db_path, get_seeds_path
from backend.repository.models import SessionRecord, RawEventRecord
from backend.utils.errors import retry_on_failure, DatabaseLockedError

logger = logging.getLogger(__name__)


class DataRepository:
    """
    Repository-pattern gateway to the AttentionLens SQLite database.

    Implements the context-manager protocol for deterministic cleanup.
    All SQL uses parameterized ``?`` placeholders — never string interpolation.
    """

    # ── Lifecycle ─────────────────────────────────────────────────────────────

    def __init__(self, db_path: Optional[str] = None) -> None:
        """
        Opens (or creates) the database and establishes a persistent connection.

        Args:
            db_path: Optional override to the database file path.
                     Defaults to ``data/attention_lens.db`` via db_init.
        """
        self._db_path: str = initialize(db_path)
        self._conn: sqlite3.Connection = self._open_connection()
        logger.info("DataRepository initialized — db: %s", self._db_path)

    def _open_connection(self) -> sqlite3.Connection:
        """Creates the single persistent connection with required settings."""
        conn = sqlite3.connect(
            self._db_path,
            check_same_thread=False,
            isolation_level=None,       # autocommit OFF — we use explicit tx
        )
        conn.row_factory = sqlite3.Row
        # Re-apply pragmas on the persistent connection
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("PRAGMA synchronous=NORMAL;")
        conn.execute("PRAGMA foreign_keys=ON;")
        conn.execute("PRAGMA cache_size=-16000;")
        return conn

    def __enter__(self) -> DataRepository:
        """Context-manager entry — returns self."""
        return self

    def __exit__(self, exc_type: type | None, exc_val: BaseException | None,
                 exc_tb: object | None) -> None:
        """Context-manager exit — closes the persistent connection."""
        self.close()

    def close(self) -> None:
        """Explicitly closes the persistent database connection."""
        if self._conn:
            self._conn.close()
            logger.info("DataRepository connection closed.")

    @property
    def db_path(self) -> str:
        """Read-only access to the database file path."""
        return self._db_path

    # ── Raw Window Events ─────────────────────────────────────────────────────

    @retry_on_failure(retries=3, base_delay=0.5, exceptions=(sqlite3.OperationalError,))
    def insert_raw_event(
        self,
        process: str,
        title: str,
        keys: int,
        clicks: int,
        scroll: int,
    ) -> int:
        """
        Inserts a single 5-second raw polling record into raw_window_events.

        Args:
            process: Active process binary name (e.g., "Code.exe").
            title:   Active window title string.
            keys:    Number of keystrokes detected in this interval.
            clicks:  Number of mouse clicks detected in this interval.
            scroll:  Vertical scroll delta (pixels, signed integer).

        Returns:
            The auto-generated row ID of the inserted record.
        """
        cursor = self._conn.execute(
            """
            INSERT INTO raw_window_events
                (process_name, window_title, keystroke_count,
                 mouse_click_count, scroll_delta_y)
            VALUES (?, ?, ?, ?, ?)
            """,
            (process, title, keys, clicks, scroll),
        )
        self._conn.commit()
        row_id = cursor.lastrowid
        logger.debug("Inserted raw event id=%d process=%s", row_id, process)
        return row_id

    def get_last_n_minutes_events(self, n: int = 5) -> list[dict]:
        """
        Fetches raw_window_events from the last *n* minutes.

        Args:
            n: Number of minutes to look back (default 5).

        Returns:
            List of typed dicts (not raw tuples) with all event columns.
        """
        rows = self._conn.execute(
            """
            SELECT id, timestamp, process_name, window_title,
                   keystroke_count, mouse_click_count, scroll_delta_y
            FROM raw_window_events
            WHERE timestamp >= datetime('now', ?)
            ORDER BY timestamp ASC
            """,
            (f"-{n} minutes",),
        ).fetchall()

        return [self._row_to_event_dict(row) for row in rows]

    def _row_to_event_dict(self, row: sqlite3.Row) -> dict:
        """Converts a sqlite3.Row into a plain typed dict."""
        return {
            "id":                int(row["id"]),
            "timestamp":         str(row["timestamp"]),
            "process_name":      str(row["process_name"]),
            "window_title":      str(row["window_title"]),
            "keystroke_count":   int(row["keystroke_count"]),
            "mouse_click_count": int(row["mouse_click_count"]),
            "scroll_delta_y":    int(row["scroll_delta_y"]),
        }

    # ── Behavioral Sessions ───────────────────────────────────────────────────

    @retry_on_failure(retries=3, base_delay=0.5, exceptions=(sqlite3.OperationalError,))
    def insert_session(self, session: SessionRecord) -> int:
        """
        Inserts a completed 60-second behavioral session.

        Args:
            session: A ``SessionRecord`` dataclass (not raw args).

        Returns:
            The auto-generated row ID of the inserted session.
        """
        cursor = self._conn.execute(
            """
            INSERT INTO behavioral_sessions
                (start_time, end_time, primary_process, primary_category,
                 scroll_velocity, input_density, has_text_selection,
                 calculated_state, attention_risk_score)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            self._session_to_tuple(session),
        )
        self._conn.commit()
        row_id = cursor.lastrowid
        logger.debug("Inserted session id=%d state=%s", row_id, session.calculated_state)
        return row_id

    def _session_to_tuple(self, s: SessionRecord) -> tuple:
        """Extracts a SessionRecord into the column-ordered tuple for INSERT."""
        return (
            s.start_time, s.end_time, s.primary_process, s.primary_category,
            s.scroll_velocity, s.input_density, s.has_text_selection,
            s.calculated_state, s.attention_risk_score,
        )

    @retry_on_failure(retries=3, base_delay=0.5, exceptions=(sqlite3.OperationalError,))
    def update_session_state(self, session_id: int, new_state: str, risk_score: Optional[float] = None) -> None:
        """
        Retroactively corrects the calculated_state of a past session.
        Used exclusively by Protocol 4 — Rewriting History.

        Args:
            session_id: The row ID of the session to correct.
            new_state:  The corrected state string (e.g., "Deep Work" or "Idle_Away").
            risk_score: Optional risk score to set.
        """
        if risk_score is not None:
            self._conn.execute(
                "UPDATE behavioral_sessions SET calculated_state = ?, attention_risk_score = ? WHERE id = ?",
                (new_state, risk_score, session_id),
            )
        else:
            self._conn.execute(
                "UPDATE behavioral_sessions SET calculated_state = ? WHERE id = ?",
                (new_state, session_id),
            )
        self._conn.commit()
        logger.info("Rewrote session %d state -> %s (risk -> %s)", session_id, new_state, risk_score)

    @retry_on_failure(retries=3, base_delay=0.5, exceptions=(sqlite3.OperationalError,))
    def get_all_sessions(self, limit: int = 100) -> list[dict]:
        """
        Fetches the most recent behavioral sessions, newest first.

        Args:
            limit: Maximum number of rows to return (default 100).

        Returns:
            List of typed dicts with all session columns.
        """
        rows = self._conn.execute(
            """
            SELECT id, start_time, end_time, primary_process, primary_category,
                   scroll_velocity, input_density, has_text_selection,
                   calculated_state, attention_risk_score
            FROM behavioral_sessions
            ORDER BY id DESC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()

        return [self._row_to_session_dict(row) for row in rows]

    def _row_to_session_dict(self, row: sqlite3.Row) -> dict:
        """Converts a sqlite3.Row into a plain typed dict for sessions."""
        return {
            "id":                   int(row["id"]),
            "start_time":           str(row["start_time"]),
            "end_time":             str(row["end_time"]),
            "primary_process":      str(row["primary_process"]),
            "primary_category":     str(row["primary_category"]),
            "scroll_velocity":      float(row["scroll_velocity"]),
            "input_density":        float(row["input_density"]),
            "has_text_selection":   bool(row["has_text_selection"]),
            "calculated_state":     str(row["calculated_state"]),
            "attention_risk_score": float(row["attention_risk_score"]),
        }

    def get_session_count(self) -> int:
        """Returns the total number of behavioral sessions stored."""
        row = self._conn.execute("SELECT COUNT(*) FROM behavioral_sessions").fetchone()
        return int(row[0])

    def count_valid_sessions(self) -> int:
        """
        Returns the count of sessions usable for ML training.

        Excludes sessions with calculated_state='Unknown', which serve as a proxy
        for DataQuality.INSUFFICIENT (unknown sessions have insufficient signal
        and would add noise to the training set).
        """
        row = self._conn.execute(
            "SELECT COUNT(*) FROM behavioral_sessions WHERE calculated_state != 'Unknown'"
        ).fetchone()
        return int(row[0])

    def get_pending_unknown_sessions(self) -> list[dict]:
        """
        Fetches all sessions with calculated_state='Unknown', ordered oldest-first.

        These are sessions awaiting retroactive state resolution by Protocol P4.
        Returns the full session dict so the rule engine can inspect age and category.
        """
        rows = self._conn.execute(
            """
            SELECT id, start_time, end_time, primary_process, primary_category,
                   scroll_velocity, input_density, has_text_selection,
                   calculated_state, attention_risk_score
            FROM behavioral_sessions
            WHERE calculated_state = 'Unknown'
            ORDER BY start_time ASC
            """
        ).fetchall()
        return [self._row_to_session_dict(row) for row in rows]

    # ── Analytics Aggregations ────────────────────────────────────────────────

    def get_analytics_data(self, days: int = 7) -> dict:
        """
        Returns five analytics datasets derived from behavioral_sessions.

        Args:
            days: Number of days to look back (default 7).

        Returns:
            Dict with keys: peak_hours, daily_scores, context_switches,
            weekly_trend, insights.
        """
        peak = self._peak_hours(days)
        daily = self._daily_scores(days)
        ctx = self._context_switches(days)
        trend = self._weekly_trend(days)
        insights = self._compute_insights(days, peak, ctx, trend)
        return {
            "peak_hours":       peak,
            "daily_scores":     daily,
            "context_switches": ctx,
            "weekly_trend":     trend,
            "insights":         insights,
        }

    def _peak_hours(self, days: int) -> list[dict]:
        """Groups sessions by hour, returning avg quality and deep work count."""
        rows = self._conn.execute(
            """
            SELECT CAST(strftime('%H', start_time) AS INTEGER) AS hour,
                   AVG(1.0 - attention_risk_score)              AS quality,
                   SUM(CASE WHEN calculated_state = 'Deep_Work' THEN 1 ELSE 0 END) AS deep_work_count
            FROM behavioral_sessions
            WHERE start_time >= datetime('now', ?)
            GROUP BY hour
            ORDER BY hour
            """,
            (f"-{days} days",),
        ).fetchall()
        return [
            {"hour": int(r["hour"]), "quality": round(float(r["quality"]), 3),
             "deep_work_count": int(r["deep_work_count"])}
            for r in rows
        ]

    def _daily_scores(self, days: int) -> list[dict]:
        """Groups sessions by date, returning avg quality and deep work count."""
        rows = self._conn.execute(
            """
            SELECT date(start_time) AS day,
                   AVG(1.0 - attention_risk_score)              AS quality,
                   SUM(CASE WHEN calculated_state = 'Deep_Work' THEN 1 ELSE 0 END) AS deep_work_count
            FROM behavioral_sessions
            WHERE start_time >= datetime('now', ?)
            GROUP BY day
            ORDER BY day
            """,
            (f"-{days} days",),
        ).fetchall()
        return [
            {"date": str(r["day"]), "quality": round(float(r["quality"]), 3),
             "deep_work_count": int(r["deep_work_count"])}
            for r in rows
        ]

    def _context_switches(self, days: int) -> list[dict]:
        """
        Counts daily category transitions using LAG window function.
        Flags high-cost switches using DISTANCE_MATRIX from behavior_engine.
        """
        from backend.logic.behavior_engine import DISTANCE_MATRIX

        rows = self._conn.execute(
            """
            SELECT date(start_time) AS day,
                   primary_category,
                   LAG(primary_category) OVER (ORDER BY start_time) AS prev_category
            FROM behavioral_sessions
            WHERE start_time >= datetime('now', ?)
            ORDER BY start_time
            """,
            (f"-{days} days",),
        ).fetchall()

        daily: dict[str, dict] = {}
        for r in rows:
            day = str(r["day"])
            prev = r["prev_category"]
            curr = str(r["primary_category"])
            if daily.get(day) is None:
                daily[day] = {"date": day, "total": 0, "high_cost": 0}
            if prev is not None and str(prev) != curr:
                daily[day]["total"] += 1
                dist = DISTANCE_MATRIX.get((str(prev), curr), 0.5)
                if dist >= 1.0:
                    daily[day]["high_cost"] += 1

        return sorted(daily.values(), key=lambda d: d["date"])

    def _weekly_trend(self, days: int) -> dict:
        """
        Compares avg daily deep-work minutes: current period vs previous period.
        Each session is 60 seconds, so deep_work_minutes = count of Deep_Work sessions.
        """
        current = self._conn.execute(
            """
            SELECT date(start_time) AS day,
                   SUM(CASE WHEN calculated_state = 'Deep_Work' THEN 1 ELSE 0 END) AS dw_count
            FROM behavioral_sessions
            WHERE start_time >= datetime('now', ?)
            GROUP BY day
            """,
            (f"-{days} days",),
        ).fetchall()

        previous = self._conn.execute(
            """
            SELECT date(start_time) AS day,
                   SUM(CASE WHEN calculated_state = 'Deep_Work' THEN 1 ELSE 0 END) AS dw_count
            FROM behavioral_sessions
            WHERE start_time >= datetime('now', ?)
              AND start_time <  datetime('now', ?)
            GROUP BY day
            """,
            (f"-{days * 2} days", f"-{days} days"),
        ).fetchall()

        cur_avg = self._avg_daily_minutes(current)
        prev_avg = self._avg_daily_minutes(previous)

        if prev_avg == 0.0:
            pct = 0.0 if cur_avg == 0.0 else 100.0
        else:
            pct = round(((cur_avg - prev_avg) / prev_avg) * 100.0, 1)

        if pct > 1.0:
            direction = "improving"
        elif pct < -1.0:
            direction = "declining"
        else:
            direction = "stable"

        return {
            "current_avg_minutes":  round(cur_avg, 1),
            "previous_avg_minutes": round(prev_avg, 1),
            "percent_change":       pct,
            "direction":            direction,
        }

    @staticmethod
    def _avg_daily_minutes(rows: list) -> float:
        """Computes average daily deep-work minutes from grouped rows."""
        if not rows:
            return 0.0
        totals = [int(r["dw_count"]) for r in rows]
        return sum(totals) / len(totals)

    def _compute_insights(
        self,
        days: int,
        peak_hours: list[dict],
        ctx_switches: list[dict],
        trend: dict,
    ) -> dict:
        """
        Derives textual insights from analytics data + raw sessions.

        Returns dict with: best_focus_window, worst_focus_window,
        top_distractors, focus_streak_minutes, tips.
        """
        insights: dict = {
            "best_focus_window": None,
            "worst_focus_window": None,
            "top_distractors": [],
            "focus_streak_minutes": 0,
            "tips": [],
        }

        # ── Best / worst focus hours ──────────────────────────────────
        if peak_hours:
            active = [h for h in peak_hours if h["deep_work_count"] > 0]
            if active:
                best = max(active, key=lambda h: h["quality"])
                insights["best_focus_window"] = {
                    "hour": best["hour"],
                    "quality": best["quality"],
                    "label": self._format_hour_range(best["hour"]),
                }
            worst_candidates = [h for h in peak_hours if h["quality"] < 0.5]
            if worst_candidates:
                worst = min(worst_candidates, key=lambda h: h["quality"])
                insights["worst_focus_window"] = {
                    "hour": worst["hour"],
                    "quality": worst["quality"],
                    "label": self._format_hour_range(worst["hour"]),
                }

        # ── Top distractor apps ───────────────────────────────────────
        insights["top_distractors"] = self._top_distractors(days)

        # ── Longest deep work streak ──────────────────────────────────
        insights["focus_streak_minutes"] = self._longest_streak(days)

        # ── Actionable tips ───────────────────────────────────────────
        insights["tips"] = self._generate_tips(
            peak_hours, ctx_switches, trend, insights
        )

        return insights

    def _top_distractors(self, days: int) -> list[dict]:
        """Finds the apps/processes most associated with Leisure sessions."""
        rows = self._conn.execute(
            """
            SELECT primary_process,
                   COUNT(*) AS session_count,
                   AVG(attention_risk_score) AS avg_risk
            FROM behavioral_sessions
            WHERE start_time >= datetime('now', ?)
              AND primary_category = 'Leisure'
            GROUP BY primary_process
            ORDER BY session_count DESC
            LIMIT 5
            """,
            (f"-{days} days",),
        ).fetchall()
        return [
            {
                "process": str(r["primary_process"]),
                "session_count": int(r["session_count"]),
                "avg_risk": round(float(r["avg_risk"]), 2),
            }
            for r in rows
        ]

    def _longest_streak(self, days: int) -> int:
        """Computes the longest consecutive Deep_Work streak in minutes."""
        rows = self._conn.execute(
            """
            SELECT start_time, end_time, calculated_state
            FROM behavioral_sessions
            WHERE start_time >= datetime('now', ?)
            ORDER BY start_time ASC
            """,
            (f"-{days} days",),
        ).fetchall()

        max_streak = 0
        current_streak = 0
        for r in rows:
            if str(r["calculated_state"]) == "Deep_Work":
                current_streak += 1
            else:
                max_streak = max(max_streak, current_streak)
                current_streak = 0
        max_streak = max(max_streak, current_streak)
        return max_streak  # each session is ~1 minute

    @staticmethod
    def _format_hour_range(hour: int) -> str:
        """Formats an hour integer into a human-readable range string."""
        def fmt(h: int) -> str:
            if h == 0:
                return "12 AM"
            if h < 12:
                return f"{h} AM"
            if h == 12:
                return "12 PM"
            return f"{h - 12} PM"
        return f"{fmt(hour)} – {fmt((hour + 1) % 24)}"

    @staticmethod
    def _generate_tips(
        peak_hours: list[dict],
        ctx_switches: list[dict],
        trend: dict,
        insights: dict,
    ) -> list[dict]:
        """
        Generates actionable productivity tips based on actual user patterns.
        Each tip has: icon (emoji), title, body.
        """
        tips: list[dict] = []

        # Tip 1: Best focus window recommendation
        best = insights.get("best_focus_window")
        if best:
            tips.append({
                "icon": "🎯",
                "title": "Protect Your Peak Hours",
                "body": f"Your sharpest focus is at {best['label']} "
                         f"({int(best['quality'] * 100)}% quality). "
                         f"Block this window for your hardest tasks and "
                         f"silence notifications.",
            })

        # Tip 2: Distraction warning window
        worst = insights.get("worst_focus_window")
        if worst:
            tips.append({
                "icon": "⚡",
                "title": "Watch Your Distraction Window",
                "body": f"Focus drops around {worst['label']} "
                         f"({int(worst['quality'] * 100)}% quality). "
                         f"Schedule breaks, light tasks, or a walk "
                         f"during this period.",
            })

        # Tip 3: Context switching cost
        if ctx_switches:
            total_hc = sum(d["high_cost"] for d in ctx_switches)
            if total_hc > 0:
                avg_hc = round(total_hc / len(ctx_switches), 1)
                tips.append({
                    "icon": "🔄",
                    "title": "Reduce High-Cost Switches",
                    "body": f"You average {avg_hc} high-cost context switches/day "
                             f"(jumping between work tools and leisure). "
                             f"Each switch costs ~23 minutes to regain deep focus. "
                             f"Try batching leisure into scheduled breaks.",
                })

        # Tip 4: Streak encouragement
        streak = insights.get("focus_streak_minutes", 0)
        if streak >= 5:
            tips.append({
                "icon": "🔥",
                "title": f"{streak}-Minute Focus Streak",
                "body": f"Your longest unbroken deep work block this week was "
                         f"{streak} minutes. Try to beat it — research shows "
                         f"90-minute focus blocks maximize cognitive performance.",
            })
        elif streak > 0:
            tips.append({
                "icon": "🌱",
                "title": "Build Your Focus Muscle",
                "body": f"Your longest deep work streak is {streak} minutes. "
                         f"Start with 25-minute Pomodoro blocks and gradually "
                         f"extend — consistency beats intensity.",
            })

        # Tip 5: Trend-based motivation
        direction = trend.get("direction", "stable")
        pct = abs(trend.get("percent_change", 0))
        if direction == "improving" and pct > 5:
            tips.append({
                "icon": "📈",
                "title": "Momentum is Building",
                "body": f"Deep work is up {pct:.0f}% vs last week. "
                         f"You're building a strong habit — keep your "
                         f"routine consistent to lock in these gains.",
            })
        elif direction == "declining" and pct > 10:
            tips.append({
                "icon": "💡",
                "title": "Time to Reset",
                "body": f"Deep work dropped {pct:.0f}% from last week. "
                         f"Consider reviewing your task list, reducing "
                         f"meeting load, or starting tomorrow with your "
                         f"most important task first.",
            })

        # Tip 6: Top distractor specific advice
        distractors = insights.get("top_distractors", [])
        if distractors:
            top = distractors[0]
            name = top["process"].replace(".exe", "").title()
            count = top["session_count"]
            tips.append({
                "icon": "🛡️",
                "title": f"{name} is Your Top Distractor",
                "body": f"{name} appeared in {count} leisure sessions this week. "
                         f"Consider using website blockers during focus hours "
                         f"or scheduling specific times for this app.",
            })

        return tips

    # ── Today Breakdown ────────────────────────────────────────────────────────

    def get_today_breakdown(self) -> dict:
        """
        Aggregates today's behavioral_sessions per primary_process.

        For each process returns total_minutes, deep_work_minutes,
        idle_minutes, and leisure_minutes.  Also computes grand totals
        and a ``leaked_time`` list (leisure apps sorted descending by minutes).

        Returns:
            Dict with keys: process_breakdown, total_deep_work_minutes,
            total_idle_minutes, total_leisure_minutes, leaked_time.
        """
        rows = self._conn.execute(
            """
            SELECT primary_process,
                   COUNT(*)                                                       AS total,
                   SUM(CASE WHEN calculated_state = 'Deep_Work' THEN 1 ELSE 0 END)  AS deep,
                   SUM(CASE WHEN calculated_state IN ('Idle_Away', 'Unknown')
                            THEN 1 ELSE 0 END)                                      AS idle,
                   SUM(CASE WHEN calculated_state = 'Passive_Leisure'
                            THEN 1 ELSE 0 END)                                      AS leisure
            FROM behavioral_sessions
            WHERE date(start_time) = date('now')
            GROUP BY primary_process
            ORDER BY total DESC
            """,
        ).fetchall()

        breakdown = [self._row_to_breakdown_dict(r) for r in rows]

        total_deep = sum(b["deep_work_minutes"] for b in breakdown)
        total_idle = sum(b["idle_minutes"] for b in breakdown)
        total_leisure = sum(b["leisure_minutes"] for b in breakdown)

        leaked = [
            {"app": b["process"], "minutes": b["leisure_minutes"], "category": "Leisure"}
            for b in breakdown
            if b["leisure_minutes"] > 0
        ]
        leaked.sort(key=lambda x: x["minutes"], reverse=True)

        return {
            "process_breakdown": breakdown,
            "total_deep_work_minutes": total_deep,
            "total_idle_minutes": total_idle,
            "total_leisure_minutes": total_leisure,
            "leaked_time": leaked,
        }

    @staticmethod
    def _row_to_breakdown_dict(row: sqlite3.Row) -> dict:
        """Converts an aggregated breakdown row into a plain dict."""
        return {
            "process":           str(row["primary_process"]),
            "total_minutes":     int(row["total"]),
            "deep_work_minutes": int(row["deep"]),
            "idle_minutes":      int(row["idle"]),
            "leisure_minutes":   int(row["leisure"]),
        }

    # ── Taxonomy ──────────────────────────────────────────────────────────────

    def lookup_taxonomy(self, process_or_keyword: str) -> str | None:
        """
        Looks up a single keyword in the taxonomy table.

        Args:
            process_or_keyword: The process name or window-title keyword to look up.

        Returns:
            The category string ("Core_Tool", "Supporting_Tool", "Leisure")
            or ``None`` if the keyword is not in the taxonomy.
        """
        row = self._conn.execute(
            "SELECT assigned_category FROM user_taxonomy WHERE process_or_keyword = ?",
            (process_or_keyword.lower().strip(),),
        ).fetchone()

        if row is None:
            return None
        return str(row["assigned_category"])

    def get_taxonomy(self) -> dict[str, tuple[str, float]]:
        """
        Returns the full taxonomy as a dictionary for batch lookups.

        Returns:
            Dict mapping lowercase keyword -> (category, confidence_weight).
        """
        rows = self._conn.execute(
            "SELECT process_or_keyword, assigned_category, confidence_weight "
            "FROM user_taxonomy"
        ).fetchall()

        return {
            str(row["process_or_keyword"]).lower(): (
                str(row["assigned_category"]),
                float(row["confidence_weight"]),
            )
            for row in rows
        }

    def get_taxonomy_snapshot(self) -> dict[str, str]:
        """
        Returns a simplified taxonomy dictionary mapping lowercase process/keyword -> category.

        Returns:
            Dict mapping lowercase process name or keyword -> category string.
        """
        taxonomy = self.get_taxonomy()
        return {k: cat for k, (cat, _) in taxonomy.items()}

    def upsert_taxonomy(
        self,
        keyword: str,
        category: str,
        confidence: float = 1.0,
    ) -> None:
        """
        Inserts or updates a single taxonomy entry.

        Args:
            keyword:    The app name, process name, or title keyword.
            category:   One of "Core_Tool", "Supporting_Tool", or "Leisure".
            confidence: Trust weight for this mapping (default 1.0).
        """
        self._conn.execute(
            """
            INSERT INTO user_taxonomy (process_or_keyword, assigned_category, confidence_weight)
            VALUES (?, ?, ?)
            ON CONFLICT(process_or_keyword) DO UPDATE SET
                assigned_category  = excluded.assigned_category,
                confidence_weight  = excluded.confidence_weight
            """,
            (keyword.lower().strip(), category, confidence),
        )
        self._conn.commit()
        logger.debug("Upserted taxonomy: %s -> %s (%.2f)", keyword, category, confidence)

    def seed_taxonomy(self, seeds_path: Optional[Path] = None) -> int:
        """
        Bulk-inserts taxonomy seeds from a JSON file. Skips on conflict.

        Args:
            seeds_path: Path to the JSON seeds file.
                        Defaults to taxonomy_seeds.json in this directory.

        Returns:
            Count of rows inserted (0 if table was already populated).
        """
        if seeds_path is None:
            seeds_path = get_seeds_path()

        return self._load_and_insert_seeds(seeds_path)

    def _load_and_insert_seeds(self, seeds_path: Path) -> int:
        """Reads JSON and performs the bulk insert."""
        if not seeds_path.exists():
            logger.warning("Seeds file not found: %s", seeds_path)
            return 0

        existing = self._conn.execute("SELECT COUNT(*) FROM user_taxonomy").fetchone()[0]
        if existing > 0:
            logger.info("Taxonomy has %d entries — skipping seed.", existing)
            return 0

        with open(seeds_path, "r", encoding="utf-8") as f:
            data = json.load(f)

        seeds = data.get("seeds", [])
        rows = [(s["keyword"].lower().strip(), s["category"], s["confidence"]) for s in seeds]

        self._conn.executemany(
            "INSERT OR IGNORE INTO user_taxonomy "
            "(process_or_keyword, assigned_category, confidence_weight) VALUES (?, ?, ?)",
            rows,
        )
        self._conn.commit()

        count = self._conn.execute("SELECT COUNT(*) FROM user_taxonomy").fetchone()[0]
        logger.info("Taxonomy seeded: %d rows from %s", count, seeds_path.name)
        return count

    # ── Attention DNA & Rule Fire Log ─────────────────────────────────────────

    def get_attention_dna(self) -> dict:
        """
        Computes an all-time behavioral DNA profile from behavioral_sessions.

        Returns:
            Dict with keys: peak_focus_hour, avg_session_length_minutes,
            best_app, worst_app, avg_switches_per_hour,
            total_sessions_recorded, total_deep_work_hours, total_idle_hours,
            focus_consistency_score.
        """
        total = self._dna_total_sessions()
        if total == 0:
            return self._dna_empty()

        peak_hour = self._dna_peak_focus_hour()
        avg_len = self._dna_avg_session_length()
        best = self._dna_best_app()
        worst = self._dna_worst_app()
        switches = self._dna_avg_switches_per_hour()
        dw_hours = self._dna_total_deep_work_hours()
        idle_hours = self._dna_total_idle_hours()
        consistency = self._dna_focus_consistency()

        return {
            "peak_focus_hour": peak_hour,
            "avg_session_length_minutes": round(avg_len, 2),
            "best_app": best,
            "worst_app": worst,
            "avg_switches_per_hour": round(switches, 2),
            "total_sessions_recorded": total,
            "total_deep_work_hours": round(dw_hours, 2),
            "total_idle_hours": round(idle_hours, 2),
            "focus_consistency_score": round(consistency, 4),
        }

    def _dna_empty(self) -> dict:
        """Returns a zeroed-out attention DNA dict when no sessions exist."""
        return {
            "peak_focus_hour": 0,
            "avg_session_length_minutes": 0.0,
            "best_app": "N/A",
            "worst_app": "N/A",
            "avg_switches_per_hour": 0.0,
            "total_sessions_recorded": 0,
            "total_deep_work_hours": 0.0,
            "total_idle_hours": 0.0,
            "focus_consistency_score": 0.0,
        }

    def _dna_total_sessions(self) -> int:
        """Returns total row count in behavioral_sessions."""
        row = self._conn.execute(
            "SELECT COUNT(*) FROM behavioral_sessions"
        ).fetchone()
        return int(row[0])

    def _dna_peak_focus_hour(self) -> int:
        """Returns the hour (0-23) with the highest avg (1 - risk_score)."""
        rows = self._conn.execute(
            """
            SELECT CAST(strftime('%H', start_time) AS INTEGER) AS hour,
                   AVG(1.0 - attention_risk_score) AS avg_focus
            FROM behavioral_sessions
            GROUP BY hour
            ORDER BY avg_focus DESC
            LIMIT 1
            """
        ).fetchall()
        if not rows:
            return 0
        return int(rows[0]["hour"])

    def _dna_avg_session_length(self) -> float:
        """
        Computes avg length of consecutive Deep_Work streaks in minutes.

        Each session is ~1 minute; streak length = count of consecutive rows.
        """
        rows = self._conn.execute(
            """
            SELECT calculated_state
            FROM behavioral_sessions
            ORDER BY start_time ASC
            """
        ).fetchall()

        streaks: list[int] = []
        current = 0
        for r in rows:
            if str(r["calculated_state"]) == "Deep_Work":
                current += 1
            else:
                if current > 0:
                    streaks.append(current)
                current = 0
        if current > 0:
            streaks.append(current)

        if not streaks:
            return 0.0
        return sum(streaks) / len(streaks)

    def _dna_best_app(self) -> str:
        """Returns the process with the highest deep_work ratio (min 5 sessions)."""
        rows = self._conn.execute(
            """
            SELECT primary_process,
                   COUNT(*) AS total,
                   SUM(CASE WHEN calculated_state = 'Deep_Work' THEN 1 ELSE 0 END) AS dw
            FROM behavioral_sessions
            GROUP BY primary_process
            HAVING total >= 5
            ORDER BY (CAST(dw AS REAL) / total) DESC
            LIMIT 1
            """
        ).fetchall()
        if not rows:
            return "N/A"
        return str(rows[0]["primary_process"])

    def _dna_worst_app(self) -> str:
        """Returns the process with the highest (idle + leisure) ratio (min 5 sessions)."""
        rows = self._conn.execute(
            """
            SELECT primary_process,
                   COUNT(*) AS total,
                   SUM(CASE WHEN calculated_state IN ('Idle_Away', 'Unknown') THEN 1 ELSE 0 END)
                       + SUM(CASE WHEN calculated_state = 'Passive_Leisure' THEN 1 ELSE 0 END) AS bad
            FROM behavioral_sessions
            WHERE primary_process NOT LIKE '__%%'
              AND LOWER(primary_process) != 'idle'
            GROUP BY primary_process
            HAVING total >= 5
            ORDER BY (CAST(bad AS REAL) / total) DESC
            LIMIT 1
            """
        ).fetchall()
        if not rows:
            return "N/A"
        return str(rows[0]["primary_process"])

    def _dna_avg_switches_per_hour(self) -> float:
        """
        Counts category transitions divided by total tracked hours.

        A switch is any row where primary_category differs from the previous row.
        """
        rows = self._conn.execute(
            """
            SELECT primary_category,
                   LAG(primary_category) OVER (ORDER BY start_time) AS prev_cat
            FROM behavioral_sessions
            ORDER BY start_time
            """
        ).fetchall()

        total_rows = len(rows)
        if total_rows == 0:
            return 0.0

        switches = sum(
            1 for r in rows
            if r["prev_cat"] is not None and str(r["prev_cat"]) != str(r["primary_category"])
        )
        total_hours = total_rows / 60.0  # each session is ~1 minute
        if total_hours == 0.0:
            return 0.0
        return switches / total_hours

    def _dna_total_deep_work_hours(self) -> float:
        """Returns sum of Deep_Work sessions / 60."""
        row = self._conn.execute(
            """
            SELECT COUNT(*) AS dw
            FROM behavioral_sessions
            WHERE calculated_state = 'Deep_Work'
            """
        ).fetchone()
        return int(row["dw"]) / 60.0

    def _dna_total_idle_hours(self) -> float:
        """Returns sum of Idle sessions / 60."""
        row = self._conn.execute(
            """
            SELECT COUNT(*) AS idle
            FROM behavioral_sessions
            WHERE calculated_state IN ('Idle_Away', 'Unknown')
            """
        ).fetchone()
        return int(row["idle"]) / 60.0

    def _dna_focus_consistency(self) -> float:
        """Returns avg (1 - attention_risk_score) across all sessions, 0.0–1.0."""
        row = self._conn.execute(
            "SELECT AVG(1.0 - attention_risk_score) AS consistency FROM behavioral_sessions"
        ).fetchone()
        val = row["consistency"]
        if val is None:
            return 0.0
        return float(val)

    def get_rule_fire_log(self, limit: int = 50) -> list[dict]:
        """
        Returns the last *limit* sessions where calculated_state is not 'Unknown'.

        Each row is a dict with: timestamp, process, state, risk_score, category.
        Ordered by start_time descending.

        Args:
            limit: Maximum rows to return (default 50).

        Returns:
            List of typed dicts suitable for the rule-fire-log endpoint.
        """
        rows = self._conn.execute(
            """
            SELECT start_time, primary_process, calculated_state,
                   attention_risk_score, primary_category
            FROM behavioral_sessions
            WHERE calculated_state != 'Unknown'
            ORDER BY start_time DESC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()

        return [self._row_to_rule_log_dict(r) for r in rows]

    @staticmethod
    def _row_to_rule_log_dict(row: sqlite3.Row) -> dict:
        """Converts a rule-fire-log row into a plain typed dict."""
        return {
            "timestamp":  str(row["start_time"]),
            "process":    str(row["primary_process"]),
            "state":      str(row["calculated_state"]),
            "risk_score": float(row["attention_risk_score"]),
            "category":   str(row["primary_category"]),
        }

    # ── Maintenance ───────────────────────────────────────────────────────────

    def daily_prune(self, retain_days: int = 30) -> int:
        """
        Deletes old raw_window_events older than *retain_days*.

        This prevents the raw events table from growing unbounded on disk.
        Behavioral sessions are never pruned (they are the processed output).

        Args:
            retain_days: Number of days of raw events to keep (default 30).

        Returns:
            Number of rows deleted.
        """
        cursor = self._conn.execute(
            "DELETE FROM raw_window_events WHERE timestamp <= datetime('now', ?)",
            (f"-{retain_days} days",),
        )
        self._conn.commit()
        deleted = cursor.rowcount
        logger.info(
            "Daily prune: deleted %d raw events older than %d days.",
            deleted, retain_days,
        )
        return deleted

    # ── Categorize helper ─────────────────────────────────────────────────────

    def categorize(self, process_name: str, window_title: str) -> tuple[str, float]:
        """
        Resolves a process name + window title to a taxonomy category.

        Checks both process name and title substrings against all known keywords.
        Prioritizes longer (more specific) keyword matches.

        Returns:
            Tuple of (category, confidence_weight).
            Defaults to ("Supporting_Tool", 0.5) if no match is found.
        """
        taxonomy = self.get_taxonomy()
        search_text = f"{process_name} {window_title}".lower()
        return self._best_match(taxonomy, search_text)

    def _best_match(
        self,
        taxonomy: dict[str, tuple[str, float]],
        search_text: str,
    ) -> tuple[str, float]:
        """Finds the highest-confidence keyword match in the search text."""
        best_cat = "Supporting_Tool"
        best_conf = 0.5

        for keyword, (category, confidence) in taxonomy.items():
            if keyword in search_text and confidence >= best_conf:
                best_cat = category
                best_conf = confidence

        return best_cat, best_conf
