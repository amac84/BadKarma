import React, { useState, useEffect } from 'react';
import { 
  Card, 
  Spinner,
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
  ToggleButton,
  makeStyles
} from '@fluentui/react-components';
import { 
  ArrowClockwise24Regular, 
  Trophy24Regular, 
  Heart24Regular,
  Person24Regular,
  Gift24Regular 
} from '@fluentui/react-icons';
import { API_BASE_URL } from '../config';

interface LeaderboardEntry {
  user_id: number;
  name: string;
  email: string;
  team: string;
  role: string;
  heart_count: number;
  rank: number;
}

interface LeaderboardResponse {
  timeframe: string;
  heart_type: string;
  total_users: number;
  leaderboard: LeaderboardEntry[];
  generated_at: string;
}

const Leaderboard: React.FC = () => {
  const [leaderboard, setLeaderboard] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeFilter, setTimeFilter] = useState('4w'); // Default to 4 weeks as per PRD
  const [heartType, setHeartType] = useState<'received' | 'given'>('received');

  const loadLeaderboard = async () => {
    setLoading(true);
    try {
      const baseUrl = process.env.NODE_ENV === 'development' 
        ? API_BASE_URL
        : '/api';
      
      const response = await fetch(`${baseUrl}/leaderboard/?timeframe=${timeFilter}&heart_type=${heartType}`);
      const data = await response.json();
      setLeaderboard(data);
      setError(null);
    } catch (err) {
      console.error('Failed to load leaderboard:', err);
      setError('Failed to load leaderboard. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeaderboard();
  }, [timeFilter, heartType]);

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

  if (loading) {
    return (
      <div className="teams-container">
        <div className="loading-container">
          <Spinner size="large" />
          <Text>Loading leaderboard...</Text>
        </div>
      </div>
    );
  }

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

        {/* Filters and Controls */}
        <div style={{ 
          display: 'flex', 
          gap: '16px', 
          marginBottom: '24px', 
          alignItems: 'center',
          flexWrap: 'wrap' 
        }}>
          <Dropdown 
            placeholder="Select timeframe"
            value={timeFilter}
            onOptionSelect={(_, data) => setTimeFilter(data.optionValue || '4w')}
          >
            <Option value="1w">Last Week</Option>
            <Option value="4w">Last 4 Weeks</Option>
            <Option value="QTD">This Quarter</Option>
            <Option value="YTD">This Year</Option>
            <Option value="all">All Time</Option>
          </Dropdown>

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
            onClick={loadLeaderboard}
            disabled={loading}
          >
            Refresh
          </Button>
        </div>

        {error && (
          <div style={{ 
            padding: '16px', 
            backgroundColor: '#fef2f2', 
            border: '1px solid #fecaca',
            borderRadius: '8px', 
            color: '#dc2626',
            marginBottom: '24px'
          }}>
            {error}
          </div>
        )}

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
                      {leaderboard.total_users} team members ranked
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
            {leaderboard.leaderboard.length >= 3 && (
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
                    {leaderboard.leaderboard.slice(0, 3).map((entry) => (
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
                  <div style={{ textAlign: 'center', padding: '40px' }}>
                    <Trophy24Regular style={{ fontSize: '48px', color: '#d1d5db', marginBottom: '16px' }} />
                    <Text size="large">No rankings found</Text>
                    <br />
                    <Text size="small" style={{ color: '#6b7280' }}>
                      No heart activity in the selected timeframe. Start recognizing your teammates!
                    </Text>
                  </div>
                ) : (
                  <Table>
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