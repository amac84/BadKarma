import { apiRequest } from './client';
import type { MetadataOptions, Settings } from './types';

type Section = keyof Settings;

const endpointBySection: Record<Section, string> = {
  global_settings: 'global',
  permissions: 'permissions',
  notifications: 'notifications',
  important_dates: 'important-dates',
  dashboard: 'dashboard',
};

export const settingsApi = {
  getAll: (signal?: AbortSignal) =>
    apiRequest<Settings>('/settings/all', { signal }),
  save: <K extends Section>(section: K, value: Settings[K], signal?: AbortSignal) =>
    apiRequest<{ message: string; settings: Settings[K] }>(
      `/settings/${endpointBySection[section]}`,
      { method: 'PUT', body: JSON.stringify(value), signal },
    ),
  reset: (signal?: AbortSignal) =>
    apiRequest<{ message: string }>('/settings/reset-to-defaults', {
      method: 'POST',
      signal,
    }),
  metadata: async (signal?: AbortSignal): Promise<MetadataOptions> => {
    const [teams, departments, roles] = await Promise.all([
      apiRequest<{ teams: string[] }>('/settings/teams', { signal }),
      apiRequest<{ departments: string[] }>('/settings/departments', { signal }),
      apiRequest<{ roles: string[] }>('/settings/roles', { signal }),
    ]);
    return {
      teams: teams.teams,
      departments: departments.departments,
      roles: roles.roles,
    };
  },
};
