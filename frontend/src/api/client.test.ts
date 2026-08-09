import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError, apiRequest, buildQuery, errorMessage } from './client';

describe('API client', () => {
  afterEach(() => vi.restoreAllMocks());

  it('omits empty query values and preserves booleans', () => {
    expect(buildQuery({ search: '', team: null, include_zero: false, limit: 20 }))
      .toBe('?include_zero=false&limit=20');
  });

  it('returns typed JSON for successful requests', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ status: 'ok' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await expect(apiRequest<{ status: string }>('/health')).resolves.toEqual({ status: 'ok' });
  });

  it('surfaces backend detail for failed requests', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ detail: 'A reason is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await expect(apiRequest('/hearts/')).rejects.toMatchObject({
      status: 400,
      message: 'A reason is required',
    });
  });

  it('formats known and unknown errors', () => {
    expect(errorMessage(new ApiError('Not found', 404))).toBe('Not found');
    expect(errorMessage('bad value')).toContain('Something went wrong');
  });
});
