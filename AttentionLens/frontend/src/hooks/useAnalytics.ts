// src/hooks/useAnalytics.ts
// TanStack Query hook for the /analytics endpoint. No data fetching outside hooks.

import { useQuery } from "@tanstack/react-query";
import { get } from "../api/client";
import type { AnalyticsResponse } from "../types";

export function useAnalytics(days: number = 7) {
  return useQuery<AnalyticsResponse>({
    queryKey: ["analytics", days],
    queryFn: () => get<AnalyticsResponse>(`/analytics?days=${days}`),
    refetchInterval: 120_000,
    retry: false,
  });
}
