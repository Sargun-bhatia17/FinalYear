import { useState, useEffect, useRef } from 'react';
import type { AttentionDNA, RuleLogResponse } from '../types/index';
import { INSIGHTS_CONSTANTS } from '../constants/blueprint';

interface UseInsightsReturn {
  dna: AttentionDNA | null;
  ruleLog: RuleLogResponse | null;
  loading: boolean;
  error: string | null;
}

/**
 * Fetches GET /insights and GET /rule-log independently on separate intervals.
 * On error, keeps the last known value — never resets to null after first success.
 * `loading` is true only on the very first fetch, false afterwards regardless of errors.
 */
export function useInsights(): UseInsightsReturn {
  const [dna, setDna] = useState<AttentionDNA | null>(null);
  const [ruleLog, setRuleLog] = useState<RuleLogResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const lastGoodDna = useRef<AttentionDNA | null>(null);
  const lastGoodLog = useRef<RuleLogResponse | null>(null);
  const initialFetchDone = useRef<boolean>(false);

  // ── DNA polling ───────────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;

    const fetchDna = async () => {
      try {
        const res = await fetch('http://127.0.0.1:8421/insights');
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        }
        const data: AttentionDNA = await res.json();
        if (!cancelled) {
          lastGoodDna.current = data;
          setDna(data);
          setError((prev) => {
            // Clear only the DNA portion of any combined error
            if (prev && prev.includes('[rule-log]')) {
              return prev.replace(/\[insights\][^[]*/, '').trim() || null;
            }
            return null;
          });
          if (!initialFetchDone.current) {
            initialFetchDone.current = true;
            setLoading(false);
          }
        }
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : 'Unknown error';
          setError((prev) => {
            const dnaErr = `[insights] ${message}`;
            if (prev && prev.includes('[rule-log]')) {
              return `${prev.replace(/\[insights\][^[]*/, '').trim()} ${dnaErr}`.trim();
            }
            return dnaErr;
          });
          if (lastGoodDna.current !== null) {
            setDna(lastGoodDna.current);
          }
          if (!initialFetchDone.current) {
            initialFetchDone.current = true;
            setLoading(false);
          }
        }
      }
    };

    fetchDna();
    const interval = setInterval(fetchDna, INSIGHTS_CONSTANTS.DNA_POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  // ── Rule log polling ──────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;

    const fetchLog = async () => {
      try {
        const res = await fetch('http://127.0.0.1:8421/rule-log');
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        }
        const data: RuleLogResponse = await res.json();
        if (!cancelled) {
          lastGoodLog.current = data;
          setRuleLog(data);
          setError((prev) => {
            if (prev && prev.includes('[insights]')) {
              return prev.replace(/\[rule-log\][^[]*/, '').trim() || null;
            }
            return null;
          });
          if (!initialFetchDone.current) {
            initialFetchDone.current = true;
            setLoading(false);
          }
        }
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : 'Unknown error';
          setError((prev) => {
            const logErr = `[rule-log] ${message}`;
            if (prev && prev.includes('[insights]')) {
              return `${prev.replace(/\[rule-log\][^[]*/, '').trim()} ${logErr}`.trim();
            }
            return logErr;
          });
          if (lastGoodLog.current !== null) {
            setRuleLog(lastGoodLog.current);
          }
          if (!initialFetchDone.current) {
            initialFetchDone.current = true;
            setLoading(false);
          }
        }
      }
    };

    fetchLog();
    const interval = setInterval(fetchLog, INSIGHTS_CONSTANTS.RULE_LOG_POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return { dna, ruleLog, loading, error };
}
