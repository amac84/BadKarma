import { useState, useEffect } from 'react';
import {
  Text,
  Card,
  CardHeader,
  Button,
  Input,
  Dropdown,
  Option,
  Switch,
  MessageBar,
  MessageBarBody,
  ProgressBar,
  TabList,
  Tab,
  Dialog,
  DialogTrigger,
  DialogSurface,
  DialogTitle,
  DialogBody,
  DialogActions,
  DialogContent,
  makeStyles,
  Label
} from '@fluentui/react-components';
import { 
  Settings24Regular,
  ArrowSync24Regular,
} from '@fluentui/react-icons';
import { errorMessage } from '../api/client';
import { settingsApi } from '../api/settings';
import type { Settings as SettingsData } from '../api/types';
import { useAppToast } from './AppToastProvider';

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
  tabContent: {
    paddingTop: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },
  cardContent: {
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '15px'
  },
  inputField: {
    maxWidth: '400px'
  },
  colorSwatch: {
    width: '30px',
    height: '30px',
    borderRadius: '4px',
    marginRight: '8px'
  },
  colorRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  },
  brandingGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '20px'
  }
});

function Settings() {
  const styles = useStyles();
  const notify = useAppToast();
  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [savedSettings, setSavedSettings] = useState<SettingsData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ intent: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [activeTab, setActiveTab] = useState('global');

  useEffect(() => {
    const controller = new AbortController();
    void fetchSettings(controller.signal);
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (settings && savedSettings && JSON.stringify(settings) !== JSON.stringify(savedSettings)) {
        event.preventDefault();
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [savedSettings, settings]);

  async function fetchSettings(signal?: AbortSignal) {
    setIsLoading(true);
    try {
      const loaded = await settingsApi.getAll(signal);
      setSettings(loaded);
      setSavedSettings(loaded);
      setMessage(null);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      console.error('Error fetching settings:', error);
      setMessage({ intent: 'error', text: errorMessage(error) });
    } finally {
      setIsLoading(false);
    }
  }

  const saveSettings = async (section: keyof SettingsData) => {
    if (!settings) return;
    
    setIsSaving(true);
    setMessage(null);
    
    try {
      const response = await settingsApi.save(section, settings[section]);
      const next = { ...settings, [section]: response.settings };
      setSettings(next);
      setSavedSettings((current) => current ? { ...current, [section]: response.settings } : next);
      setMessage({ intent: 'success', text: 'Settings saved successfully' });
      notify('Settings saved', `${section.replace('_', ' ')} updated.`, 'success');
    } catch (error) {
      console.error('Error saving settings:', error);
      setMessage({ intent: 'error', text: errorMessage(error) });
    } finally {
      setIsSaving(false);
    }
  };

  const resetToDefaults = async () => {
    setShowResetDialog(false);
    setIsLoading(true);
    
    try {
      await settingsApi.reset();
      await fetchSettings();
      setMessage({ intent: 'success', text: 'Settings reset to defaults' });
      notify('Settings reset', 'Default settings were restored.', 'success');
    } catch (error) {
      console.error('Error resetting settings:', error);
      setMessage({ intent: 'error', text: errorMessage(error) });
    } finally {
      setIsLoading(false);
    }
  };

  const updateSetting = (section: keyof SettingsData, field: string, value: unknown) => {
    if (!settings) return;
    
    setSettings({
      ...settings,
      [section]: {
        ...settings[section],
        [field]: value
      }
    });
  };

  const onTabSelect = (_event: unknown, data: { value: unknown }) => {
    if (isSectionDirty(sectionForTab(activeTab)) &&
        !window.confirm('Discard unsaved changes in this section?')) {
      return;
    }
    cancelSection(sectionForTab(activeTab));
    setActiveTab(data.value as string);
  };

  const sectionForTab = (tab: string): keyof SettingsData => {
    if (tab === 'global') return 'global_settings';
    if (tab === 'dates') return 'important_dates';
    if (tab === 'branding') return 'dashboard';
    return tab as keyof SettingsData;
  };

  const isSectionDirty = (section: keyof SettingsData) =>
    Boolean(settings && savedSettings &&
      JSON.stringify(settings[section]) !== JSON.stringify(savedSettings[section]));

  const cancelSection = (section: keyof SettingsData) => {
    if (!settings || !savedSettings) return;
    setSettings({ ...settings, [section]: savedSettings[section] } as SettingsData);
  };

  const isSectionValid = (section: keyof SettingsData) => {
    if (!settings) return false;
    if (section === 'global_settings') {
      const { hearts_per_person_monthly_limit: monthly, hearts_per_person_weekly_limit: weekly } =
        settings.global_settings;
      return (weekly === null || weekly >= 0) && (monthly === null || monthly >= 0);
    }
    if (section === 'permissions') {
      const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const { security_contact: security, billing_contact: billing } = settings.permissions;
      return (!security || email.test(security)) && (!billing || email.test(billing));
    }
    if (section === 'notifications') {
      return !settings.notifications.post_leaderboard_to_channel ||
        Boolean(settings.notifications.leaderboard_channel_id?.trim());
    }
    return true;
  };

  if (isLoading || !settings) {
    return (
      <div className="teams-container">
        <div style={{ padding: '40px', textAlign: 'center' }}>
          <ProgressBar />
          <Text>Loading settings...</Text>
        </div>
      </div>
    );
  }

  return (
    <div className="teams-container">
      <div className="tab-content">
        <div className="page-header">
          <h1 className="page-title">
            <Settings24Regular style={{ marginRight: '8px', color: '#6b7280' }} />
            Settings
          </h1>
          <p className="page-description">
            Configure your heart recognition system
          </p>
        </div>

        <div className={styles.container}>
          <div className={styles.headerRow}>
            <Text>Changes are saved one section at a time.</Text>
            <Button
              icon={<ArrowSync24Regular />}
              onClick={() => setShowResetDialog(true)}
            >
              Reset to Defaults
            </Button>
          </div>

          {message && (
            <MessageBar intent={message.intent}>
              <MessageBarBody>{message.text}</MessageBarBody>
            </MessageBar>
          )}
          <MessageBar intent="info">
            <MessageBarBody>
              Settings are currently stored in server memory and may reset when the backend restarts.
            </MessageBarBody>
          </MessageBar>

          <TabList selectedValue={activeTab} onTabSelect={onTabSelect}>
            <Tab value="global">Global</Tab>
            <Tab value="permissions">Permissions</Tab>
            <Tab value="notifications">Notifications</Tab>
            <Tab value="dates">Important Dates</Tab>
            <Tab value="dashboard">Dashboard</Tab>
            <Tab value="branding">Branding</Tab>
          </TabList>

          <div className={styles.tabContent}>
            {/* Global Settings */}
            {activeTab === 'global' && (
              <>
                <Card>
                  <CardHeader header={<Text weight="semibold">Heart Limits</Text>} />
                  <div className={styles.cardContent}>
                    <div>
                      <Label htmlFor="weekly-limit">Weekly limit per person</Label>
                      <Input
                        id="weekly-limit"
                        type="number"
                        min={0}
                        value={settings.global_settings.hearts_per_person_weekly_limit?.toString() || ''}
                        onChange={(_event, data) => updateSetting('global_settings', 'hearts_per_person_weekly_limit', data.value ? parseInt(data.value) : null)}
                        placeholder="No limit"
                        className={styles.inputField}
                      />
                    </div>
                    <div>
                      <Label htmlFor="monthly-limit">Monthly limit per person</Label>
                      <Input
                        id="monthly-limit"
                        type="number"
                        min={0}
                        value={settings.global_settings.hearts_per_person_monthly_limit?.toString() || ''}
                        onChange={(_event, data) => updateSetting('global_settings', 'hearts_per_person_monthly_limit', data.value ? parseInt(data.value) : null)}
                        placeholder="No limit"
                        className={styles.inputField}
                      />
                    </div>
                    <Switch
                      label="Enable self-balanced limit"
                      checked={settings.global_settings.self_balanced_limit_enabled}
                      onChange={(_event, data) => updateSetting('global_settings', 'self_balanced_limit_enabled', data.checked)}
                    />
                  </div>
                </Card>

                <Card>
                  <CardHeader header={<Text weight="semibold">General Settings</Text>} />
                  <div className={styles.cardContent}>
                    <Switch
                      label="Require reason for hearts"
                      checked={settings.global_settings.mandatory_reason}
                      onChange={(_event, data) => updateSetting('global_settings', 'mandatory_reason', data.checked)}
                    />
                    <div>
                      <Label htmlFor="timezone">Timezone</Label>
                      <Dropdown
                        id="timezone"
                        value={settings.global_settings.timezone}
                        onOptionSelect={(_, data) => updateSetting('global_settings', 'timezone', data.optionValue)}
                        className={styles.inputField}
                      >
                        <Option value="UTC">UTC</Option>
                        <Option value="America/New_York">Eastern Time</Option>
                        <Option value="America/Chicago">Central Time</Option>
                        <Option value="America/Denver">Mountain Time</Option>
                        <Option value="America/Los_Angeles">Pacific Time</Option>
                      </Dropdown>
                    </div>
                  </div>
                </Card>

                <div className="settings-actions">
                  <Button onClick={() => cancelSection('global_settings')} disabled={!isSectionDirty('global_settings')}>
                    Cancel changes
                  </Button>
                  <Button
                    appearance="primary"
                    onClick={() => saveSettings('global_settings')}
                    disabled={isSaving || !isSectionDirty('global_settings') || !isSectionValid('global_settings')}
                  >
                    Save Global Settings
                  </Button>
                </div>
              </>
            )}

            {/* Permissions */}
            {activeTab === 'permissions' && (
              <>
                <Card>
                  <CardHeader header={<Text weight="semibold">Access Control</Text>} />
                  <div className={styles.cardContent}>
                    <div>
                      <Label htmlFor="give-hearts">Who can give hearts</Label>
                      <Dropdown
                        id="give-hearts"
                        value={settings.permissions.who_can_give_hearts}
                        onOptionSelect={(_, data) => updateSetting('permissions', 'who_can_give_hearts', data.optionValue)}
                        className={styles.inputField}
                      >
                        <Option value="everyone">Everyone</Option>
                        <Option value="admins">Admins Only</Option>
                        <Option value="specific_roles">Specific Roles</Option>
                      </Dropdown>
                    </div>
                    <div>
                      <Label htmlFor="view-leaderboard">Who can view leaderboard</Label>
                      <Dropdown
                        id="view-leaderboard"
                        value={settings.permissions.who_can_view_leaderboard}
                        onOptionSelect={(_, data) => updateSetting('permissions', 'who_can_view_leaderboard', data.optionValue)}
                        className={styles.inputField}
                      >
                        <Option value="everyone">Everyone</Option>
                        <Option value="admins">Admins Only</Option>
                      </Dropdown>
                    </div>
                  </div>
                </Card>

                <Card>
                  <CardHeader header={<Text weight="semibold">Contacts</Text>} />
                  <div className={styles.cardContent}>
                    <div>
                      <Label htmlFor="security-contact">Security contact</Label>
                      <Input
                        id="security-contact"
                        type="email"
                        value={settings.permissions.security_contact || ''}
                        onChange={(_event, data) => updateSetting('permissions', 'security_contact', data.value)}
                        placeholder="security@company.com"
                        className={styles.inputField}
                      />
                    </div>
                    <div>
                      <Label htmlFor="billing-contact">Billing contact</Label>
                      <Input
                        id="billing-contact"
                        type="email"
                        value={settings.permissions.billing_contact || ''}
                        onChange={(_event, data) => updateSetting('permissions', 'billing_contact', data.value)}
                        placeholder="billing@company.com"
                        className={styles.inputField}
                      />
                    </div>
                  </div>
                </Card>

                <div className="settings-actions">
                  <Button onClick={() => cancelSection('permissions')} disabled={!isSectionDirty('permissions')}>
                    Cancel changes
                  </Button>
                  <Button
                    appearance="primary"
                    onClick={() => saveSettings('permissions')}
                    disabled={isSaving || !isSectionDirty('permissions') || !isSectionValid('permissions')}
                  >
                    Save Permission Settings
                  </Button>
                </div>
              </>
            )}

            {/* Notifications */}
            {activeTab === 'notifications' && (
              <>
                <Card>
                  <CardHeader header={<Text weight="semibold">Notification Preferences</Text>} />
                  <div className={styles.cardContent}>
                    <Switch
                      label="Mute bot direct messages"
                      checked={settings.notifications.mute_bot_dms}
                      onChange={(_event, data) => updateSetting('notifications', 'mute_bot_dms', data.checked)}
                    />
                    <Switch
                      label="Send weekly summary to moderators"
                      checked={settings.notifications.weekly_summary_to_moderators}
                      onChange={(_event, data) => updateSetting('notifications', 'weekly_summary_to_moderators', data.checked)}
                    />
                    <Switch
                      label="Post leaderboard to Teams channel"
                      checked={settings.notifications.post_leaderboard_to_channel}
                      onChange={(_event, data) => updateSetting('notifications', 'post_leaderboard_to_channel', data.checked)}
                    />
                    {settings.notifications.post_leaderboard_to_channel && (
                      <div>
                        <Label htmlFor="channel-id">Teams channel ID</Label>
                        <Input
                          id="channel-id"
                          value={settings.notifications.leaderboard_channel_id || ''}
                          onChange={(_event, data) => updateSetting('notifications', 'leaderboard_channel_id', data.value)}
                          placeholder="Channel ID"
                          className={styles.inputField}
                        />
                      </div>
                    )}
                  </div>
                </Card>

                <div className="settings-actions">
                  <Button onClick={() => cancelSection('notifications')} disabled={!isSectionDirty('notifications')}>
                    Cancel changes
                  </Button>
                  <Button
                    appearance="primary"
                    onClick={() => saveSettings('notifications')}
                    disabled={isSaving || !isSectionDirty('notifications') || !isSectionValid('notifications')}
                  >
                    Save Notification Settings
                  </Button>
                </div>
              </>
            )}

            {/* Important Dates */}
            {activeTab === 'dates' && (
              <>
                <Card>
                  <CardHeader header={<Text weight="semibold">Birthday & Anniversary Settings</Text>} />
                  <div className={styles.cardContent}>
                    <Switch
                      label="Enable birthday reminders"
                      checked={settings.important_dates.birthday_reminders}
                      onChange={(_event, data) => updateSetting('important_dates', 'birthday_reminders', data.checked)}
                    />
                    <Switch
                      label="Enable work anniversary reminders"
                      checked={settings.important_dates.work_anniversary_reminders}
                      onChange={(_event, data) => updateSetting('important_dates', 'work_anniversary_reminders', data.checked)}
                    />
                    <div>
                      <Label htmlFor="reminder-timing">Reminder timing</Label>
                      <Dropdown
                        id="reminder-timing"
                        value={settings.important_dates.reminder_timing}
                        onOptionSelect={(_, data) => updateSetting('important_dates', 'reminder_timing', data.optionValue)}
                        className={styles.inputField}
                      >
                        <Option value="on_day">On the day</Option>
                        <Option value="1_day_before">1 day before</Option>
                        <Option value="1_week_before">1 week before</Option>
                      </Dropdown>
                    </div>
                    <Switch
                      label="Award hearts on special occasions"
                      checked={settings.important_dates.hearts_on_special_occasions}
                      onChange={(_event, data) => updateSetting('important_dates', 'hearts_on_special_occasions', data.checked)}
                    />
                  </div>
                </Card>

                <div className="settings-actions">
                  <Button onClick={() => cancelSection('important_dates')} disabled={!isSectionDirty('important_dates')}>
                    Cancel changes
                  </Button>
                  <Button
                    appearance="primary"
                    onClick={() => saveSettings('important_dates')}
                    disabled={isSaving || !isSectionDirty('important_dates')}
                  >
                    Save Important Dates Settings
                  </Button>
                </div>
              </>
            )}

            {/* Dashboard */}
            {activeTab === 'dashboard' && (
              <>
                <Card>
                  <CardHeader header={<Text weight="semibold">Dashboard Configuration</Text>} />
                  <div className={styles.cardContent}>
                    <div>
                      <Label htmlFor="dashboard-visibility">Dashboard visibility</Label>
                      <Dropdown
                        id="dashboard-visibility"
                        value={settings.dashboard.dashboard_visibility}
                        onOptionSelect={(_, data) => updateSetting('dashboard', 'dashboard_visibility', data.optionValue)}
                        className={styles.inputField}
                      >
                        <Option value="private">Private</Option>
                        <Option value="public">Public</Option>
                        <Option value="team-wide">Team-wide</Option>
                      </Dropdown>
                    </div>
                    <Switch
                      label="Show granted hearts"
                      checked={settings.dashboard.show_granted_hearts}
                      onChange={(_event, data) => updateSetting('dashboard', 'show_granted_hearts', data.checked)}
                    />
                    <Switch
                      label="Show latest hearts"
                      checked={settings.dashboard.show_latest_hearts}
                      onChange={(_event, data) => updateSetting('dashboard', 'show_latest_hearts', data.checked)}
                    />
                    <Switch
                      label="Show leaderboard"
                      checked={settings.dashboard.show_leaderboard}
                      onChange={(_event, data) => updateSetting('dashboard', 'show_leaderboard', data.checked)}
                    />
                    <div>
                      <Label htmlFor="leaderboard-interval">Default leaderboard interval</Label>
                      <Dropdown
                        id="leaderboard-interval"
                        value={settings.dashboard.default_leaderboard_interval}
                        onOptionSelect={(_, data) => updateSetting('dashboard', 'default_leaderboard_interval', data.optionValue)}
                        className={styles.inputField}
                      >
                        <Option value="1w">Last Week</Option>
                        <Option value="4w">Last 4 Weeks</Option>
                        <Option value="QTD">Quarter To Date</Option>
                        <Option value="YTD">Year To Date</Option>
                        <Option value="all">All Time</Option>
                      </Dropdown>
                    </div>
                  </div>
                </Card>

                <div className="settings-actions">
                  <Button onClick={() => cancelSection('dashboard')} disabled={!isSectionDirty('dashboard')}>
                    Cancel changes
                  </Button>
                  <Button
                    appearance="primary"
                    onClick={() => saveSettings('dashboard')}
                    disabled={isSaving || !isSectionDirty('dashboard')}
                  >
                    Save Dashboard Settings
                  </Button>
                </div>
              </>
            )}

            {/* Branding */}
            {activeTab === 'branding' && (
              <Card>
                <CardHeader header={<Text weight="semibold">Treewalk Branding</Text>} />
                <div className={styles.cardContent}>
                  <MessageBar intent="info">
                    <MessageBarBody>
                      The Treewalk ❤️ Recognition System uses fixed branding colors and styles
                      consistent with the Treewalk brand identity. These settings cannot be customized.
                    </MessageBarBody>
                  </MessageBar>
                  <div className={styles.brandingGrid}>
                    <div>
                      <Text weight="semibold">Primary Colors:</Text>
                      <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div className={styles.colorRow}>
                          <div className={styles.colorSwatch} style={{ backgroundColor: '#0078D4' }} />
                          <Text>#0078D4 (Primary Blue)</Text>
                        </div>
                        <div className={styles.colorRow}>
                          <div className={styles.colorSwatch} style={{ backgroundColor: '#00BCF2' }} />
                          <Text>#00BCF2 (Secondary Blue)</Text>
                        </div>
                      </div>
                    </div>
                    <div>
                      <Text weight="semibold">Value Colors:</Text>
                      <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div className={styles.colorRow}>
                          <div className={styles.colorSwatch} style={{ backgroundColor: '#0078D4' }} />
                          <Text>Ownership</Text>
                        </div>
                        <div className={styles.colorRow}>
                          <div className={styles.colorSwatch} style={{ backgroundColor: '#00BCF2' }} />
                          <Text>Kaizen</Text>
                        </div>
                        <div className={styles.colorRow}>
                          <div className={styles.colorSwatch} style={{ backgroundColor: '#00B7C3' }} />
                          <Text>Support</Text>
                        </div>
                        <div className={styles.colorRow}>
                          <div className={styles.colorSwatch} style={{ backgroundColor: '#038387' }} />
                          <Text>Mastery</Text>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            )}
          </div>

          {/* Reset Dialog */}
          <Dialog open={showResetDialog}>
            <DialogSurface>
              <DialogBody>
                <DialogTitle>Reset to Default Settings</DialogTitle>
                <DialogContent>
                  Are you sure you want to reset all settings to their default values? This action cannot be undone.
                </DialogContent>
                <DialogActions>
                  <DialogTrigger disableButtonEnhancement>
                    <Button appearance="secondary" onClick={() => setShowResetDialog(false)}>
                      Cancel
                    </Button>
                  </DialogTrigger>
                  <Button appearance="primary" onClick={resetToDefaults}>
                    Reset
                  </Button>
                </DialogActions>
              </DialogBody>
            </DialogSurface>
          </Dialog>
        </div>
      </div>
    </div>
  );
}

export default Settings; 