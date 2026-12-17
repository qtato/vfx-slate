import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useVfxStore } from '../context/VfxStoreContext';
import { useTheme } from '../theme/ThemeContext';
import { webData } from '../theme/webProps';
import { useDesktopColumns, useIsDesktop } from '../hooks/useIsDesktop';
import { getProjectStats } from '../utils/exportReport';
import { Badge } from '../components/Badge';
import { FormModal } from '../components/FormModal';
import { JoinCodeModal } from '../components/JoinCodeModal';
import { ProgressBar } from '../components/ProgressBar';
import { ShareProjectModal } from '../components/ShareProjectModal';
import { colors, radii, spacing } from '../theme/colors';
import type { Project } from '../types/vfx';

interface ProjectsScreenProps {
  onOpenChecklist: () => void;
}

export const ProjectsScreen: React.FC<ProjectsScreenProps> = ({ onOpenChecklist }) => {
  const { theme } = useTheme();
  const isDesktop = useIsDesktop();
  const cols = useDesktopColumns();
  const {
    projects,
    activeProject,
    user,
    firebaseConfigured,
    cloudStatus,
    signInGoogle,
    selectProject,
    addProject,
    updateProject,
    deleteProject,
    resetDemoProject,
  } = useVfxStore();

  const [showProjModal, setShowProjModal] = useState(false);
  const [editingProjId, setEditingProjId] = useState<string | null>(null);
  const [projName, setProjName] = useState('');
  const [projNotes, setProjNotes] = useState('');
  const [starterTemplate, setStarterTemplate] = useState<'blank' | 'vfx_starter'>('blank');

  const [shareProject, setShareProject] = useState<Project | null>(null);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Project | null>(null);

  const openNewProject = () => {
    setEditingProjId(null);
    setProjName('');
    setProjNotes('');
    setStarterTemplate('blank');
    setShowProjModal(true);
  };

  const openEditProject = (proj: Project) => {
    setEditingProjId(proj.id);
    setProjName(proj.name);
    setProjNotes(proj.notes);
    setShowProjModal(true);
  };

  const handleSaveProject = () => {
    if (editingProjId) {
      updateProject(editingProjId, { name: projName, notes: projNotes });
      setShowProjModal(false);
      setEditingProjId(null);
      return;
    }
    addProject({ name: projName, notes: projNotes, starterTemplate });
    setShowProjModal(false);
    onOpenChecklist();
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
        <View style={{ flex: 1 }}>
          <Text style={[styles.brandTitle, { color: theme.headerText }]}>VFX SLATE</Text>
          <Text style={[styles.brandSub, { color: theme.headerSubText }]} numberOfLines={1}>
            {user ? `${user.displayName} (${user.email})` : 'Custom VFX Checklists'}
          </Text>
        </View>
        <View style={styles.rowCenter}>
          <Pressable onPress={() => setShowJoinModal(true)} style={styles.joinBtn}>
            <Ionicons name="key-outline" size={14} color={colors.accent} />
            <Text style={styles.joinBtnText}>Join</Text>
          </Pressable>
          <Pressable onPress={openNewProject} style={styles.primarySmallBtn}>
            <Ionicons name="add" size={16} color="#0B0E14" />
            <Text style={styles.primarySmallBtnText}>Project</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isDesktop && styles.scrollContentDesktop,
        ]}
      >
        <View style={styles.syncPillRow}>
          <Badge
            label={
              cloudStatus.mode === 'live'
                ? 'LIVE GOOGLE SYNC'
                : firebaseConfigured
                ? 'GUEST OFFLINE'
                : 'OFFLINE READY'
            }
            color={cloudStatus.mode === 'live' ? colors.success : colors.info}
            bgColor={cloudStatus.mode === 'live' ? colors.successSoft : colors.infoSoft}
          />
          {!user && firebaseConfigured && (
            <Pressable onPress={signInGoogle} style={styles.joinBtn}>
              <Ionicons name="logo-google" size={13} color={colors.accent} />
              <Text style={styles.joinBtnText}>Sign in</Text>
            </Pressable>
          )}
          {projects.length === 0 && (
            <Pressable onPress={resetDemoProject}>
              <Text style={styles.linkText}>Load Example</Text>
            </Pressable>
          )}
        </View>

        <View style={isDesktop ? styles.desktopGrid : styles.mobileStack}>
          {projects.map((proj) => {
          const stats = getProjectStats(proj);
          const isCurrent = activeProject?.id === proj.id;
          const crewCount = Object.keys(proj.members || {}).length;
          return (
            <Pressable
              key={proj.id}
              {...webData({ role: 'card' })}
              onPress={() => {
                selectProject(proj.id);
                onOpenChecklist();
              }}
              style={[
                styles.projectCard,
                {
                  backgroundColor: theme.surface,
                  borderColor: isCurrent ? theme.accent : theme.border,
                  borderRadius: theme.cardRadius,
                },
                isDesktop && {
                  width: cols === 3 ? '32%' : '48.8%',
                  minWidth: 300,
                  flexGrow: 1,
                },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={styles.projectTitle}>{proj.name}</Text>
                <View style={styles.rowCenter}>
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation?.();
                      setShareProject(proj);
                    }}
                    hitSlop={8}
                    style={{ padding: 4 }}
                  >
                    <Ionicons name="share-social-outline" size={17} color={colors.accent} />
                  </Pressable>
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation?.();
                      openEditProject(proj);
                    }}
                    hitSlop={8}
                    style={{ padding: 4 }}
                  >
                    <Ionicons name="create-outline" size={17} color={colors.textSecondary} />
                  </Pressable>
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation?.();
                      setConfirmDelete(proj);
                    }}
                    hitSlop={8}
                    style={{ padding: 4 }}
                  >
                    <Ionicons name="trash-outline" size={17} color={colors.danger} />
                  </Pressable>
                </View>
              </View>

              {proj.notes ? (
                <Text style={styles.projectMeta} numberOfLines={2}>
                  {proj.notes}
                </Text>
              ) : null}

              <View style={styles.tagRow}>
                <Badge
                  label={crewCount > 1 ? `SHARED • ${crewCount} CREW` : 'PERSONAL'}
                  color={crewCount > 1 ? colors.info : colors.textSecondary}
                  bgColor={crewCount > 1 ? colors.infoSoft : colors.surfaceElevated}
                />
                {proj.shareCode ? (
                  <Badge
                    label={`CODE: ${proj.shareCode}`}
                    color={colors.accent}
                    bgColor={colors.accentSoft}
                  />
                ) : null}
              </View>

              <Text style={styles.projectMeta}>
                {stats.listCount} Lists • {stats.doneItems}/{stats.totalItems} Done
              </Text>
              <View style={styles.footerRow}>
                <View style={{ flex: 1 }}>
                  <ProgressBar
                    percent={stats.percent}
                    color={stats.percent === 100 ? colors.success : colors.accent}
                  />
                </View>
                <Text style={styles.pctLabel}>{stats.percent}%</Text>
              </View>
            </Pressable>
          );
        })}
        </View>
      </ScrollView>

      {/* New / Edit Project Modal */}
      <FormModal
        visible={showProjModal}
        title={editingProjId ? 'Edit Project' : 'New VFX Project'}
        onClose={() => setShowProjModal(false)}
      >
        <Text style={styles.inputLabel}>Project Name</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Commercial VFX — Shot 01"
          placeholderTextColor={colors.textMuted}
          value={projName}
          onChangeText={setProjName}
        />
        <Text style={styles.inputLabel}>Description (Optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="Notes or deliverables overview"
          placeholderTextColor={colors.textMuted}
          value={projNotes}
          onChangeText={setProjNotes}
        />
        {!editingProjId && (
          <>
            <Text style={styles.inputLabel}>Initial Setup</Text>
            <View style={styles.rowCenter}>
              <Pressable
                onPress={() => setStarterTemplate('blank')}
                style={[
                  styles.choiceChip,
                  starterTemplate === 'blank' && styles.choiceChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.choiceChipText,
                    starterTemplate === 'blank' && styles.choiceChipTextActive,
                  ]}
                >
                  Start Blank (My Own Lists)
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setStarterTemplate('vfx_starter')}
                style={[
                  styles.choiceChip,
                  starterTemplate === 'vfx_starter' && styles.choiceChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.choiceChipText,
                    starterTemplate === 'vfx_starter' && styles.choiceChipTextActive,
                  ]}
                >
                  VFX Starter Lists
                </Text>
              </Pressable>
            </View>
          </>
        )}
        <Pressable onPress={handleSaveProject} style={styles.submitBtn}>
          <Text style={styles.submitBtnText}>
            {editingProjId ? 'Save Project' : 'Create & Open Checklist'}
          </Text>
        </Pressable>
      </FormModal>

      {/* Delete Confirmation */}
      <FormModal
        visible={Boolean(confirmDelete)}
        title="Delete Project?"
        onClose={() => setConfirmDelete(null)}
      >
        <Text style={styles.confirmText}>
          Delete{' '}
          <Text style={{ fontWeight: '800', color: colors.textPrimary }}>
            {confirmDelete?.name}
          </Text>
          ? This cannot be undone.
        </Text>
        <View style={styles.confirmRow}>
          <Pressable onPress={() => setConfirmDelete(null)} style={styles.cancelBtn}>
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              if (confirmDelete) deleteProject(confirmDelete.id);
              setConfirmDelete(null);
            }}
            style={styles.dangerBtn}
          >
            <Text style={styles.dangerBtnText}>Delete</Text>
          </Pressable>
        </View>
      </FormModal>

      <ShareProjectModal
        visible={Boolean(shareProject)}
        project={shareProject}
        onClose={() => setShareProject(null)}
      />
      <JoinCodeModal
        visible={showJoinModal}
        onClose={() => setShowJoinModal(false)}
        onJoined={onOpenChecklist}
      />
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
    gap: spacing.sm,
  },
  brandTitle: { color: colors.accent, fontSize: 20, fontWeight: '800', letterSpacing: 1.2 },
  brandSub: { color: colors.textSecondary, fontSize: 12 },
  primarySmallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.accent,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
  },
  primarySmallBtnText: { color: '#0B0E14', fontSize: 13, fontWeight: '700' },
  joinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.accentSoft,
  },
  joinBtnText: { color: colors.accent, fontSize: 12, fontWeight: '700' },
  scrollContent: { padding: spacing.lg, gap: spacing.md, paddingBottom: 40 },
  scrollContentDesktop: {
    padding: 24,
    maxWidth: 1320,
    width: '100%',
    alignSelf: 'center',
  },
  mobileStack: { gap: spacing.md },
  desktopGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    gap: 16,
  },
  syncPillRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  linkText: { color: colors.accent, fontSize: 13, fontWeight: '600' },
  projectCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  projectCardActive: { borderColor: colors.accent },
  projectTitle: { color: colors.textPrimary, fontSize: 17, fontWeight: '700', flex: 1 },
  projectMeta: { color: colors.textSecondary, fontSize: 13 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  footerRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  pctLabel: { color: colors.textPrimary, fontSize: 12, fontWeight: '700', width: 34 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  inputLabel: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  input: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    color: colors.textPrimary,
    fontSize: 14,
  },
  choiceChip: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  choiceChipActive: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  choiceChipText: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  choiceChipTextActive: { color: colors.accent, fontWeight: '700' },
  submitBtn: {
    backgroundColor: colors.accent,
    borderRadius: radii.md,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  submitBtnText: { color: '#0B0E14', fontSize: 15, fontWeight: '800' },
  confirmText: { color: colors.textSecondary, fontSize: 14, lineHeight: 20 },
  confirmRow: { flexDirection: 'row', gap: spacing.sm, marginTop: 8 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  cancelBtnText: { color: colors.textSecondary, fontSize: 14, fontWeight: '700' },
  dangerBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radii.md,
    backgroundColor: colors.danger,
    alignItems: 'center',
  },
  dangerBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
});
