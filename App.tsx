import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { VfxStoreProvider, useVfxStore } from './src/context/VfxStoreContext';
import { ProjectsScreen } from './src/screens/ProjectsScreen';
import { ActiveShotScreen } from './src/screens/ActiveShotScreen';
import { ShotDataScreen } from './src/screens/ShotDataScreen';
import { SyncExportScreen } from './src/screens/SyncExportScreen';
import { getShotStats } from './src/utils/exportReport';
import { colors } from './src/theme/colors';

type TabKey = 'projects' | 'onset' | 'data' | 'sync';

const MainShell: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('onset');
  const { activeShot } = useVfxStore();

  const criticalRemaining = activeShot ? getShotStats(activeShot).criticalRemaining : 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar style="light" />
      <View style={styles.appFrame}>
        <View style={styles.screenArea}>
          {activeTab === 'projects' && (
            <ProjectsScreen onOpenShot={() => setActiveTab('onset')} />
          )}
          {activeTab === 'onset' && <ActiveShotScreen />}
          {activeTab === 'data' && <ShotDataScreen />}
          {activeTab === 'sync' && <SyncExportScreen />}
        </View>

        <View style={styles.tabBar}>
          {(
            [
              { key: 'projects', label: 'Projects', icon: 'folder-open-outline' },
              {
                key: 'onset',
                label: 'On-Set',
                icon: 'checkbox-outline',
                badge: criticalRemaining,
              },
              { key: 'data', label: 'Data & Media', icon: 'camera-outline' },
              { key: 'sync', label: 'Sync & Export', icon: 'cloud-upload-outline' },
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
                    color={active ? colors.accent : colors.textMuted}
                  />
                  {'badge' in tab && tab.badge > 0 && (
                    <View style={styles.badgeDot}>
                      <Text style={styles.badgeDotText}>{tab.badge}</Text>
                    </View>
                  )}
                </View>
                <Text
                  style={[styles.tabLabel, active && styles.tabLabelActive]}
                  numberOfLines={1}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </SafeAreaView>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <VfxStoreProvider>
        <MainShell />
      </VfxStoreProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: Platform.OS === 'web' ? 'center' : 'stretch',
  },
  appFrame: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 540 : undefined,
    backgroundColor: colors.bg,
    borderLeftWidth: Platform.OS === 'web' ? 1 : 0,
    borderRightWidth: Platform.OS === 'web' ? 1 : 0,
    borderColor: colors.border,
  },
  screenArea: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  iconWrap: {
    position: 'relative',
  },
  badgeDot: {
    position: 'absolute',
    top: -4,
    right: -10,
    backgroundColor: colors.danger,
    borderRadius: 999,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeDotText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  tabLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  tabLabelActive: {
    color: colors.accent,
    fontWeight: '700',
  },
});
