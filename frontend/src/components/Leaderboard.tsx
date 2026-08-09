import { useCallback, useEffect, useState } from 'react';
import { 
  Card, 
  Text,
  Button,
  Dropdown,
  Option,
  Table,
  TableHeader,
  TableRow,
  TableHeaderCell,
  TableBody,
  TableCell,
  Badge,
  Switch,
  ToggleButton,
} from '@fluentui/react-components';
import { 
  ArrowClockwise24Regular, 
  Trophy24Regular, 
  Heart24Regular,
  Gift24Regular 
} from '@fluentui/react-icons';
import { errorMessage } from '../api/client';
import { leaderboardApi } from '../api/leaderboard';
import { settingsApi } from '../api/settings';
import type { LeaderboardResponse, MetadataOptions, Timeframe } from '../api/types';
import { EmptyState, InlineError, PageSkeleton, RefreshIndicator } from './AsyncState';

const Leaderboard: React.FC = () => {
  const [leaderboard, setLeaderboard] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timeFilter, setTimeFilter] = useState<Timeframe>('4w');
  const [heartType, setHeartType] = useState<'received' | 'given'>('received');
  const [team, setTeam] = useState('');
  const [department, setDepartment] = useState('');
  const [includeZero, setIncludeZero] = useState(false);
  const [metadata, setMetadata] = useState<MetadataOptions>({
    teams: [],
    departments: [],
    roles: [],
  });

  const loadLeaderboard = useCallback(async (signal?: AbortSignal) => {
    setRefreshing(true);
    try {
      const data = await leaderboardApi.get({
        timeframe: timeFilter,
        heart_type: heartType,
        team: team || undefined,
        department: department || undefined,
        include_zero: includeZero,
        limit: 100,
      }, signal);
      setLeaderboard(data);
      setError(null);
    } catch (loadError) {
      if (loadError instanceof Error && loadError.name === 'AbortError') return;
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [department, heartType, includeZero, team, timeFilter]);

  useEffect(() => {
    const controller = new AbortController();
    void loadLeaderboard(controller.signal);
    return () => controller.abort();
  }, [loadLeaderboard]);

  useEffect(() => {
    const controller = new AbortController();
    settingsApi.metadata(controller.signal).then(setMetadata).catch(() => undefined);
    return () => controller.abort();
  }, []);

  const getTimeframeName = (timeframe: string) => {
    switch (timeframe) {
      case '1w': return 'Last Week';
      case '4w': return 'Last 4 Weeks';
      case 'QTD':
      case 'qtd': return 'This Quarter';
      case 'YTD':
      case 'ytd': return 'This Year';
      case 'all': return 'All Time';
      default: return timeframe;
    }
  };

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy24Regular style={{ color: '#fbbf24', fontSize: '20px' }} />;
      case 2:
        return <Trophy24Regular style={{ color: '#9ca3af', fontSize: '20px' }} />;
      case 3:
        return <Trophy24Regular style={{ color: '#f59e0b', fontSize: '20px' }} />;
      default:
        return <span style={{ fontSize: '16px', fontWeight: 'bold', color: '#6b7280' }}>#{rank}</span>;
    }
  };

  const getUserInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part.charAt(0).toUpperCase())
      .slice(0, 2)
      .join('');
  };

  if (loading && !leaderboard) return <PageSkeleton label="Loading leaderboard" />;

  return (
    <div className="teams-container">
      <div className="tab-content">
        <div className="page-header">
          <h1 className="page-title">
            <Trophy24Regular style={{ marginRight: '8px', color: '#fbbf24' }} />
            Heart Leaderboard
          </h1>
          <p className="page-description">
            See who's leading in heart recognitions across your team
          </p>
        </div>

        <div className="page-toolbar" aria-label="Leaderboard controls">
          <Dropdown 
            placeholder="Select timeframe"
            value={timeFilter}
            selectedOptions={[timeFilter]}
            onOptionSelect={(_, data) => setTimeFilter((data.optionValue || '4w') as Timeframe)}
          >
            <Option value="1w">Last Week</Option>
            <Option value="4w">Last 4 Weeks</Option>
            <Option value="QTD">This Quarter</Option>
            <Option value="YTD">This Year</Option>
            <Option value="all">All Time</Option>
          </Dropdown>

          <Dropdown
            placeholder="All teams"
            value={team || 'All teams'}
            selectedOptions={team ? [team] : []}
            aria-label="Filter by team"
            onOptionSelect={(_, data) => setTeam(data.optionValue || '')}
          >
            <Option value="">All teams</Option>
            {metadata.teams.map((option) => <Option key={option} value={option}>{option}</Option>)}
          </Dropdown>

          <Dropdown
            placeholder="All departments"
            value={department || 'All departments'}
            selectedOptions={department ? [department] : []}
            aria-label="Filter by department"
            onOptionSelect={(_, data) => setDepartment(data.optionValue || '')}
          >
            <Option value="">All departments</Option>
            {metadata.departments.map((option) => <Option key={option} value={option}>{option}</Option>)}
          </Dropdown>

          <Switch
            checked={includeZero}
            label="Include zero hearts"
            onChange={(_, data) => setIncludeZero(data.checked)}
          />

          <div style={{ display: 'flex', gap: '8px' }}>
            <ToggleButton 
              checked={heartType === 'received'}
              onClick={() => setHeartType('received')}
              icon={<Heart24Regular />}
            >
              Hearts Received
            </ToggleButton>
            <ToggleButton 
              checked={heartType === 'given'}
              onClick={() => setHeartType('given')}
              icon={<Gift24Regular />}
            >
              Hearts Given
            </ToggleButton>
          </div>

          <Button 
            icon={<ArrowClockwise24Regular />}
            onClick={() => void loadLeaderboard()}
            disabled={refreshing}
          >
            Refresh
          </Button>
          <RefreshIndicator active={refreshing} />
        </div>

        {error && !leaderboard && (
          <InlineError message={error} onRetry={() => void loadLeaderboard()} />
        )}
        {error && leaderboard && <Text role="alert">{error}</Text>}

        {/* Leaderboard Content */}
        {leaderboard && (
          <>
            {/* Summary Info */}
            <Card style={{ marginBottom: '24px' }}>
              <div style={{ padding: '16px' }}>
                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '16px'
                }}>
                  <div>
                    <Text size="large" weight="semibold">
                      {getTimeframeName(leaderboard.timeframe)} - Hearts {heartType === 'received' ? 'Received' : 'Given'}
                    </Text>
                    <br />
                    <Text size="small" style={{ color: '#6b7280' }}>
                      {leaderboard.displayed_users} ranked of {leaderboard.total_eligible_users} eligible users
                    </Text>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Heart24Regular style={{ color: '#e74c3c' }} />
                    <Text size="small">
                      Total Hearts: {leaderboard.leaderboard.reduce((sum, entry) => sum + entry.heart_count, 0)}
                    </Text>
                  </div>
                </div>
              </div>
            </Card>

            {/* Top 3 Podium */}
            {leaderboard.leaderboard.filter((entry) => entry.heart_count > 0).length >= 3 && (
              <Card style={{ marginBottom: '24px' }}>
                <div style={{ padding: '16px' }}>
                  <Text size="large" weight="semibold" style={{ marginBottom: '16px' }}>
                    🏆 Top 3 Champions
                  </Text>
                  <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '16px',
                    marginTop: '16px'
                  }}>
                    {leaderboard.leaderboard.filter((entry) => entry.heart_count > 0).slice(0, 3).map((entry) => (
                      <div 
                        key={entry.user_id}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          padding: '20px',
                          backgroundColor: entry.rank === 1 ? '#fef3c7' : entry.rank === 2 ? '#f3f4f6' : '#fef3e2',
                          borderRadius: '12px',
                          border: entry.rank === 1 ? '2px solid #fbbf24' : '1px solid #d1d5db'
                        }}
                      >
                        <div style={{ marginBottom: '12px' }}>
                          {getRankIcon(entry.rank)}
                        </div>
                        <div style={{
                          width: '48px',
                          height: '48px',
                          borderRadius: '50%',
                          backgroundColor: '#6366f1',
                          color: 'white',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '18px',
                          fontWeight: 'bold',
                          marginBottom: '12px'
                        }}>
                          {getUserInitials(entry.name)}
                        </div>
                        <Text weight="semibold" style={{ textAlign: 'center', marginBottom: '4px' }}>
                          {entry.name}
                        </Text>
                        <Badge 
                          appearance="filled" 
                          color={entry.rank === 1 ? 'success' : 'informative'}
                        >
                          {entry.heart_count} ❤️
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            )}

            {/* Full Rankings Table */}
            <Card>
              <div style={{ padding: '16px' }}>
                <Text size="large" weight="semibold" style={{ marginBottom: '16px' }}>
                  Complete Rankings
                </Text>
                
                {leaderboard.leaderboard.length === 0 ? (
                  <EmptyState
                    icon={<Trophy24Regular fontSize={48} />}
                    title="No rankings found"
                    description="No recognition activity matches these filters."
                  />
                ) : (
                  <>
                  <Table className="responsive-table">
                    <TableHeader>
                      <TableRow>
                        <TableHeaderCell>Rank</TableHeaderCell>
                        <TableHeaderCell>Team Member</TableHeaderCell>
                        <TableHeaderCell>Hearts {heartType === 'received' ? 'Received' : 'Given'}</TableHeaderCell>
                        <TableHeaderCell>Email</TableHeaderCell>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {leaderboard.leaderboard.map((entry) => (
                        <TableRow key={entry.user_id}>
                          <TableCell>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              {getRankIcon(entry.rank)}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                              <div style={{
                                width: '36px',
                                height: '36px',
                                borderRadius: '50%',
                                backgroundColor: '#6366f1',
                                color: 'white',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '14px',
                                fontWeight: 'bold'
                              }}>
                                {getUserInitials(entry.name)}
                              </div>
                              <Text weight="semibold">{entry.name}</Text>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge appearance="tint">
                              {entry.heart_count} ❤️
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Text size="small" style={{ color: '#6b7280' }}>
                              {entry.email}
                            </Text>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <div className="responsive-card-list" aria-label="Leaderboard rankings">
                    {leaderboard.leaderboard.map((entry) => (
                      <Card key={entry.user_id}>
                        <Text weight="semibold">#{entry.rank} {entry.name}</Text>
                        <Text>{entry.heart_count} hearts {heartType}</Text>
                        <Text size={200}>{entry.email}</Text>
                      </Card>
                    ))}
                  </div>
                  </>
                )}
              </div>
            </Card>
          </>
        )}
      </div>
    </div>
  );
};

export default Leaderboard; 