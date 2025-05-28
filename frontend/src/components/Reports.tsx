import React, { useState, useEffect } from 'react';
import {
  Text,
  Card,
  CardHeader,
  CardFooter,
  Button,
  Dropdown,
  Option,
  Label,
  ProgressBar,
  Table,
  TableHeader,
  TableRow,
  TableHeaderCell,
  TableBody,
  TableCell,
  Switch,
  makeStyles,
  tokens
} from '@fluentui/react-components';
import { 
  ArrowDownload24Regular,
  Circle12Filled,
  CircleHalfFill12Regular
} from '@fluentui/react-icons';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { API_BASE_URL } from '../config';

interface EngagementMetrics {
  active_users: number;
  total_users: number;
  total_hearts_granted: number;
  engagement_rate: number;
  timeframe: string;
}

interface TimeSeriesData {
  time_series: Array<{ date: string; hearts: number }>;
  interval: string;
}

interface ValueDistribution {
  distribution: Array<{ value: string; count: number; percentage: number }>;
  total: number;
}

interface TeamProfile {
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
  presence: string;
}

const COLORS = {
  Ownership: '#0078D4',
  Kaizen: '#00BCF2',
  Support: '#00B7C3',
  Mastery: '#038387'
};

const useStyles = makeStyles({
  container: {
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },
  headerRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px'
  },
  controlsRow: {
    display: 'flex',
    gap: '10px',
    alignItems: 'flex-end'
  },
  metricsRow: {
    display: 'flex',
    gap: '20px',
    flexWrap: 'wrap'
  },
  metricCard: {
    minWidth: '200px',
    flex: 1
  },
  chartsRow: {
    display: 'flex',
    gap: '20px',
    flexWrap: 'wrap'
  },
  timeSeriesCard: {
    flex: 2,
    minWidth: '400px'
  },
  pieChartCard: {
    flex: 1,
    minWidth: '300px'
  },
  tableCard: {
    width: '100%'
  },
  tableHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '16px'
  },
  tableControls: {
    display: 'flex',
    gap: '10px',
    alignItems: 'center'
  },
  presenceIcon: {
    marginRight: '4px'
  }
});

function Reports() {
  const styles = useStyles();
  const [timeframe, setTimeframe] = useState<string>('4w');
  const [interval, setInterval] = useState<string>('day');
  const [engagementMetrics, setEngagementMetrics] = useState<EngagementMetrics | null>(null);
  const [timeSeriesData, setTimeSeriesData] = useState<TimeSeriesData | null>(null);
  const [valueDistribution, setValueDistribution] = useState<ValueDistribution | null>(null);
  const [teamProfiles, setTeamProfiles] = useState<TeamProfile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showPresence, setShowPresence] = useState(true);

  useEffect(() => {
    fetchReportsData();
  }, [timeframe, interval]);

  const fetchReportsData = async () => {
    setIsLoading(true);
    try {
      // Fetch all data in parallel
      const [engagement, timeSeries, values, profiles] = await Promise.all([
        fetch(`${API_BASE_URL}/reports/engagement?timeframe=${timeframe}`).then(res => res.json()),
        fetch(`${API_BASE_URL}/reports/time-series?timeframe=${timeframe}&interval=${interval}`).then(res => res.json()),
        fetch(`${API_BASE_URL}/reports/value-distribution?timeframe=${timeframe}`).then(res => res.json()),
        fetch(`${API_BASE_URL}/reports/team-profiles`).then(res => res.json())
      ]);

      setEngagementMetrics(engagement);
      setTimeSeriesData(timeSeries);
      setValueDistribution(values);
      setTeamProfiles(profiles.profiles);
    } catch (error) {
      console.error('Error fetching reports data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const exportTeamProfiles = () => {
    window.open(`${API_BASE_URL}/reports/team-profiles/export`, '_blank');
  };

  return (
    <div className={styles.container}>
      <div className={styles.headerRow}>
        <Text size="900" weight="bold">Reports Dashboard</Text>
        <div className={styles.controlsRow}>
          <div>
            <Label htmlFor="timeframe-dropdown">Timeframe</Label>
            <Dropdown
              id="timeframe-dropdown"
              value={timeframe}
              onOptionSelect={(_, data) => setTimeframe(data.optionValue || '4w')}
              style={{ minWidth: '150px' }}
            >
              <Option value="1w">Last Week</Option>
              <Option value="4w">Last 4 Weeks</Option>
              <Option value="QTD">Quarter To Date</Option>
              <Option value="YTD">Year To Date</Option>
              <Option value="all">All Time</Option>
            </Dropdown>
          </div>
          <div>
            <Label htmlFor="interval-dropdown">Interval</Label>
            <Dropdown
              id="interval-dropdown"
              value={interval}
              onOptionSelect={(_, data) => setInterval(data.optionValue || 'day')}
              style={{ minWidth: '120px' }}
            >
              <Option value="day">Daily</Option>
              <Option value="week">Weekly</Option>
              <Option value="month">Monthly</Option>
            </Dropdown>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div style={{ padding: '40px', textAlign: 'center' }}>
          <ProgressBar />
          <Text>Loading reports...</Text>
        </div>
      ) : (
        <>
          {/* Engagement Metrics Cards */}
          <div className={styles.metricsRow}>
            <Card className={styles.metricCard}>
              <CardHeader
                header={<Text weight="semibold">Active Users</Text>}
              />
              <div style={{ padding: '10px 20px' }}>
                <Text size="900" weight="bold" style={{ color: '#0078D4' }}>
                  {engagementMetrics?.active_users || 0}
                </Text>
                <br />
                <Text size="200" style={{ color: '#605E5C' }}>
                  of {engagementMetrics?.total_users || 0} total users
                </Text>
              </div>
            </Card>

            <Card className={styles.metricCard}>
              <CardHeader
                header={<Text weight="semibold">Total Hearts</Text>}
              />
              <div style={{ padding: '10px 20px' }}>
                <Text size="900" weight="bold" style={{ color: '#00BCF2' }}>
                  {engagementMetrics?.total_hearts_granted || 0}
                </Text>
                <br />
                <Text size="200" style={{ color: '#605E5C' }}>
                  hearts granted
                </Text>
              </div>
            </Card>

            <Card className={styles.metricCard}>
              <CardHeader
                header={<Text weight="semibold">Engagement Rate</Text>}
              />
              <div style={{ padding: '10px 20px' }}>
                <Text size="900" weight="bold" style={{ color: '#107C10' }}>
                  {engagementMetrics?.engagement_rate || 0}%
                </Text>
                <br />
                <Text size="200" style={{ color: '#605E5C' }}>
                  user participation
                </Text>
              </div>
            </Card>
          </div>

          {/* Charts Row */}
          <div className={styles.chartsRow}>
            {/* Time Series Chart */}
            <Card className={styles.timeSeriesCard}>
              <CardHeader
                header={<Text size="600" weight="semibold">Activity Over Time</Text>}
              />
              <div style={{ padding: '20px', height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={timeSeriesData?.time_series || []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Line 
                      type="monotone" 
                      dataKey="hearts" 
                      stroke="#0078D4" 
                      strokeWidth={2}
                      dot={{ fill: '#0078D4', r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Value Distribution Pie Chart */}
            <Card className={styles.pieChartCard}>
              <CardHeader
                header={<Text size="600" weight="semibold">Value Distribution</Text>}
              />
              <div style={{ padding: '20px', height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={valueDistribution?.distribution || []}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={(entry) => `${entry.percentage}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="count"
                    >
                      {valueDistribution?.distribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[entry.value as keyof typeof COLORS]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Team Profiles Table */}
          <Card className={styles.tableCard}>
            <CardHeader
              header={
                <div className={styles.tableHeader}>
                  <Text size="600" weight="semibold">Team Profiles</Text>
                  <div className={styles.tableControls}>
                    <Switch
                      label="Show Status"
                      checked={showPresence}
                      onChange={(e, data) => setShowPresence(data.checked)}
                    />
                    <Button 
                      icon={<ArrowDownload24Regular />}
                      onClick={exportTeamProfiles}
                    >
                      Export CSV
                    </Button>
                  </div>
                </div>
              }
            />
            <div style={{ height: 400, overflow: 'auto' }}>
              <Table aria-label="Team profiles table">
                <TableHeader>
                  <TableRow>
                    <TableHeaderCell>Name</TableHeaderCell>
                    <TableHeaderCell>Email</TableHeaderCell>
                    <TableHeaderCell>Team</TableHeaderCell>
                    <TableHeaderCell>Department</TableHeaderCell>
                    <TableHeaderCell>❤️ Received</TableHeaderCell>
                    <TableHeaderCell>❤️ Given</TableHeaderCell>
                    {showPresence && <TableHeaderCell>Status</TableHeaderCell>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {teamProfiles.map((profile) => (
                    <TableRow key={profile.id}>
                      <TableCell>{profile.name}</TableCell>
                      <TableCell>{profile.email}</TableCell>
                      <TableCell>{profile.team || '-'}</TableCell>
                      <TableCell>{profile.department || '-'}</TableCell>
                      <TableCell>
                        <Text weight="semibold" style={{ color: '#0078D4' }}>
                          {profile.hearts_received}
                        </Text>
                      </TableCell>
                      <TableCell>
                        <Text weight="semibold" style={{ color: '#00BCF2' }}>
                          {profile.hearts_given}
                        </Text>
                      </TableCell>
                      {showPresence && (
                        <TableCell>
                          <div style={{ display: 'flex', alignItems: 'center' }}>
                            {profile.presence === 'active' ? (
                              <Circle12Filled 
                                style={{ color: '#107C10', marginRight: '4px' }} 
                              />
                            ) : (
                              <CircleHalfFill12Regular 
                                style={{ color: '#A19F9D', marginRight: '4px' }} 
                              />
                            )}
                            <Text style={{ textTransform: 'capitalize' }}>
                              {profile.presence}
                            </Text>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

export default Reports; 