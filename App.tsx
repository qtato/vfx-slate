import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
import { webData } from './src/theme/webProps';
import { useIsDesktop } from './src/hooks/useIsDesktop';
import { VfxStoreProvider, useVfxStore } from './src/context/VfxStoreContext';
import { ChecklistScreen } from './src/screens/ChecklistScreen';
import { ProjectsScreen } from './src/screens/ProjectsScreen';
import { SyncExportScreen } from './src/screens/SyncExportScreen';
import { ThemePickerModal } from './src/components/ThemePickerModal';
import { JoinCodeModal } from './src/components/JoinCodeModal';
import { FormModal } from './src/components/FormModal';
import { getProjectStats } from './src/utils/exportReport';

type TabKey = 'checklist' | 'projects' | 'account';

const MainShell: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('checklist');
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showNameModal, setShowNameModal] = useState(false);
  const [nameInput, setNameInput] = useState('');

  const {
    projects,
    activeProject,
    selectProject,
    user,
    displayName,
    firebaseConfigured,
    signInGoogle,
    updateDisplayName,
    cloudStatus,
  } = useVfxStore();
  const { theme } = useTheme();
  const isDesktop = useIsDesktop();
  const remaining = activeProject ? getProjectStats(activeProject).remainingItems : 0;

  if (isDesktop) {
    const navItems = [
      {
        key: 'checklist' as const,
        label: 'Checklist',
        icon: 'checkbox-outline' as const,
        badge: remaining,
      },
      {
        key: 'projects' as const,
        label: 'Projects',
        icon: 'folder-open-outline' as const,
      },
      {
        key: 'account' as const,
        label: 'Account & Export',
        icon: 'person-circle-outline' as const,
      },
    ];

    return (
      <View
        {...webData({ role: 'canvas' })}
        style={[styles.desktopRoot, { backgroundColor: theme.bg }]}
      >
        <StatusBar style={theme.isDark ? 'light' : 'dark'} />
        <View
          {...webData({ role: 'sidebar' })}
          style={[
            styles.sidebar,
            {
              backgroundColor: theme.headerBg,
              borderRightColor: theme.border,
            },
          ]}
        >
          {/* Brand */}
          <View style={[styles.sidebarBrand, { borderBottomColor: theme.border }]}>
            <Text style={[styles.sidebarTitle, { color: theme.headerText }]}>
              VFX SLATE
            </Text>
            <View style={styles.rowCenter}>
              <View
                style={[
                  styles.liveDot,
                  {
                    backgroundColor:
                      cloudStatus.mode === 'live' ? theme.success : theme.headerSubText,
                  },
                ]}
              />
              <Text style={[styles.sidebarSub, { color: theme.headerSubText }]}>
                {cloudStatus.mode === 'live' ? 'LIVE SYNC' : 'OFFLINE'}
              </Text>
            </View>
          </View>

          {/* Primary Nav */}
          <View style={styles.sidebarNav}>
            {navItems.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => setActiveTab(tab.key)}
                  style={[
                    styles.sidebarNavItem,
                    {
                      backgroundColor: active ? theme.accentSoft : 'transparent',
                      borderRadius: theme.buttonRadius,
                    },
                  ]}
                >
                  <Ionicons
                    name={tab.icon}
                    size={19}
                    color={active ? theme.accent : theme.headerSubText}
                  />
                  <Text
                    style={[
                      styles.sidebarNavLabel,
                      { color: active ? theme.accent : theme.headerText },
                    ]}
                  >
                    {tab.label}
                  </Text>
                  {'badge' in tab && (tab.badge ?? 0) > 0 && (
                    <View style={[styles.sidebarBadge, { backgroundColor: theme.accent }]}>
                      <Text style={[styles.badgeDotText, { color: theme.accentText }]}>
                        {tab.badge}
                      </Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>

          {/* Projects Quick Switcher */}
          <View style={[styles.sidebarProjectsHeader, { borderTopColor: theme.border }]}>
            <Text style={[styles.sidebarSectionTitle, { color: theme.headerSubText }]}>
              PROJECTS ({projects.length})
            </Text>
            <Pressable
              onPress={() => setShowJoinModal(true)}
              style={[
                styles.sidebarJoinBtn,
                { backgroundColor: theme.accentSoft, borderRadius: theme.buttonRadius },
              ]}
            >
              <Ionicons name="key-outline" size={12} color={theme.accent} />
              <Text style={[styles.sidebarJoinText, { color: theme.accent }]}>Join</Text>
            </Pressable>
          </View>

          <ScrollView style={styles.sidebarProjectsList}>
            {projects.map((p) => {
              const isCurrent = activeProject?.id === p.id;
              const pStats = getProjectStats(p);
              const shared = Object.keys(p.members || {}).length > 1;
              return (
                <Pressable
                  key={p.id}
                  onPress={() => {
                    selectProject(p.id);
                    setActiveTab('checklist');
                  }}
                  style={[
                    styles.sidebarProjectRow,
                    {
                      backgroundColor: isCurrent ? theme.surfaceElevated : 'transparent',
                      borderRadius: theme.inputRadius,
                    },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.sidebarProjectName,
                        { color: isCurrent ? theme.accent : theme.headerText },
                      ]}
                      numberOfLines={1}
                    >
                      {p.name}
                    </Text>
                    <Text style={[styles.sidebarProjectMeta, { color: theme.headerSubText }]}>
                      {pStats.percent}% • {pStats.listCount} lists
                    </Text>
                  </View>
                  {shared && (
                    <Ionicons name="people-outline" size={14} color={theme.info} />
                  )}
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Sidebar Footer */}
          <View style={[styles.sidebarFooter, { borderTopColor: theme.border }]}>
            {user ? (
              <Pressable
                onPress={() => {
                  setNameInput(displayName);
                  setShowNameModal(true);
                }}
                style={styles.sidebarUserRow}
              >
                <View style={[styles.avatarCircle, { backgroundColor: theme.accentSoft }]}>
                  <Text style={[styles.avatarText, { color: theme.accent }]}>
                    {displayName.slice(0, 2).toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[styles.sidebarUserName, { color: theme.headerText }]}
                    numberOfLines={1}
                  >
                    {displayName}
                  </Text>
                  <Text
                    style={[styles.sidebarUserEmail, { color: theme.headerSubText }]}
                    numberOfLines={1}
                  >
                    {user.email}
                  </Text>
                </View>
                <Ionicons name="create-outline" size={15} color={theme.headerSubText} />
              </Pressable>
            ) : (
              firebaseConfigured && (
                <Pressable
                  onPress={signInGoogle}
                  style={[
                    styles.sidebarSignInBtn,
                    { backgroundColor: theme.accent, borderRadius: theme.buttonRadius },
                  ]}
                >
                  <Ionicons name="logo-google" size={15} color={theme.accentText} />
                  <Text style={[styles.sidebarSignInText, { color: theme.accentText }]}>
                    Sign in with Google
                  </Text>
                </Pressable>
              )
            )}

            <Pressable
              onPress={() => setShowThemeModal(true)}
              style={[
                styles.sidebarVibeBtn,
                {
                  backgroundColor: theme.surfaceElevated,
                  borderColor: theme.border,
                  borderRadius: theme.buttonRadius,
                },
              ]}
            >
              <Ionicons name="color-palette-outline" size={16} color={theme.accent} />
              <Text style={[styles.sidebarVibeText, { color: theme.textPrimary }]}>
                {theme.label}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.desktopMain}>
          {activeTab === 'checklist' && <ChecklistScreen />}
          {activeTab === 'projects' && (
            <ProjectsScreen onOpenChecklist={() => setActiveTab('checklist')} />
          )}
          {activeTab === 'account' && <SyncExportScreen />}
        </View>

        <ThemePickerModal
          visible={showThemeModal}
          onClose={() => setShowThemeModal(false)}
        />
        <JoinCodeModal
          visible={showJoinModal}
          onClose={() => setShowJoinModal(false)}
          onJoined={() => setActiveTab('checklist')}
        />
        <FormModal
          visible={showNameModal}
          title="Edit Display Name"
          onClose={() => setShowNameModal(false)}
        >
          <Text style={{ color: theme.textSecondary, fontSize: 12 }}>
            Shown to crew when you're working on items, checking off tasks, or commenting.
          </Text>
          <TextInput
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.border,
              borderWidth: 1,
              borderRadius: theme.inputRadius,
              paddingHorizontal: 12,
              paddingVertical: 10,
              color: theme.textPrimary,
              fontSize: 14,
            }}
            placeholder="e.g. Alex (VFX Lead)"
            placeholderTextColor={theme.textMuted}
            value={nameInput}
            onChangeText={setNameInput}
          />
          <Pressable
            onPress={async () => {
              if (!nameInput.trim()) return;
              await updateDisplayName(nameInput);
              setShowNameModal(false);
            }}
            style={{
              backgroundColor: theme.accent,
              borderRadius: theme.buttonRadius,
              paddingVertical: 12,
              alignItems: 'center',
            }}
          >
            <Text style={{ color: theme.accentText, fontSize: 14, fontWeight: '800' }}>
              Save Name
            </Text>
          </Pressable>
        </FormModal>
      </View>
    );
  }

  // Mobile / Native Shell (100% unchanged)
  const content = (
    <>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      <View
        style={[
          styles.appFrame,
          {
            backgroundColor:
              Platform.OS === 'web' && theme.vibe === 'modern'
                ? 'transparent'
                : theme.bg,
            borderColor: theme.border,
          },
        ]}
      >
        <View style={styles.screenArea}>
          {activeTab === 'checklist' && <ChecklistScreen />}
          {activeTab === 'projects' && (
            <ProjectsScreen onOpenChecklist={() => setActiveTab('checklist')} />
          )}
          {activeTab === 'account' && <SyncExportScreen />}
        </View>
        <View
          {...webData({ safe: 'bottom', role: 'tabbar' })}
          style={[
            styles.tabBar,
            {
              backgroundColor: theme.tabBarBg,
              borderTopColor: theme.border,
              paddingBottom: 10,
            },
          ]}
        >
          {(
            [
              {
                key: 'checklist',
                label: 'Checklist',
                icon: 'checkbox-outline',
                badge: remaining,
              },
              { key: 'projects', label: 'Projects', icon: 'folder-open-outline' },
              { key: 'account', label: 'Account & Export', icon: 'person-circle-outline' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={styles.tabItem}
              >
                <View style={styles.iconWrap}>
                  <Ionicons
                    name={tab.icon}
                    size={21}
                    color={active ? theme.accent : theme.textMuted}
                  />
                  {'badge' in tab && tab.badge > 0 && (
                    <View style={[styles.badgeDot, { backgroundColor: theme.accent }]}>
                      <Text style={[styles.badgeDotText, { color: theme.accentText }]}>
                        {tab.badge}
                      </Text>
                    </View>
                  )}
                </View>
                <Text
                  style={[
                    styles.tabLabel,
                    { color: active ? theme.accent : theme.textMuted },
                    active && styles.tabLabelActive,
                  ]}
                  numberOfLines={1}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </>
  );

  if (Platform.OS === 'web') {
    return (
      <View
        {...webData({ role: 'canvas' })}
        style={[styles.webRoot, { backgroundColor: theme.bg }]}
      >
        {content}
      </View>
    );
  }

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.bg }]}
      edges={['top', 'bottom']}
    >
      {content}
    </SafeAreaView>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <SafeAreaProvider>
        <VfxStoreProvider>
          <MainShell />
        </VfxStoreProvider>
      </SafeAreaProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  webRoot: {
    flex: 1,
    width: '100%',
    height: '100%',
    alignItems: 'center',
    overflow: 'hidden',
  },
  safeArea: { flex: 1 },
  appFrame: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 540 : undefined,
    borderLeftWidth: Platform.OS === 'web' ? 1 : 0,
    borderRightWidth: Platform.OS === 'web' ? 1 : 0,
  },
  screenArea: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 8,
    paddingHorizontal: 4,
  },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  iconWrap: { position: 'relative' },
  badgeDot: {
    position: 'absolute',
    top: -4,
    right: -10,
    borderRadius: 999,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeDotText: { fontSize: 9, fontWeight: '800' },
  tabLabel: { fontSize: 11, fontWeight: '600' },
  tabLabelActive: { fontWeight: '700' },

  // Desktop Shell
  desktopRoot: {
    flex: 1,
    flexDirection: 'row',
    width: '100%',
    height: '100%',
    overflow: 'hidden',
  },
  sidebar: {
    width: 268,
    height: '100%',
    borderRightWidth: 1,
  },
  sidebarBrand: {
    paddingHorizontal: 18,
    paddingVertical: 18,
    borderBottomWidth: 1,
    gap: 4,
  },
  sidebarTitle: { fontSize: 18, fontWeight: '800', letterSpacing: 1.2 },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveDot: { width: 7, height: 7, borderRadius: 999 },
  sidebarSub: { fontSize: 11, fontWeight: '600' },
  sidebarNav: { padding: 12, gap: 4 },
  sidebarNavItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  sidebarNavLabel: { fontSize: 14, fontWeight: '700', flex: 1 },
  sidebarBadge: {
    borderRadius: 999,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  sidebarProjectsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
    borderTopWidth: 1,
  },
  sidebarSectionTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 0.7 },
  sidebarJoinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  sidebarJoinText: { fontSize: 11, fontWeight: '700' },
  sidebarProjectsList: { flex: 1, paddingHorizontal: 10 },
  sidebarProjectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 2,
  },
  sidebarProjectName: { fontSize: 13, fontWeight: '700' },
  sidebarProjectMeta: { fontSize: 11, marginTop: 1 },
  sidebarFooter: {
    padding: 12,
    borderTopWidth: 1,
    gap: 10,
  },
  sidebarUserRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatarCircle: {
    width: 34,
    height: 34,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 12, fontWeight: '800' },
  sidebarUserName: { fontSize: 13, fontWeight: '700' },
  sidebarUserEmail: { fontSize: 11 },
  sidebarSignInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
  },
  sidebarSignInText: { fontSize: 13, fontWeight: '800' },
  sidebarVibeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
  },
  sidebarVibeText: { fontSize: 12, fontWeight: '700' },
  desktopMain: { flex: 1, minWidth: 0, height: '100%' },
});
