import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  TabList,
  Tab,
  Button,
  makeStyles,
  Text,
  tokens,
} from '@fluentui/react-components';
import {
  Heart24Regular,
  Trophy24Regular,
  ChartMultiple24Regular,
  Settings24Regular,
  Add24Regular,
} from '@fluentui/react-icons';

const useStyles = makeStyles({
  container: {
    backgroundColor: tokens.colorNeutralBackground1,
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
    padding: '16px 20px',
    marginBottom: '0'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '16px'
  },
  title: {
    fontSize: '24px',
    fontWeight: '600',
    color: tokens.colorNeutralForeground1,
    flexGrow: 1,
  },
  tabList: {
    width: '100%',
    overflowX: 'auto',
  }
});

const Navigation: React.FC<{ onGiveHeart: () => void }> = ({ onGiveHeart }) => {
  const styles = useStyles();
  const navigate = useNavigate();
  const location = useLocation();

  const getCurrentTab = () => {
    const path = location.pathname;
    if (path.includes('/leaderboard')) return 'leaderboard';
    if (path.includes('/reports')) return 'reports';
    if (path.includes('/settings')) return 'settings';
    return 'feed';
  };

  const handleTabSelect = (_event: unknown, data: { value: unknown }) => {
    const tabValue = data.value;
    navigate(`/${tabValue}`);
  };

  return (
    <header className={styles.container}>
      <div className={styles.header}>
        <span style={{ fontSize: '24px' }}>❤️</span>
        <Text className={styles.title}>Treewalk Recognition System</Text>
        <Button
          appearance="primary"
          icon={<Add24Regular />}
          onClick={onGiveHeart}
          className="nav-give-heart"
        >
          Give a Heart
        </Button>
      </div>
      
      <TabList 
        selectedValue={getCurrentTab()} 
        onTabSelect={handleTabSelect}
        className={styles.tabList}
      >
        <Tab value="feed" icon={<Heart24Regular />}>
          Feed
        </Tab>
        <Tab value="leaderboard" icon={<Trophy24Regular />}>
          Leaderboard
        </Tab>
        <Tab value="reports" icon={<ChartMultiple24Regular />}>
          Reports
        </Tab>
        <Tab value="settings" icon={<Settings24Regular />}>
          Settings
        </Tab>
      </TabList>
    </header>
  );
};

export default Navigation; 