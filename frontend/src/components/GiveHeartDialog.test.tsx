import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FluentProvider, teamsLightTheme } from '@fluentui/react-components';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { settingsApi } from '../api/settings';
import { usersApi } from '../api/users';
import GiveHeartDialog from './GiveHeartDialog';

vi.mock('../api/users', () => ({ usersApi: { list: vi.fn() } }));
vi.mock('../api/settings', () => ({ settingsApi: { getAll: vi.fn() } }));
vi.mock('../api/hearts', () => ({ heartsApi: { create: vi.fn() } }));

const settings = {
  global_settings: {
    hearts_per_person_weekly_limit: null,
    hearts_per_person_monthly_limit: null,
    self_balanced_limit_enabled: false,
    mandatory_reason: true,
    timezone: 'UTC',
  },
  permissions: {
    who_can_give_hearts: 'everyone',
    who_can_edit_roles: 'admins',
    who_can_view_leaderboard: 'everyone',
    specific_roles_for_hearts: null,
    security_contact: null,
    billing_contact: null,
  },
  notifications: {
    mute_bot_dms: false,
    weekly_summary_to_moderators: true,
    post_leaderboard_to_channel: false,
    leaderboard_channel_id: null,
  },
  important_dates: {
    birthday_reminders: true,
    work_anniversary_reminders: true,
    reminder_timing: 'on_day',
    hearts_on_special_occasions: false,
  },
  dashboard: {
    dashboard_visibility: 'team-wide',
    show_granted_hearts: true,
    show_latest_hearts: true,
    show_leaderboard: true,
    default_leaderboard_interval: '4w' as const,
  },
};

describe('GiveHeartDialog', () => {
  beforeEach(() => {
    vi.mocked(usersApi.list).mockResolvedValue([
      {
        id: 1,
        name: 'Alex Adams',
        email: 'alex@example.com',
        team: 'Product',
        department: 'Technology',
        role: 'Developer',
        birthday: null,
      },
      {
        id: 2,
        name: 'Blair Brown',
        email: 'blair@example.com',
        team: 'Product',
        department: 'Technology',
        role: 'Designer',
        birthday: null,
      },
    ]);
    vi.mocked(settingsApi.getAll).mockResolvedValue(settings);
  });

  it('loads an accessible form and prevents incomplete submission', async () => {
    render(
      <FluentProvider theme={teamsLightTheme}>
        <GiveHeartDialog open onOpenChange={vi.fn()} />
      </FluentProvider>,
    );

    expect(screen.getByRole('dialog', { name: 'Give a Heart' })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('Loading team members')).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Give Heart' })).toBeDisabled();
    expect(screen.getByRole('textbox', { name: /reason/i })).toHaveAttribute('maxlength', '500');
  });

  it('closes from the cancel action', async () => {
    const onOpenChange = vi.fn();
    render(
      <FluentProvider theme={teamsLightTheme}>
        <GiveHeartDialog open onOpenChange={onOpenChange} />
      </FluentProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
