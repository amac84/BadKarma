import React, { useState, useEffect } from 'react';
import { 
  Card, 
  CardHeader,
  Spinner,
  Text,
  Button,
  Dropdown,
  Option,
  Badge,
  makeStyles
} from '@fluentui/react-components';
import { ArrowClockwise24Regular, Heart24Regular } from '@fluentui/react-icons';
import { API_BASE_URL } from '../config';

interface HeartRecord {
  id: number;
  giver_id: number;
  recipient_id: number;
  timestamp: string;
  reason: string;
  value: 'Ownership' | 'Kaizen' | 'Support' | 'Mastery';
  giver_name?: string;
  recipient_name?: string;
}

interface User {
  id: number;
  name: string;
  email: string;
  team: string;
}

const Feed: React.FC = () => {
  const [hearts, setHearts] = useState<HeartRecord[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeFilter, setTimeFilter] = useState('all');
  const [valueFilter, setValueFilter] = useState('all');

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Load users and hearts in parallel
      const [usersResponse, heartsResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/users/`).then(res => res.json()),
        fetch(`${API_BASE_URL}/hearts/`).then(res => res.json())
      ]);

      const usersData = usersResponse;
      const heartsData = heartsResponse;

      // Create a map for quick user lookup
      const userMap = new Map<number, User>();
      usersData.forEach((user: User) => {
        userMap.set(user.id, user);
      });

      // Enrich hearts with user names
      const enrichedHearts = heartsData.map((heart: HeartRecord) => ({
        ...heart,
        giver_name: userMap.get(heart.giver_id)?.name || 'Unknown',
        recipient_name: userMap.get(heart.recipient_id)?.name || 'Unknown'
      }));

      // Sort by timestamp (newest first)
      enrichedHearts.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

      setUsers(usersData);
      setHearts(enrichedHearts);
      setError(null);
    } catch (err) {
      console.error('Failed to load data:', err);
      setError('Failed to load heart records. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredHearts = hearts.filter(heart => {
    // Time filter
    if (timeFilter !== 'all') {
      const now = new Date();
      const heartDate = new Date(heart.timestamp);
      const daysDiff = (now.getTime() - heartDate.getTime()) / (1000 * 3600 * 24);

      switch (timeFilter) {
        case '1w':
          if (daysDiff > 7) return false;
          break;
        case '4w':
          if (daysDiff > 28) return false;
          break;
        case 'QTD':
        case 'qtd':
          const currentQuarter = Math.floor(now.getMonth() / 3);
          const heartQuarter = Math.floor(heartDate.getMonth() / 3);
          if (heartDate.getFullYear() !== now.getFullYear() || heartQuarter !== currentQuarter) return false;
          break;
        case 'YTD':
        case 'ytd':
          if (heartDate.getFullYear() !== now.getFullYear()) return false;
          break;
      }
    }

    // Value filter
    if (valueFilter !== 'all' && heart.value !== valueFilter) {
      return false;
    }

    return true;
  });

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMinutes = Math.floor(diffMs / (1000 * 60));

    if (diffDays > 0) {
      return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`;
    } else if (diffHours > 0) {
      return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
    } else if (diffMinutes > 0) {
      return `${diffMinutes} minute${diffMinutes === 1 ? '' : 's'} ago`;
    } else {
      return 'Just now';
    }
  };

  const getValueBadgeClass = (value: string) => {
    return `value-badge value-${value.toLowerCase()}`;
  };

  if (loading) {
    return (
      <div className="teams-container">
        <div className="loading-container">
          <Spinner size="large" />
          <Text>Loading heart feed...</Text>
        </div>
      </div>
    );
  }

  return (
    <div className="teams-container">
      <div className="tab-content">
        <div className="page-header">
          <h1 className="page-title">
            <Heart24Regular style={{ marginRight: '8px', color: '#e74c3c' }} />
            Heart Feed
          </h1>
          <p className="page-description">
            See the latest heart recognitions from your team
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
            value={timeFilter}
            onOptionSelect={(_, data) => setTimeFilter(data.optionValue || 'all')}
            style={{ minWidth: '120px' }}
          >
            <Option value="all">All Time</Option>
            <Option value="1w">Last Week</Option>
            <Option value="4w">Last 4 Weeks</Option>
            <Option value="QTD">This Quarter</Option>
            <Option value="YTD">This Year</Option>
          </Dropdown>

          <Dropdown 
            value={valueFilter}
            onOptionSelect={(_, data) => setValueFilter(data.optionValue || 'all')}
            style={{ minWidth: '120px' }}
          >
            <Option value="all">All Values</Option>
            <Option value="Ownership">Ownership</Option>
            <Option value="Kaizen">Kaizen</Option>
            <Option value="Support">Support</Option>
            <Option value="Mastery">Mastery</Option>
          </Dropdown>

          <Button 
            icon={<ArrowClockwise24Regular />}
            onClick={loadData}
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

        {/* Heart Records */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {filteredHearts.length === 0 ? (
            <Card>
              <div style={{ textAlign: 'center', padding: '40px' }}>
                <Heart24Regular style={{ fontSize: '48px', color: '#d1d5db', marginBottom: '16px' }} />
                <Text size="large">No heart records found</Text>
                <br />
                <Text size="small" style={{ color: '#6b7280' }}>
                  {timeFilter !== 'all' || valueFilter !== 'all' 
                    ? 'Try adjusting your filters or check back later'
                    : 'Start recognizing your teammates to see records here!'
                  }
                </Text>
              </div>
            </Card>
          ) : (
            filteredHearts.map((heart) => (
              <Card key={heart.id}>
                <CardHeader
                  header={
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%' }}>
                      <span className="heart-emoji">❤️</span>
                      <div style={{ flex: 1 }}>
                        <Text weight="semibold">
                          {heart.giver_name} → {heart.recipient_name}
                        </Text>
                      </div>
                      <span className={getValueBadgeClass(heart.value)}>
                        {heart.value}
                      </span>
                      <Text size="small" style={{ color: '#6b7280' }}>
                        {formatTimestamp(heart.timestamp)}
                      </Text>
                    </div>
                  }
                />
                <div style={{ padding: '16px' }}>
                  <Text style={{ fontStyle: 'italic', color: '#374151' }}>
                    "{heart.reason}"
                  </Text>
                </div>
              </Card>
            ))
          )}
        </div>

        {/* Stats Summary */}
        {filteredHearts.length > 0 && (
          <div style={{ 
            marginTop: '32px', 
            padding: '16px', 
            backgroundColor: '#f9fafb',
            borderRadius: '8px',
            textAlign: 'center'
          }}>
            <Text size="small" style={{ color: '#6b7280' }}>
              Showing {filteredHearts.length} heart{filteredHearts.length === 1 ? '' : 's'} 
              {timeFilter !== 'all' && ` from ${timeFilter.toUpperCase()}`}
              {valueFilter !== 'all' && ` with ${valueFilter} value`}
            </Text>
          </div>
        )}
      </div>
    </div>
  );
};

export default Feed; 