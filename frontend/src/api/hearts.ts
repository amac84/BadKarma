import { apiRequest, buildQuery } from './client';
import type { HeartCreate, HeartPage, HeartRecord, HeartValue, Timeframe } from './types';

export interface HeartFilters {
  timeframe?: Timeframe;
  value?: HeartValue | 'all';
  giver_id?: number;
  recipient_id?: number;
  skip?: number;
  limit?: number;
}

export const heartsApi = {
  list: (filters: HeartFilters, signal?: AbortSignal) =>
    apiRequest<HeartPage>(`/hearts/${buildQuery(filters)}`, { signal }),
  create: (heart: HeartCreate, signal?: AbortSignal) =>
    apiRequest<HeartRecord>('/hearts/', {
      method: 'POST',
      body: JSON.stringify(heart),
      signal,
    }),
};
