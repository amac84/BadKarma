import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { app } from '@microsoft/teams-js';
import { FluentProvider, teamsLightTheme } from '@fluentui/react-components';

// Components (we'll create these next)
import Feed from './components/Feed';
import Leaderboard from './components/Leaderboard';
import Reports from './components/Reports';
import Settings from './components/Settings';
import LoadingSpinner from './components/LoadingSpinner';
import Navigation from './components/Navigation';
import { AppToastProvider } from './components/AppToastProvider';
import GiveHeartDialog from './components/GiveHeartDialog';

function App() {
  const [isTeamsInitialized, setIsTeamsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [giveHeartOpen, setGiveHeartOpen] = useState(false);
  const [feedVersion, setFeedVersion] = useState(0);

  useEffect(() => {
    const initializeTeams = async () => {
      try {
        // For development, skip Teams initialization
        if (process.env.NODE_ENV === 'development') {
          console.log('Running in development mode - skipping Teams initialization');
          setIsTeamsInitialized(true);
          setIsLoading(false);
          return;
        }

        // Initialize Teams SDK only in production
        await app.initialize();
        app.notifySuccess();
        setIsTeamsInitialized(true);
      } catch (err) {
        console.error('Failed to initialize Teams:', err);
        setError('Failed to initialize Microsoft Teams. This app requires Teams to function properly.');
        
        // Allow app to run anyway in development
        if (process.env.NODE_ENV === 'development') {
          console.warn('Running in development mode outside of Teams');
          setIsTeamsInitialized(true);
        }
      } finally {
        setIsLoading(false);
      }
    };

    initializeTeams();
  }, []);

  if (isLoading) {
    return (
      <FluentProvider theme={teamsLightTheme}>
        <LoadingSpinner />
      </FluentProvider>
    );
  }

  if (error && process.env.NODE_ENV !== 'development') {
    return (
      <FluentProvider theme={teamsLightTheme}>
        <div style={{ padding: '20px', textAlign: 'center' }}>
          <h2>Error</h2>
          <p>{error}</p>
        </div>
      </FluentProvider>
    );
  }

  return (
    <FluentProvider theme={teamsLightTheme}>
      <AppToastProvider>
        <div className="app-shell">
          <Router>
            <Navigation onGiveHeart={() => setGiveHeartOpen(true)} />
            <Routes>
              <Route path="/" element={<Navigate to="/feed" replace />} />
              <Route
                path="/feed"
                element={
                  <Feed
                    onGiveHeart={() => setGiveHeartOpen(true)}
                    refreshVersion={feedVersion}
                  />
                }
              />
              <Route path="/leaderboard" element={<Leaderboard />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/settings" element={<Settings />} />
            </Routes>
            <GiveHeartDialog
              open={giveHeartOpen}
              onOpenChange={setGiveHeartOpen}
              onCreated={() => setFeedVersion((version) => version + 1)}
            />
          </Router>
        </div>
      </AppToastProvider>
    </FluentProvider>
  );
}

export default App; 