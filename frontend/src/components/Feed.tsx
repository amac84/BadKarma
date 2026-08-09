import { useCallback, useEffect, useState } from 'react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Dropdown,
  Option,
  Spinner,
  Text,
} from '@fluentui/react-components';
import { Add24Regular, ArrowClockwise24Regular, Heart24Regular } from '@fluentui/react-icons';

import { errorMessage } from '../api/client';
import { heartsApi } from '../api/hearts';
import type { HeartRecord, HeartValue, Timeframe } from '../api/types';
import { EmptyState, InlineError, PageSkeleton, RefreshIndicator } from './AsyncState';

interface FeedProps {
  onGiveHeart: () => void;
  refreshVersion: number;
}

const PAGE_SIZE = 20;

const Feed = ({ onGiveHeart, refreshVersion }: FeedProps) => {
  const [hearts, setHearts] = useState<HeartRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timeFilter, setTimeFilter] = useState<Timeframe>('all');
  const [valueFilter, setValueFilter] = useState<HeartValue | 'all'>('all');

  const loadData = useCallback(async (
    skip = 0,
    append = false,
    signal?: AbortSignal,
  ) => {
    if (append) setLoadingMore(true);
    else setRefreshing(true);
    try {
      const page = await heartsApi.list({
        timeframe: timeFilter,
        value: valueFilter,
        skip,
        limit: PAGE_SIZE,
      }, signal);
      setHearts((current) => append ? [...current, ...page.items] : page.items);
      setTotal(page.total);
      setHasMore(page.has_more);
      setError(null);
    } catch (loadError) {
      if (loadError instanceof Error && loadError.name === 'AbortError') return;
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, [timeFilter, valueFilter]);

  useEffect(() => {
    const controller = new AbortController();
    void loadData(0, false, controller.signal);
    return () => controller.abort();
  }, [loadData, refreshVersion]);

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

  if (loading && hearts.length === 0) return <PageSkeleton label="Loading heart feed" />;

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

        <div className="page-toolbar" aria-label="Feed controls">
          <Button appearance="primary" icon={<Add24Regular />} onClick={onGiveHeart}>
            Give a Heart
          </Button>
          <Dropdown 
            value={timeFilter}
            selectedOptions={[timeFilter]}
            aria-label="Filter by timeframe"
            onOptionSelect={(_, data) => setTimeFilter((data.optionValue || 'all') as Timeframe)}
          >
            <Option value="all">All Time</Option>
            <Option value="1w">Last Week</Option>
            <Option value="4w">Last 4 Weeks</Option>
            <Option value="QTD">This Quarter</Option>
            <Option value="YTD">This Year</Option>
          </Dropdown>

          <Dropdown 
            value={valueFilter}
            selectedOptions={[valueFilter]}
            aria-label="Filter by Treewalk value"
            onOptionSelect={(_, data) =>
              setValueFilter((data.optionValue || 'all') as HeartValue | 'all')
            }
          >
            <Option value="all">All Values</Option>
            <Option value="Ownership">Ownership</Option>
            <Option value="Kaizen">Kaizen</Option>
            <Option value="Support">Support</Option>
            <Option value="Mastery">Mastery</Option>
          </Dropdown>

          <Button 
            icon={<ArrowClockwise24Regular />}
            onClick={() => void loadData()}
            disabled={refreshing}
          >
            Refresh
          </Button>
          <RefreshIndicator active={refreshing} />
        </div>

        {error && hearts.length === 0 && <InlineError message={error} onRetry={() => void loadData()} />}
        {error && hearts.length > 0 && <Text role="alert">{error}</Text>}

        <div className="recognition-list">
          {hearts.length === 0 && !error ? (
            <EmptyState
              icon={<Heart24Regular fontSize={48} />}
              title="No recognitions found"
              description={
                timeFilter !== 'all' || valueFilter !== 'all'
                  ? 'Clear the filters to see more recognitions.'
                  : 'Recognize a teammate to start the feed.'
              }
              action={
                timeFilter !== 'all' || valueFilter !== 'all' ? (
                  <Button onClick={() => {
                    setTimeFilter('all');
                    setValueFilter('all');
                  }}>Clear filters</Button>
                ) : (
                  <Button appearance="primary" onClick={onGiveHeart}>Give a Heart</Button>
                )
              }
            />
          ) : (
            hearts.map((heart) => (
              <Card key={heart.id} className="recognition-card">
                <div className="recognition-card-header">
                  <Avatar name={heart.recipient_name} />
                  <div className="recognition-card-title">
                    <Text weight="semibold">
                      {heart.giver_name} recognized {heart.recipient_name}
                    </Text>
                    <Text
                      size={200}
                      title={new Date(heart.timestamp).toLocaleString()}
                    >
                      {formatTimestamp(heart.timestamp)}
                    </Text>
                  </div>
                  <Badge className={getValueBadgeClass(heart.value)}>{heart.value}</Badge>
                </div>
                {heart.reason && <Text className="recognition-reason">{heart.reason}</Text>}
              </Card>
            ))
          )}
        </div>

        {hearts.length > 0 && (
          <div className="load-more">
            <Text size={200}>Showing {hearts.length} of {total} recognitions</Text>
            {hasMore && (
              <Button
                onClick={() => void loadData(hearts.length, true)}
                disabled={loadingMore}
                icon={loadingMore ? <Spinner size="tiny" /> : undefined}
              >
                {loadingMore ? 'Loading…' : 'Load more'}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Feed;