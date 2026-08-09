import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Dropdown,
  Input,
  Option,
  Select,
  Spinner,
  Text,
} from '@fluentui/react-components';
import { ArrowDownload24Regular, ArrowSync24Regular } from '@fluentui/react-icons';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { errorMessage } from '../api/client';
import { reportsApi, type ProfileFilters } from '../api/reports';
import { settingsApi } from '../api/settings';
import type {
  EngagementMetrics,
  MetadataOptions,
  TeamProfilePage,
  Timeframe,
  TimeSeriesResponse,
  ValueDistributionResponse,
} from '../api/types';
import { useAppToast } from './AppToastProvider';
import { InlineError, PageSkeleton, RefreshIndicator } from './AsyncState';

const COLORS = ['#0f6cbd', '#8764b8', '#107c10', '#ca5010'];
const PAGE_SIZE = 20;

export default function Reports() {
  const notify = useAppToast();
  const [timeframe, setTimeframe] = useState<Timeframe>('4w');
  const [interval, setInterval] = useState<'day' | 'week' | 'month'>('day');
  const [engagement, setEngagement] = useState<EngagementMetrics | null>(null);
  const [timeSeries, setTimeSeries] = useState<TimeSeriesResponse | null>(null);
  const [distribution, setDistribution] = useState<ValueDistributionResponse | null>(null);
  const [profiles, setProfiles] = useState<TeamProfilePage | null>(null);
  const [metadata, setMetadata] = useState<MetadataOptions>({
    teams: [],
    departments: [],
    roles: [],
  });
  const [profileFilters, setProfileFilters] = useState<ProfileFilters>({
    sort_by: 'name',
    sort_direction: 'asc',
    skip: 0,
    limit: PAGE_SIZE,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadReports = useCallback(async (signal?: AbortSignal) => {
    setRefreshing(true);
    try {
      const [nextEngagement, nextSeries, nextDistribution, nextProfiles] =
        await Promise.all([
          reportsApi.engagement(timeframe, signal),
          reportsApi.timeSeries(timeframe, interval, signal),
          reportsApi.valueDistribution(timeframe, signal),
          reportsApi.profiles(profileFilters, signal),
        ]);
      setEngagement(nextEngagement);
      setTimeSeries(nextSeries);
      setDistribution(nextDistribution);
      setProfiles(nextProfiles);
      setError(null);
    } catch (loadError) {
      if (loadError instanceof Error && loadError.name === 'AbortError') return;
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [interval, profileFilters, timeframe]);

  useEffect(() => {
    const controller = new AbortController();
    void loadReports(controller.signal);
    return () => controller.abort();
  }, [loadReports]);

  useEffect(() => {
    const controller = new AbortController();
    settingsApi.metadata(controller.signal).then(setMetadata).catch(() => undefined);
    return () => controller.abort();
  }, []);

  const peak = useMemo(
    () => timeSeries?.time_series.reduce(
      (best, point) => point.hearts > best.hearts ? point : best,
      { date: 'None', hearts: 0 },
    ),
    [timeSeries],
  );
  const leadingValue = useMemo(
    () => distribution?.distribution.reduce(
      (best, item) => item.count > best.count ? item : best,
      distribution.distribution[0],
    ),
    [distribution],
  );

  const setFilter = <K extends keyof ProfileFilters>(key: K, value: ProfileFilters[K]) => {
    setProfileFilters((current) => ({ ...current, [key]: value, skip: 0 }));
  };

  const exportProfiles = async () => {
    setExporting(true);
    try {
      const blob = await reportsApi.exportProfiles(profileFilters);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `team_profiles_${new Date().toISOString().slice(0, 10)}.csv`;
      anchor.click();
      URL.revokeObjectURL(url);
      notify('Export ready', 'The filtered team profiles were downloaded.', 'success');
    } catch (exportError) {
      notify('Export failed', errorMessage(exportError), 'error');
    } finally {
      setExporting(false);
    }
  };

  if (loading && !engagement) return <PageSkeleton label="Loading reports" />;

  return (
    <main className="teams-container">
      <section className="tab-content" aria-labelledby="reports-title">
        <div className="page-header">
          <h1 id="reports-title" className="page-title">Reports</h1>
          <p className="page-description">Understand recognition and engagement across the team.</p>
        </div>

        <div className="page-toolbar" aria-label="Report controls">
          <Dropdown
            value={timeframe}
            selectedOptions={[timeframe]}
            aria-label="Report timeframe"
            onOptionSelect={(_, data) => setTimeframe((data.optionValue || '4w') as Timeframe)}
          >
            <Option value="1w">Last week</Option>
            <Option value="4w">Last 4 weeks</Option>
            <Option value="QTD">Quarter to date</Option>
            <Option value="YTD">Year to date</Option>
            <Option value="all">All time</Option>
          </Dropdown>
          <Dropdown
            value={interval}
            selectedOptions={[interval]}
            aria-label="Chart interval"
            onOptionSelect={(_, data) =>
              setInterval((data.optionValue || 'day') as 'day' | 'week' | 'month')
            }
          >
            <Option value="day">Daily</Option>
            <Option value="week">Weekly</Option>
            <Option value="month">Monthly</Option>
          </Dropdown>
          <Button icon={<ArrowSync24Regular />} onClick={() => void loadReports()}>
            Refresh
          </Button>
          <RefreshIndicator active={refreshing} />
        </div>

        {error && !engagement && <InlineError message={error} onRetry={() => void loadReports()} />}
        {error && engagement && <Text role="alert">{error}</Text>}

        {engagement && (
          <div className="metric-grid" aria-label="Engagement summary">
            <Card><Text size={200}>Active users</Text><Text size={700}>{engagement.active_users}</Text></Card>
            <Card><Text size={200}>Total users</Text><Text size={700}>{engagement.total_users}</Text></Card>
            <Card><Text size={200}>Hearts granted</Text><Text size={700}>{engagement.total_hearts_granted}</Text></Card>
            <Card><Text size={200}>Engagement</Text><Text size={700}>{engagement.engagement_rate}%</Text></Card>
          </div>
        )}

        <div className="chart-grid">
          <Card className="chart-card">
            <h2>Recognition activity</h2>
            <Text>
              Peak period: {peak?.date ?? 'No activity'} ({peak?.hearts ?? 0} hearts).
            </Text>
            <div className="chart-container" aria-label="Recognition activity chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={timeSeries?.time_series ?? []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="hearts" stroke="#0f6cbd" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="chart-card">
            <h2>Values recognized</h2>
            <Text>
              Leading value: {leadingValue?.value ?? 'None'} ({leadingValue?.count ?? 0} hearts).
            </Text>
            <div className="chart-container" aria-label="Recognition value distribution chart">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={distribution?.distribution ?? []}
                    dataKey="count"
                    nameKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {(distribution?.distribution ?? []).map((item, index) => (
                      <Cell key={item.value} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        <Card className="profile-section">
          <div className="section-heading">
            <div>
              <h2>Team profiles</h2>
              <Text>{profiles?.total ?? 0} matching team members</Text>
            </div>
            <Button
              icon={exporting ? <Spinner size="tiny" /> : <ArrowDownload24Regular />}
              disabled={exporting}
              onClick={() => void exportProfiles()}
            >
              Export CSV
            </Button>
          </div>

          <div className="filter-grid">
            <Input
              placeholder="Search name or email"
              aria-label="Search team profiles"
              value={profileFilters.search ?? ''}
              onChange={(_, data) => setFilter('search', data.value || undefined)}
            />
            <Select
              aria-label="Filter profiles by team"
              value={profileFilters.team ?? ''}
              onChange={(_, data) => setFilter('team', data.value || undefined)}
            >
              <option value="">All teams</option>
              {metadata.teams.map((option) => <option key={option}>{option}</option>)}
            </Select>
            <Select
              aria-label="Filter profiles by department"
              value={profileFilters.department ?? ''}
              onChange={(_, data) => setFilter('department', data.value || undefined)}
            >
              <option value="">All departments</option>
              {metadata.departments.map((option) => <option key={option}>{option}</option>)}
            </Select>
            <Select
              aria-label="Filter profiles by presence"
              value={profileFilters.presence ?? ''}
              onChange={(_, data) =>
                setFilter('presence', (data.value || undefined) as 'active' | 'inactive' | undefined)
              }
            >
              <option value="">Any presence</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </Select>
            <Select
              aria-label="Sort team profiles"
              value={profileFilters.sort_by}
              onChange={(_, data) =>
                setFilter('sort_by', data.value as ProfileFilters['sort_by'])
              }
            >
              <option value="name">Name</option>
              <option value="hearts_received">Hearts received</option>
              <option value="hearts_given">Hearts given</option>
              <option value="last_activity">Last activity</option>
            </Select>
          </div>

          <div className="profile-grid">
            {profiles?.profiles.map((profile) => (
              <Card key={profile.id}>
                <div className="section-heading">
                  <Text weight="semibold">{profile.name}</Text>
                  <Badge appearance="outline">{profile.presence}</Badge>
                </div>
                <Text size={200}>{profile.email}</Text>
                <Text>{profile.team || 'No team'} · {profile.department || 'No department'}</Text>
                <div className="profile-stats">
                  <Text>Received: {profile.hearts_received}</Text>
                  <Text>Given: {profile.hearts_given}</Text>
                </div>
              </Card>
            ))}
          </div>

          <div className="pagination-controls">
            <Button
              disabled={(profileFilters.skip ?? 0) === 0}
              onClick={() => setProfileFilters((current) => ({
                ...current,
                skip: Math.max(0, (current.skip ?? 0) - PAGE_SIZE),
              }))}
            >
              Previous
            </Button>
            <Text>
              Page {Math.floor((profileFilters.skip ?? 0) / PAGE_SIZE) + 1}
            </Text>
            <Button
              disabled={(profileFilters.skip ?? 0) + PAGE_SIZE >= (profiles?.total ?? 0)}
              onClick={() => setProfileFilters((current) => ({
                ...current,
                skip: (current.skip ?? 0) + PAGE_SIZE,
              }))}
            >
              Next
            </Button>
          </div>
        </Card>
      </section>
    </main>
  );
}
