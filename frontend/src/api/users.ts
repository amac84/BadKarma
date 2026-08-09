import { apiRequest } from './client';
import type { User } from './types';

export const usersApi = {
  list: (signal?: AbortSignal) =>
    apiRequest<User[]>('/users/?limit=1000', { signal }),
};
