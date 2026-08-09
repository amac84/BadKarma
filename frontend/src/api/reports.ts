import { apiDownload, apiRequest, buildQuery } from './client';
import type {
  EngagementMetrics,
  TeamProfilePage,
  Timeframe,
  TimeSeriesResponse,
  ValueDistributionResponse,
} from './types';

export interface ProfileFilters {
  search?: string;
  team?: string;
  department?: string;
  presence?: 'active' | 'inactive';
  sort_by?: 'name' | 'hearts_received' | 'hearts_given' | 'last_activity';
  sort_direction?: 'asc' | 'desc';
  skip?: number;
  limit?: number;
}

export const reportsApi = {
  engagement: (timeframe: Timeframe, signal?: AbortSignal) =>
    apiRequest<EngagementMetrics>(`/reports/engagement${buildQuery({ timeframe })}`, { signal }),
  timeSeries: (
    timeframe: Timeframe,
    interval: 'day' | 'week' | 'month',
    signal?: AbortSignal,
  ) =>
    apiRequest<TimeSeriesResponse>(
      `/reports/time-series${buildQuery({ timeframe, interval })}`,
      { signal },
    ),
  valueDistribution: (timeframe: Timeframe, signal?: AbortSignal) =>
    apiRequest<ValueDistributionResponse>(
      `/reports/value-distribution${buildQuery({ timeframe })}`,
      { signal },
    ),
  profiles: (filters: ProfileFilters, signal?: AbortSignal) =>
    apiRequest<TeamProfilePage>(`/reports/team-profiles${buildQuery(filters)}`, { signal }),
  exportProfiles: (filters: ProfileFilters, signal?: AbortSignal) =>
    apiDownload(`/reports/team-profiles/export${buildQuery(filters)}`, signal),
};
