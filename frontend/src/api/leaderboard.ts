import { apiRequest, buildQuery } from './client';
import type { LeaderboardResponse, Timeframe } from './types';

export interface LeaderboardFilters {
  timeframe: Timeframe;
  heart_type: 'received' | 'given';
  team?: string;
  department?: string;
  include_zero?: boolean;
  limit?: number;
}

export const leaderboardApi = {
  get: (filters: LeaderboardFilters, signal?: AbortSignal) =>
    apiRequest<LeaderboardResponse>(`/leaderboard/${buildQuery(filters)}`, { signal }),
};
