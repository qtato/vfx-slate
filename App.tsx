import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
import { webData } from './src/theme/webProps';
import { VfxStoreProvider, useVfxStore } from './src/context/VfxStoreContext';
import { ChecklistScreen } from './src/screens/ChecklistScreen';
import { ProjectsScreen } from './src/screens/ProjectsScreen';
import { SyncExportScreen } from './src/screens/SyncExportScreen';
import { getProjectStats } from './src/utils/exportReport';

type TabKey = 'checklist' | 'projects' | 'account';

const MainShell: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('checklist');
  const { activeProject } = useVfxStore();
  const { theme } = useTheme();
  const remaining = activeProject ? getProjectStats(activeProject).remainingItems : 0;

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
  safeArea: {
    flex: 1,
  },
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
});
