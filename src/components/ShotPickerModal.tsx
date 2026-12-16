import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useVfxStore } from '../context/VfxStoreContext';
import { getShotStats } from '../utils/exportReport';
import { colors, radii, spacing } from '../theme/colors';
import { FormModal } from './FormModal';

interface ShotPickerModalProps {
  visible: boolean;
  onClose: () => void;
}

export const ShotPickerModal: React.FC<ShotPickerModalProps> = ({ visible, onClose }) => {
  const { projects, activeShotId, selectShot } = useVfxStore();

  return (
    <FormModal visible={visible} title="Switch Active Shot" onClose={onClose}>
      {projects.map((project) => (
        <View key={project.id} style={styles.projectBlock}>
          <Text style={styles.projectName}>{project.name}</Text>
          {project.scenes.map((scene) => (
            <View key={scene.id} style={styles.sceneBlock}>
              <Text style={styles.sceneTitle}>
                SC {scene.sceneNumber} — {scene.title}
              </Text>
              {scene.shots.map((shot) => {
                const stats = getShotStats(shot);
                const isSelected = shot.id === activeShotId;
                return (
                  <Pressable
                    key={shot.id}
                    onPress={() => {
                      selectShot(project.id, scene.id, shot.id);
                      onClose();
                    }}
                    style={[styles.shotRow, isSelected && styles.shotRowActive]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.shotCode}>
                        {shot.shotCode}{' '}
                        <Text style={styles.slateText}>
                          {shot.slateNumber ? `(Slate ${shot.slateNumber})` : ''}
                        </Text>
                      </Text>
                      <Text style={styles.shotDesc} numberOfLines={1}>
                        {shot.description || 'No description'}
                      </Text>
                    </View>
                    <View style={styles.rightMeta}>
                      {stats.criticalRemaining > 0 && (
                        <View style={styles.critDot}>
                          <Text style={styles.critText}>{stats.criticalRemaining}!</Text>
                        </View>
                      )}
                      <Text style={styles.pctText}>{stats.percent}%</Text>
                      {isSelected && (
                        <Ionicons name="checkmark-circle" size={18} color={colors.accent} />
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      ))}
    </FormModal>
  );
};

const styles = StyleSheet.create({
  projectBlock: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  projectName: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  sceneBlock: {
    gap: spacing.xs,
    paddingLeft: spacing.xs,
  },
  sceneTitle: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  shotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  shotRowActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  shotCode: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  slateText: {
    color: colors.textSecondary,
    fontWeight: '500',
    fontSize: 12,
  },
  shotDesc: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  rightMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  critDot: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radii.pill,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  critText: {
    color: colors.danger,
    fontSize: 11,
    fontWeight: '800',
  },
  pctText: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
});
