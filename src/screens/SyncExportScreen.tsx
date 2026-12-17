import React, { useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useVfxStore } from '../context/VfxStoreContext';
import { useTheme } from '../theme/ThemeContext';
import { webData } from '../theme/webProps';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { ThemePickerModal } from '../components/ThemePickerModal';
import {
  exportCsvFile,
  exportJsonBackup,
  exportPdfReport,
  validateImportedJson,
} from '../utils/exportReport';
import { Badge } from '../components/Badge';
import { FormModal } from '../components/FormModal';
import { JoinCodeModal } from '../components/JoinCodeModal';
import { ShareProjectModal } from '../components/ShareProjectModal';
import { colors, radii, spacing } from '../theme/colors';

export const SyncExportScreen: React.FC = () => {
  const { theme } = useTheme();
  const isDesktop = useIsDesktop();
  const {
    projects,
    activeProject,
    firebaseConfigured,
    user,
    displayName,
    authLoading,
    authError,
    cloudStatus,
    localGuestProjectsCount,
    signInGoogle,
    signOutUser,
    updateDisplayName,
    importLocalProjectsToCloud,
    importProjectsFromJson,
  } = useVfxStore();

  const [exportMsg, setExportMsg] = useState<string | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState('');
  const [showJoin, setShowJoin] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showTheme, setShowTheme] = useState(false);
  const [showEditName, setShowEditName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');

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
      setExportMsg(`Imported ${count} project(s).`);
    } catch (err) {
      Alert.alert('Invalid JSON', err instanceof Error ? err.message : 'Could not parse JSON.');
    }
  };

  const handleUploadLocal = async () => {
    try {
      const count = await importLocalProjectsToCloud();
      setExportMsg(`Uploaded ${count} local project(s) to your Google cloud account.`);
    } catch (err) {
      Alert.alert('Upload Error', err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const containerBg =
    Platform.OS === 'web' && theme.vibe === 'modern' ? 'transparent' : theme.bg;

  return (
    <View style={[styles.container, { backgroundColor: containerBg }]}>
      <View
        {...webData({ safe: 'top', role: 'header' })}
        style={[
          styles.header,
          {
            backgroundColor: theme.headerBg,
            borderBottomColor: theme.border,
            paddingTop: 12,
          },
        ]}
      >
        <Text style={[styles.headerTitle, { color: theme.headerText }]}>
          Account, Vibe & Export
        </Text>
        <Badge
          label={cloudStatus.mode.toUpperCase()}
          color={
            cloudStatus.mode === 'live'
              ? colors.success
              : cloudStatus.mode === 'error'
              ? colors.danger
              : colors.info
          }
          bgColor={
            cloudStatus.mode === 'live'
              ? colors.successSoft
              : cloudStatus.mode === 'error'
              ? colors.dangerSoft
              : colors.infoSoft
          }
        />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isDesktop && styles.scrollContentDesktop,
        ]}
      >
        {/* UI Vibe & Colors */}
        <View
          {...webData({ role: 'card' })}
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              borderRadius: theme.cardRadius,
            },
          ]}
        >
          <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
            UI Vibe & Colors
          </Text>
          <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
            Current: {theme.label} — {theme.tagline}
          </Text>
          <Pressable
            onPress={() => setShowTheme(true)}
            style={[
              styles.secondaryBtn,
              { backgroundColor: theme.accentSoft, borderColor: theme.accent },
            ]}
          >
            <Ionicons name="color-palette-outline" size={16} color={theme.accent} />
            <Text style={[styles.secondaryBtnText, { color: theme.accent }]}>
              Change UI Vibe & Color
            </Text>
          </Pressable>
        </View>

        {/* Google Account & Live Sync */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Google Account & Crew Sync</Text>
          {!firebaseConfigured ? (
            <Text style={styles.cardSub}>
              Offline local mode active. Add your Firebase Web Config in `src/config/firebaseConfig.ts` to enable Gmail Sign-In and Share Codes.
            </Text>
          ) : !user ? (
            <>
              <Text style={styles.cardSub}>
                Sign in with your Gmail account to save personal projects in the cloud and share live checklists with crew using a Share Code.
              </Text>
              {authError && <Text style={styles.errorMsg}>{authError}</Text>}
              <Pressable
                onPress={signInGoogle}
                disabled={authLoading}
                style={styles.primaryBtn}
              >
                <Ionicons name="logo-google" size={18} color="#0B0E14" />
                <Text style={styles.primaryBtnText}>
                  {authLoading ? 'Signing in...' : 'Sign in with Google (Gmail)'}
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              <View style={styles.userCard}>
                <View style={styles.avatarCircle}>
                  <Text style={styles.avatarText}>
                    {displayName.slice(0, 2).toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.userName}>{displayName}</Text>
                  <Text style={styles.userEmail}>{user.email}</Text>
                </View>
                <Pressable
                  onPress={() => {
                    setNameDraft(displayName);
                    setShowEditName(true);
                  }}
                  style={styles.signOutBtn}
                >
                  <Text style={styles.signOutText}>Edit Name</Text>
                </Pressable>
                <Pressable onPress={signOutUser} style={styles.signOutBtn}>
                  <Text style={styles.signOutText}>Sign Out</Text>
                </Pressable>
              </View>

              <Text style={styles.statusLine}>{cloudStatus.message}</Text>

              <View style={styles.btnRow}>
                <Pressable onPress={() => setShowJoin(true)} style={styles.secondaryBtn}>
                  <Ionicons name="key-outline" size={16} color={colors.accent} />
                  <Text style={styles.secondaryBtnText}>Join with Code</Text>
                </Pressable>
                {activeProject && (
                  <Pressable onPress={() => setShowShare(true)} style={styles.secondaryBtn}>
                    <Ionicons name="share-social-outline" size={16} color={colors.accent} />
                    <Text style={styles.secondaryBtnText}>Share Active</Text>
                  </Pressable>
                )}
              </View>

              {localGuestProjectsCount > 0 && (
                <Pressable onPress={handleUploadLocal} style={styles.ghostBtn}>
                  <Ionicons name="cloud-upload-outline" size={16} color={colors.textSecondary} />
                  <Text style={styles.ghostBtnText}>
                    Upload {localGuestProjectsCount} Offline Project(s) to Cloud
                  </Text>
                </Pressable>
              )}
            </>
          )}
        </View>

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

      <JoinCodeModal visible={showJoin} onClose={() => setShowJoin(false)} />
      <ShareProjectModal
        visible={showShare}
        project={activeProject}
        onClose={() => setShowShare(false)}
      />
      <ThemePickerModal visible={showTheme} onClose={() => setShowTheme(false)} />

      <FormModal
        visible={showEditName}
        title="Edit Display Name"
        onClose={() => setShowEditName(false)}
      >
        <Text style={styles.cardSub}>
          Shown to crew when you're working on items, checking off tasks, or commenting.
        </Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Alex (VFX Lead)"
          placeholderTextColor={colors.textMuted}
          value={nameDraft}
          onChangeText={setNameDraft}
        />
        <Pressable
          onPress={async () => {
            try {
              await updateDisplayName(nameDraft);
              setShowEditName(false);
              setExportMsg(`Display name updated to "${nameDraft.trim()}".`);
              setTimeout(() => setExportMsg(null), 3000);
            } catch (err) {
              Alert.alert(
                'Invalid Name',
                err instanceof Error ? err.message : 'Enter a valid name.'
              );
            }
          }}
          style={styles.primaryBtn}
        >
          <Text style={styles.primaryBtnText}>Save Name</Text>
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
  scrollContentDesktop: {
    padding: 24,
    maxWidth: 960,
    width: '100%',
    alignSelf: 'center',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  cardTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: '700' },
  cardSub: { color: colors.textSecondary, fontSize: 12, lineHeight: 18 },
  statusLine: { color: colors.success, fontSize: 12, fontWeight: '600' },
  errorMsg: { color: colors.danger, fontSize: 12, fontWeight: '600' },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceElevated,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 999,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.accent, fontSize: 14, fontWeight: '800' },
  userName: { color: colors.textPrimary, fontSize: 14, fontWeight: '700' },
  userEmail: { color: colors.textSecondary, fontSize: 12 },
  signOutBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  signOutText: { color: colors.textSecondary, fontSize: 11, fontWeight: '700' },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.accent,
    paddingVertical: 12,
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
  ghostBtnText: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  successMsg: { color: colors.success, fontSize: 12, fontWeight: '600' },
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
});
