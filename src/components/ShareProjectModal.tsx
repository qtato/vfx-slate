import React, { useState } from 'react';
import { Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useVfxStore } from '../context/VfxStoreContext';
import { Badge } from './Badge';
import { FormModal } from './FormModal';
import { colors, radii, spacing } from '../theme/colors';
import type { Project } from '../types/vfx';

interface ShareProjectModalProps {
  visible: boolean;
  project: Project | null;
  onClose: () => void;
}

export const ShareProjectModal: React.FC<ShareProjectModalProps> = ({
  visible,
  project,
  onClose,
}) => {
  const {
    firebaseConfigured,
    user,
    signInGoogle,
    generateProjectShareCode,
    disableSharing,
    removeCollaborator,
    leaveSharedProject,
  } = useVfxStore();

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!project) return null;

  const isOwner = !project.ownerUid || project.ownerUid === user?.uid;
  const membersList = Object.values(project.members || {});

  const copyText = async (text: string, msg: string) => {
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        setFeedback(msg);
        setTimeout(() => setFeedback(null), 2500);
        return;
      }
      await Share.share({ message: text });
    } catch {
      setFeedback('Copy failed — select code manually.');
    }
  };

  const handleGenerate = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const code = await generateProjectShareCode(project.id);
      setFeedback(`Share code ${code} is active!`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Could not generate code.');
    } finally {
      setBusy(false);
    }
  };

  const handleDisable = async () => {
    setBusy(true);
    try {
      await disableSharing(project.id);
      setFeedback('Share code turned off.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormModal visible={visible} title={`Share: ${project.name}`} onClose={onClose}>
      {!firebaseConfigured ? (
        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>Firebase Setup Needed</Text>
          <Text style={styles.infoText}>
            Add your Firebase Web Config in `src/config/firebaseConfig.ts` to enable Google Sign-In and live Share Codes.
          </Text>
        </View>
      ) : !user ? (
        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>Sign in with Google to Share</Text>
          <Text style={styles.infoText}>
            Sign in with your Gmail account to generate a Share Code and sync checklists live with your crew.
          </Text>
          <Pressable onPress={signInGoogle} style={styles.primaryBtn}>
            <Ionicons name="logo-google" size={16} color="#0B0E14" />
            <Text style={styles.primaryBtnText}>Sign in with Google</Text>
          </Pressable>
        </View>
      ) : (
        <>
          {project.shareCode ? (
            <View style={styles.codeCard}>
              <Text style={styles.codeLabel}>ACTIVE SHARE CODE</Text>
              <Text style={styles.codeValue}>{project.shareCode}</Text>
              <View style={styles.btnRow}>
                <Pressable
                  onPress={() => copyText(project.shareCode!, 'Share code copied!')}
                  style={styles.secondaryBtn}
                >
                  <Ionicons name="copy-outline" size={16} color={colors.accent} />
                  <Text style={styles.secondaryBtnText}>Copy Code</Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    copyText(
                      `Join my VFX Slate shoot "${project.name}"!\nOpen: https://qtato.github.io/vfx-slate/\nSign in with Google -> Join Code: ${project.shareCode}`,
                      'Invite copied!'
                    )
                  }
                  style={styles.primaryBtnFlex}
                >
                  <Ionicons name="share-social-outline" size={16} color="#0B0E14" />
                  <Text style={styles.primaryBtnText}>Share Invite</Text>
                </Pressable>
              </View>
              {isOwner && (
                <View style={styles.btnRow}>
                  <Pressable onPress={handleGenerate} disabled={busy} style={styles.ghostBtn}>
                    <Text style={styles.ghostBtnText}>Rotate Code</Text>
                  </Pressable>
                  <Pressable onPress={handleDisable} disabled={busy} style={styles.ghostBtn}>
                    <Text style={[styles.ghostBtnText, { color: colors.danger }]}>
                      Turn Off Code
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>
          ) : (
            <View style={styles.infoBox}>
              <Text style={styles.infoTitle}>No Active Share Code</Text>
              <Text style={styles.infoText}>
                Generate a short code so other crew members can join this project and sync checklists in real time.
              </Text>
              {isOwner && (
                <Pressable onPress={handleGenerate} disabled={busy} style={styles.primaryBtn}>
                  <Ionicons name="key-outline" size={16} color="#0B0E14" />
                  <Text style={styles.primaryBtnText}>
                    {busy ? 'Generating...' : 'Generate Share Code'}
                  </Text>
                </Pressable>
              )}
            </View>
          )}

          {feedback && <Text style={styles.feedbackText}>{feedback}</Text>}

          <View style={styles.membersSection}>
            <Text style={styles.sectionTitle}>Synced Crew ({membersList.length || 1})</Text>
            {membersList.map((m) => (
              <View key={m.uid} style={styles.memberRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.memberName}>{m.name}</Text>
                  <Text style={styles.memberEmail}>{m.email}</Text>
                </View>
                <Badge
                  label={m.role.toUpperCase()}
                  color={m.role === 'owner' ? colors.accent : colors.info}
                  bgColor={m.role === 'owner' ? colors.accentSoft : colors.infoSoft}
                />
                {isOwner && m.uid !== user.uid && (
                  <Pressable
                    onPress={() => removeCollaborator(project.id, m.uid)}
                    hitSlop={8}
                    style={{ padding: 4 }}
                  >
                    <Ionicons name="close-circle-outline" size={18} color={colors.danger} />
                  </Pressable>
                )}
              </View>
            ))}
            {!isOwner && (
              <Pressable
                onPress={async () => {
                  await leaveSharedProject(project.id);
                  onClose();
                }}
                style={styles.leaveBtn}
              >
                <Text style={styles.leaveBtnText}>Leave Shared Project</Text>
              </Pressable>
            )}
          </View>
        </>
      )}
    </FormModal>
  );
};

const styles = StyleSheet.create({
  infoBox: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  infoTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: '700' },
  infoText: { color: colors.textSecondary, fontSize: 13, lineHeight: 18 },
  codeCard: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.accent,
    alignItems: 'center',
    gap: spacing.sm,
  },
  codeLabel: { color: colors.textSecondary, fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  codeValue: {
    color: colors.accent,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: 2,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  btnRow: { flexDirection: 'row', gap: spacing.sm, width: '100%' },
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.accent,
    paddingVertical: 10,
    borderRadius: radii.md,
  },
  primaryBtnText: { color: '#0B0E14', fontSize: 14, fontWeight: '800' },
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
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  ghostBtnText: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  feedbackText: { color: colors.info, fontSize: 12, textAlign: 'center', fontWeight: '600' },
  membersSection: { gap: spacing.sm, marginTop: 4 },
  sectionTitle: { color: colors.textSecondary, fontSize: 12, fontWeight: '700', textTransform: 'uppercase' },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surfaceElevated,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  memberName: { color: colors.textPrimary, fontSize: 14, fontWeight: '700' },
  memberEmail: { color: colors.textSecondary, fontSize: 12 },
  leaveBtn: {
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: radii.md,
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  leaveBtnText: { color: colors.danger, fontSize: 13, fontWeight: '700' },
});
