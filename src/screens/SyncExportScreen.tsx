import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useVfxStore } from '../context/VfxStoreContext';
import {
  exportCsvFile,
  exportJsonBackup,
  exportPdfReport,
  validateImportedJson,
} from '../utils/exportReport';
import { Badge } from '../components/Badge';
import { FormModal } from '../components/FormModal';
import { colors, radii, spacing } from '../theme/colors';

export const SyncExportScreen: React.FC = () => {
  const {
    projects,
    activeProject,
    syncConfig,
    syncStatus,
    updateSyncConfig,
    runTestConnection,
    runTwoWaySync,
    runPushSync,
    runPullSync,
    importProjectsFromJson,
  } = useVfxStore();

  const [exportMsg, setExportMsg] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState('');
  const [showGuide, setShowGuide] = useState(false);

  const handleExport = async (type: 'pdf' | 'csv' | 'json') => {
    try {
      if (type === 'json') {
        await exportJsonBackup(projects);
        setExportMsg('JSON backup exported.');
      } else if (!activeProject) {
        Alert.alert('No Active Project', 'Select a project first to export its report.');
        return;
      } else if (type === 'csv') {
        await exportCsvFile(activeProject);
        setExportMsg(`CSV exported for ${activeProject.name}.`);
      } else {
        await exportPdfReport(activeProject);
        setExportMsg(`PDF / Print report ready for ${activeProject.name}.`);
      }
      setTimeout(() => setExportMsg(null), 3000);
    } catch (err) {
      Alert.alert('Export Error', err instanceof Error ? err.message : 'Export failed.');
    }
  };

  const handleImport = () => {
    try {
      const imported = validateImportedJson(importText);
      const count = importProjectsFromJson(imported);
      setImportText('');
      setShowImport(false);
      setExportMsg(`Imported ${count} project(s) into local storage.`);
    } catch (err) {
      Alert.alert('Invalid JSON', err instanceof Error ? err.message : 'Could not parse JSON.');
    }
  };

  const handleTest = async () => {
    const res = await runTestConnection();
    setTestResult(res.message);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Sync & VFX Turnover Export</Text>
        <Badge
          label={syncStatus.state.toUpperCase()}
          color={
            syncStatus.state === 'synced'
              ? colors.success
              : syncStatus.state === 'error'
              ? colors.danger
              : colors.info
          }
          bgColor={
            syncStatus.state === 'synced'
              ? colors.successSoft
              : syncStatus.state === 'error'
              ? colors.dangerSoft
              : colors.infoSoft
          }
        />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Export Section */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>VFX Turnover Reports</Text>
          <Text style={styles.cardSub}>
            Active Project: {activeProject ? activeProject.name : 'None selected'}
          </Text>

          <Pressable onPress={() => handleExport('pdf')} style={styles.primaryBtn}>
            <Ionicons name="document-text-outline" size={18} color="#0B0E14" />
            <Text style={styles.primaryBtnText}>Export PDF / Printable Report</Text>
          </Pressable>

          <View style={styles.btnRow}>
            <Pressable onPress={() => handleExport('csv')} style={styles.secondaryBtn}>
              <Ionicons name="grid-outline" size={16} color={colors.accent} />
              <Text style={styles.secondaryBtnText}>CSV Shot Sheet</Text>
            </Pressable>
            <Pressable onPress={() => handleExport('json')} style={styles.secondaryBtn}>
              <Ionicons name="code-download-outline" size={16} color={colors.accent} />
              <Text style={styles.secondaryBtnText}>JSON Backup</Text>
            </Pressable>
          </View>

          <Pressable onPress={() => setShowImport(true)} style={styles.ghostBtn}>
            <Ionicons name="cloud-upload-outline" size={16} color={colors.textSecondary} />
            <Text style={styles.ghostBtnText}>Import JSON Backup</Text>
          </Pressable>

          {exportMsg && <Text style={styles.successMsg}>{exportMsg}</Text>}
        </View>

        {/* Cloud Sync Section */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Team Cloud Sync (Optional Supabase)</Text>
          <Text style={styles.cardSub}>
            Works 100% offline on set. Connect Supabase to sync projects across VFX Sup, Data Wrangler, and Post.
          </Text>

          <Text style={styles.statusLine}>
            Status: {syncStatus.message}
            {syncStatus.lastSyncedAt
              ? ` (${new Date(syncStatus.lastSyncedAt).toLocaleTimeString()})`
              : ''}
          </Text>

          <Text style={styles.inputLabel}>Supabase Project URL</Text>
          <TextInput
            style={styles.input}
            placeholder="https://xxxx.supabase.co"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            value={syncConfig.supabaseUrl}
            onChangeText={(v) => updateSyncConfig({ supabaseUrl: v })}
          />

          <Text style={styles.inputLabel}>Supabase Anon Key</Text>
          <TextInput
            style={styles.input}
            placeholder="eyJhbGciOi..."
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            secureTextEntry
            value={syncConfig.supabaseAnonKey}
            onChangeText={(v) => updateSyncConfig({ supabaseAnonKey: v })}
          />

          <Text style={styles.inputLabel}>Team Workspace Code</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. AETHER-UNIT1"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="characters"
            value={syncConfig.workspaceCode}
            onChangeText={(v) => updateSyncConfig({ workspaceCode: v })}
          />

          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Auto-Sync when online</Text>
            <Switch
              value={syncConfig.autoSync}
              onValueChange={(v) => updateSyncConfig({ autoSync: v })}
              trackColor={{ false: colors.border, true: colors.accentSoft }}
              thumbColor={syncConfig.autoSync ? colors.accent : colors.textMuted}
            />
          </View>

          <View style={styles.btnRow}>
            <Pressable onPress={handleTest} style={styles.secondaryBtn}>
              <Text style={styles.secondaryBtnText}>Test Connection</Text>
            </Pressable>
            <Pressable onPress={runTwoWaySync} style={styles.primaryBtnFlex}>
              <Text style={styles.primaryBtnText}>Sync Now</Text>
            </Pressable>
          </View>

          <View style={styles.btnRow}>
            <Pressable onPress={runPushSync} style={styles.ghostBtnFlex}>
              <Text style={styles.ghostBtnText}>Push Local → Cloud</Text>
            </Pressable>
            <Pressable onPress={runPullSync} style={styles.ghostBtnFlex}>
              <Text style={styles.ghostBtnText}>Pull Cloud → Local</Text>
            </Pressable>
          </View>

          {testResult && <Text style={styles.infoMsg}>{testResult}</Text>}

          <Pressable onPress={() => setShowGuide((v) => !v)} style={styles.guideToggle}>
            <Text style={styles.guideToggleText}>
              {showGuide ? 'Hide' : 'Show'} 2-Minute Supabase Setup Guide
            </Text>
            <Ionicons
              name={showGuide ? 'chevron-up' : 'chevron-down'}
              size={16}
              color={colors.info}
            />
          </Pressable>

          {showGuide && (
            <View style={styles.guideBox}>
              <Text style={styles.guideText}>
                1. Create a free project at supabase.com.{'\n'}
                2. Open SQL Editor and run the contents of{' '}
                <Text style={{ fontWeight: '700' }}>supabase/schema.sql</Text> from this repo.{'\n'}
                3. Copy Project URL & Anon Key into the fields above.{'\n'}
                4. Share the same Team Workspace Code with your crew.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      <FormModal
        visible={showImport}
        title="Import JSON Backup"
        onClose={() => setShowImport(false)}
      >
        <Text style={styles.cardSub}>
          Paste exported VFX Slate JSON below to restore or merge projects.
        </Text>
        <TextInput
          style={[styles.input, { minHeight: 140, textAlignVertical: 'top' }]}
          multiline
          placeholder='{"projects": [...]}'
          placeholderTextColor={colors.textMuted}
          value={importText}
          onChangeText={setImportText}
        />
        <Pressable onPress={handleImport} style={styles.primaryBtn}>
          <Text style={styles.primaryBtnText}>Import Projects</Text>
        </Pressable>
      </FormModal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  headerTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: '800' },
  scrollContent: { padding: spacing.lg, gap: spacing.md, paddingBottom: 40 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  cardTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: '700' },
  cardSub: { color: colors.textSecondary, fontSize: 12 },
  statusLine: { color: colors.info, fontSize: 12, fontWeight: '600' },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.accent,
    paddingVertical: 12,
    borderRadius: radii.md,
  },
  primaryBtnFlex: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    paddingVertical: 11,
    borderRadius: radii.md,
  },
  primaryBtnText: { color: '#0B0E14', fontSize: 14, fontWeight: '800' },
  btnRow: { flexDirection: 'row', gap: spacing.sm },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accent,
    paddingVertical: 10,
    borderRadius: radii.md,
  },
  secondaryBtnText: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  ghostBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 10,
    borderRadius: radii.md,
  },
  ghostBtnFlex: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 9,
    borderRadius: radii.md,
  },
  ghostBtnText: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  successMsg: { color: colors.success, fontSize: 12, fontWeight: '600' },
  infoMsg: { color: colors.info, fontSize: 12, fontWeight: '600' },
  inputLabel: { color: colors.textSecondary, fontSize: 12, fontWeight: '600', marginTop: 2 },
  input: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    color: colors.textPrimary,
    fontSize: 13,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  switchLabel: { color: colors.textPrimary, fontSize: 13, fontWeight: '600' },
  guideToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
  },
  guideToggleText: { color: colors.info, fontSize: 12, fontWeight: '700' },
  guideBox: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  guideText: { color: colors.textSecondary, fontSize: 12, lineHeight: 18 },
});
