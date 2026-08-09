export type Timeframe = '1w' | '4w' | 'QTD' | 'YTD' | 'all';
export type HeartValue = 'Ownership' | 'Kaizen' | 'Support' | 'Mastery';

export interface User {
  id: number;
  name: string;
  email: string;
  team: string | null;
  birthday: string | null;
  role: string | null;
  department: string | null;
}

export interface HeartRecord {
  id: number;
  giver_id: number;
  recipient_id: number;
  timestamp: string;
  reason: string | null;
  value: HeartValue;
  giver_name?: string;
  recipient_name?: string;
}

export interface HeartCreate {
  giver_id: number;
  recipient_id: number;
  reason?: string | null;
  value: HeartValue;
}

export interface HeartPage {
  items: HeartRecord[];
  total: number;
  skip: number;
  limit: number;
  has_more: boolean;
}

export interface LeaderboardEntry {
  user_id: number;
  name: string;
  email: string;
  team: string | null;
  role: string | null;
  heart_count: number;
  rank: number;
  heart_type: 'received' | 'given';
}

export interface LeaderboardResponse {
  timeframe: Timeframe;
  heart_type: 'received' | 'given';
  total_users: number;
  total_eligible_users: number;
  displayed_users: number;
  leaderboard: LeaderboardEntry[];
  generated_at: string;
}

export interface EngagementMetrics {
  active_users: number;
  total_users: number;
  total_hearts_granted: number;
  engagement_rate: number;
  timeframe: Timeframe;
  start_date: string;
  end_date: string;
}

export interface TimeSeriesResponse {
  time_series: Array<{ date: string; hearts: number }>;
  interval: 'day' | 'week' | 'month';
  timeframe: Timeframe;
  start_date: string;
  end_date: string;
}

export interface ValueDistributionResponse {
  distribution: Array<{ value: HeartValue; count: number; percentage: number }>;
  total: number;
  timeframe: Timeframe;
  start_date: string;
  end_date: string;
}

export interface TeamProfile {
  id: number;
  name: string;
  email: string;
  team: string | null;
  department: string | null;
  role: string | null;
  birthday: string | null;
  hearts_received: number;
  hearts_given: number;
  last_activity: string | null;
  presence: 'active' | 'inactive';
}

export interface TeamProfilePage {
  profiles: TeamProfile[];
  total: number;
  skip: number;
  limit: number;
}

export interface Settings {
  global_settings: {
    hearts_per_person_weekly_limit: number | null;
    hearts_per_person_monthly_limit: number | null;
    self_balanced_limit_enabled: boolean;
    mandatory_reason: boolean;
    timezone: string;
  };
  permissions: {
    who_can_give_hearts: string;
    who_can_edit_roles: string;
    who_can_view_leaderboard: string;
    specific_roles_for_hearts: string[] | null;
    security_contact: string | null;
    billing_contact: string | null;
  };
  notifications: {
    mute_bot_dms: boolean;
    weekly_summary_to_moderators: boolean;
    post_leaderboard_to_channel: boolean;
    leaderboard_channel_id: string | null;
  };
  important_dates: {
    birthday_reminders: boolean;
    work_anniversary_reminders: boolean;
    reminder_timing: string;
    hearts_on_special_occasions: boolean;
  };
  dashboard: {
    dashboard_visibility: string;
    show_granted_hearts: boolean;
    show_latest_hearts: boolean;
    show_leaderboard: boolean;
    default_leaderboard_interval: Timeframe;
  };
}

export interface MetadataOptions {
  teams: string[];
  departments: string[];
  roles: string[];
}
