import { useState, useEffect, useRef } from 'react';
import type { TodayBreakdown } from '../types/index';

interface UseTodayBreakdownReturn {
  breakdown: TodayBreakdown | null;
  loading: boolean;
  error: string | null;
}

/**
 * Fetches GET /today-breakdown every 60 seconds.
 * On error, keeps the last known breakdown value — never resets to null
 * after the first successful fetch.
 */
export function useTodayBreakdown(): UseTodayBreakdownReturn {
  const [breakdown, setBreakdown] = useState<TodayBreakdown | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const lastGood = useRef<TodayBreakdown | null>(null);

  useEffect(() => {
    let cancelled = false;

    const fetchBreakdown = async () => {
      try {
        const res = await fetch('http://127.0.0.1:8421/today-breakdown');
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        }
        const data: TodayBreakdown = await res.json();
        if (!cancelled) {
          lastGood.current = data;
          setBreakdown(data);
          setError(null);
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : 'Unknown error';
          setError(message);
          // Keep last known breakdown — never set to null after first success
          if (lastGood.current !== null) {
            setBreakdown(lastGood.current);
          }
          setLoading(false);
        }
      }
    };

    fetchBreakdown();
    const interval = setInterval(fetchBreakdown, 60_000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return { breakdown, loading, error };
}
