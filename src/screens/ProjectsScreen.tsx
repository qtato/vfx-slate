import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useVfxStore } from '../context/VfxStoreContext';
import { SHOT_TEMPLATE_PRESETS, VFX_TAG_OPTIONS } from '../data/templates';
import { getProjectStats, getShotStats } from '../utils/exportReport';
import { Badge } from '../components/Badge';
import { FormModal } from '../components/FormModal';
import { JoinCodeModal } from '../components/JoinCodeModal';
import { ProgressBar } from '../components/ProgressBar';
import { ShareProjectModal } from '../components/ShareProjectModal';
import { CATEGORY_META, CATEGORY_ORDER, colors, radii, spacing } from '../theme/colors';
import type { ChecklistCategory, Scene, Shot, ShotStatus, ShotTemplateType } from '../types/vfx';

interface ProjectsScreenProps {
  onOpenShot: () => void;
}

const STATUS_COLORS: Record<ShotStatus, { color: string; bg: string; label: string }> = {
  prep: { color: colors.info, bg: colors.infoSoft, label: 'PREP' },
  shooting: { color: colors.accent, bg: colors.accentSoft, label: 'SHOOTING' },
  wrapped: { color: colors.success, bg: colors.successSoft, label: 'WRAPPED' },
};

export const ProjectsScreen: React.FC<ProjectsScreenProps> = ({ onOpenShot }) => {
  const {
    projects,
    activeProject,
    activeShotId,
    selectProject,
    selectShot,
    addProject,
    deleteProject,
    addScene,
    updateScene,
    reorderScene,
    deleteScene,
    addShot,
    updateShotInfo,
    deleteShot,
    resetDemoProject,
    user,
    firebaseConfigured,
    signInGoogle,
    cloudStatus,
  } = useVfxStore();

  const [viewingProjectId, setViewingProjectId] = useState<string | null>(null);
  const [shareProject, setShareProject] = useState<typeof activeProject>(null);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ShotStatus>('all');

  // New Project Modal
  const [showNewProj, setShowNewProj] = useState(false);
  const [projName, setProjName] = useState('');
  const [projCode, setProjCode] = useState('');
  const [projDirector, setProjDirector] = useState('');
  const [projSup, setProjSup] = useState('');
  const [projLocation, setProjLocation] = useState('');

  // New / Edit Scene Modal
  const [showNewScene, setShowNewScene] = useState(false);
  const [editingSceneId, setEditingSceneId] = useState<string | null>(null);
  const [scNum, setScNum] = useState('');
  const [scTitle, setScTitle] = useState('');
  const [scLocation, setScLocation] = useState('');
  const [scNotes, setScNotes] = useState('');
  const [scIntExt, setScIntExt] = useState<Scene['intExt']>('EXT');
  const [scTod, setScTod] = useState<Scene['timeOfDay']>('DAY');
  const [addStarterShot, setAddStarterShot] = useState(true);
  const [starterCats, setStarterCats] = useState<ChecklistCategory[]>([...CATEGORY_ORDER]);

  // New / Edit Shot Modal
  const [shotModalSceneId, setShotModalSceneId] = useState<string | null>(null);
  const [editingShotTarget, setEditingShotTarget] = useState<{ sceneId: string; shotId: string } | null>(null);
  const [shCode, setShCode] = useState('SH 010');
  const [shSlate, setShSlate] = useState('');
  const [shDesc, setShDesc] = useState('');
  const [shTemplate, setShTemplate] = useState<ShotTemplateType>('full_vfx_3dgs');
  const [shTags, setShTags] = useState<string[]>(['HDRI', '3DGS']);
  const [shCats, setShCats] = useState<ChecklistCategory[]>([...CATEGORY_ORDER]);

  // Delete Confirmation Modal
  const [confirmDelete, setConfirmDelete] = useState<
    | { type: 'scene'; sceneId: string; label: string }
    | { type: 'shot'; sceneId: string; shotId: string; label: string }
    | null
  >(null);

  const currentProject = useMemo(
    () => projects.find((p) => p.id === viewingProjectId) || null,
    [projects, viewingProjectId]
  );

  const handleCreateProject = () => {
    const id = addProject({
      name: projName,
      productionCode: projCode,
      director: projDirector,
      vfxSupervisor: projSup,
      shootDate: new Date().toISOString().slice(0, 10),
      location: projLocation,
    });
    setProjName('');
    setProjCode('');
    setProjDirector('');
    setProjSup('');
    setProjLocation('');
    setShowNewProj(false);
    setViewingProjectId(id);
  };

  const openAddSceneModal = () => {
    setEditingSceneId(null);
    setScNum('');
    setScTitle('');
    setScLocation(currentProject?.location || '');
    setScNotes('');
    setScIntExt('EXT');
    setScTod('DAY');
    setAddStarterShot(true);
    setStarterCats([...CATEGORY_ORDER]);
    setShowNewScene(true);
  };

  const openEditSceneModal = (scene: Scene) => {
    setEditingSceneId(scene.id);
    setScNum(scene.sceneNumber);
    setScTitle(scene.title);
    setScLocation(scene.location);
    setScNotes(scene.notes);
    setScIntExt(scene.intExt);
    setScTod(scene.timeOfDay);
    setShowNewScene(true);
  };

  const handleSaveScene = () => {
    if (!currentProject) return;
    if (editingSceneId) {
      updateScene(currentProject.id, editingSceneId, {
        sceneNumber: scNum || '01',
        title: scTitle || 'Scene',
        intExt: scIntExt,
        timeOfDay: scTod,
        location: scLocation,
        notes: scNotes,
      });
    } else {
      addScene(currentProject.id, {
        sceneNumber: scNum || '01',
        title: scTitle || 'New Scene',
        intExt: scIntExt,
        timeOfDay: scTod,
        location: scLocation || currentProject.location,
        notes: scNotes,
        starterShotCategories: addStarterShot ? starterCats : undefined,
      });
    }
    setShowNewScene(false);
    setEditingSceneId(null);
  };

  const openAddShotModal = (sceneId: string) => {
    setEditingShotTarget(null);
    setShCode('SH 010');
    setShSlate('');
    setShDesc('');
    setShTemplate('full_vfx_3dgs');
    setShTags(['HDRI', '3DGS']);
    setShCats([...CATEGORY_ORDER]);
    setShotModalSceneId(sceneId);
  };

  const openEditShotModal = (sceneId: string, shot: Shot) => {
    setEditingShotTarget({ sceneId, shotId: shot.id });
    setShCode(shot.shotCode);
    setShSlate(shot.slateNumber);
    setShDesc(shot.description);
    setShTags(shot.vfxTags);
    setShotModalSceneId(sceneId);
  };

  const handleSaveShot = () => {
    if (!currentProject || !shotModalSceneId) return;
    if (editingShotTarget) {
      updateShotInfo(currentProject.id, editingShotTarget.sceneId, editingShotTarget.shotId, {
        shotCode: shCode || 'SH 010',
        slateNumber: shSlate,
        description: shDesc,
        vfxTags: shTags,
      });
      setShotModalSceneId(null);
      setEditingShotTarget(null);
      return;
    }
    addShot(currentProject.id, shotModalSceneId, {
      shotCode: shCode || 'SH 010',
      description: shDesc,
      slateNumber: shSlate,
      vfxTags: shTags,
      templateType: shTemplate,
      selectedCategories: shCats,
    });
    setShotModalSceneId(null);
    setShCode('SH 020');
    setShSlate('');
    setShDesc('');
    onOpenShot();
  };

  const toggleCat = (
    cat: ChecklistCategory,
    setter: React.Dispatch<React.SetStateAction<ChecklistCategory[]>>
  ) => {
    setter((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const toggleTag = (tag: string) => {
    setShTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  // PROJECT DETAIL VIEW
  if (currentProject) {
    const pStats = getProjectStats(currentProject);
    return (
      <View style={styles.container}>
        <View style={styles.topBar}>
          <Pressable
            onPress={() => setViewingProjectId(null)}
            style={styles.backBtn}
          >
            <Ionicons name="chevron-back" size={20} color={colors.accent} />
            <Text style={styles.backText}>Projects</Text>
          </Pressable>
          <View style={styles.rowCenter}>
            <Pressable
              onPress={() => setShareProject(currentProject)}
              style={styles.addShotBtn}
            >
              <Ionicons name="share-social-outline" size={15} color={colors.accent} />
              <Text style={styles.addShotText}>Share</Text>
            </Pressable>
            <Pressable
              onPress={openAddSceneModal}
              style={styles.primarySmallBtn}
            >
              <Ionicons name="add" size={16} color="#0B0E14" />
              <Text style={styles.primarySmallBtnText}>Scene</Text>
            </Pressable>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.heroCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.heroTitle}>{currentProject.name}</Text>
              <Badge
                label={currentProject.productionCode || 'SHOOT'}
                color={colors.accent}
                bgColor={colors.accentSoft}
              />
            </View>
            <Text style={styles.heroSub}>
              VFX Sup: {currentProject.vfxSupervisor || '—'} • Dir:{' '}
              {currentProject.director || '—'}
            </Text>
            <Text style={styles.heroSub}>
              {currentProject.shootDate} • {currentProject.location || 'Location TBD'}
            </Text>
            <View style={styles.kpiRow}>
              <Text style={styles.kpiText}>
                {pStats.shotCount} Shots • {pStats.percent}% Complete
              </Text>
              {pStats.criticalRemaining > 0 && (
                <Text style={styles.critCountText}>
                  {pStats.criticalRemaining} Critical Missing
                </Text>
              )}
            </View>
            <ProgressBar
              percent={pStats.percent}
              color={pStats.criticalRemaining > 0 ? colors.accent : colors.success}
            />
          </View>

          <View style={styles.filterBar}>
            <TextInput
              style={styles.searchInput}
              placeholder="Search shot, slate, or tag..."
              placeholderTextColor={colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillRow}>
              {(['all', 'prep', 'shooting', 'wrapped'] as const).map((st) => (
                <Pressable
                  key={st}
                  onPress={() => setStatusFilter(st)}
                  style={[
                    styles.filterPill,
                    statusFilter === st && styles.filterPillActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.filterPillText,
                      statusFilter === st && styles.filterPillTextActive,
                    ]}
                  >
                    {st.toUpperCase()}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {currentProject.scenes.map((scene) => {
            const filteredShots = scene.shots.filter((sh) => {
              if (statusFilter !== 'all' && sh.status !== statusFilter) return false;
              if (!searchQuery.trim()) return true;
              const q = searchQuery.toLowerCase();
              return (
                sh.shotCode.toLowerCase().includes(q) ||
                sh.slateNumber.toLowerCase().includes(q) ||
                sh.description.toLowerCase().includes(q) ||
                sh.vfxTags.some((t) => t.toLowerCase().includes(q))
              );
            });

            return (
              <View key={scene.id} style={styles.sceneCard}>
                <View style={styles.sceneHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sceneTitle}>
                      SC {scene.sceneNumber} — {scene.title}
                    </Text>
                    <Text style={styles.sceneMeta}>
                      {scene.intExt} • {scene.timeOfDay} • {scene.location || 'Set'}
                    </Text>
                    {scene.notes ? (
                      <Text style={styles.sceneNotesPreview} numberOfLines={1}>
                        {scene.notes}
                      </Text>
                    ) : null}
                  </View>
                  <View style={styles.sceneActions}>
                    <Pressable
                      onPress={() => reorderScene(currentProject.id, scene.id, 'up')}
                      hitSlop={6}
                      style={styles.iconActionBtn}
                    >
                      <Ionicons name="chevron-up" size={16} color={colors.textSecondary} />
                    </Pressable>
                    <Pressable
                      onPress={() => reorderScene(currentProject.id, scene.id, 'down')}
                      hitSlop={6}
                      style={styles.iconActionBtn}
                    >
                      <Ionicons name="chevron-down" size={16} color={colors.textSecondary} />
                    </Pressable>
                    <Pressable
                      onPress={() => openEditSceneModal(scene)}
                      hitSlop={6}
                      style={styles.iconActionBtn}
                    >
                      <Ionicons name="create-outline" size={16} color={colors.textSecondary} />
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        setConfirmDelete({
                          type: 'scene',
                          sceneId: scene.id,
                          label: `SC ${scene.sceneNumber} — ${scene.title}`,
                        })
                      }
                      hitSlop={6}
                      style={styles.iconActionBtn}
                    >
                      <Ionicons name="trash-outline" size={16} color={colors.danger} />
                    </Pressable>
                    <Pressable
                      onPress={() => openAddShotModal(scene.id)}
                      style={styles.addShotBtn}
                    >
                      <Ionicons name="add" size={16} color={colors.accent} />
                      <Text style={styles.addShotText}>Shot</Text>
                    </Pressable>
                  </View>
                </View>

                {filteredShots.length === 0 ? (
                  <Text style={styles.emptyText}>No matching shots in this scene.</Text>
                ) : (
                  filteredShots.map((shot) => {
                    const st = getShotStats(shot);
                    const stMeta = STATUS_COLORS[shot.status];
                    const isActive = shot.id === activeShotId;
                    const camSummary = [
                      shot.cameraData.focalLengthMm
                        ? `${shot.cameraData.focalLengthMm}mm`
                        : null,
                      shot.cameraData.tStop || null,
                      shot.cameraData.fps ? `${shot.cameraData.fps}fps` : null,
                    ]
                      .filter(Boolean)
                      .join(' • ');

                    return (
                      <Pressable
                        key={shot.id}
                        onPress={() => {
                          selectShot(currentProject.id, scene.id, shot.id);
                          onOpenShot();
                        }}
                        style={[styles.shotCard, isActive && styles.shotCardActive]}
                      >
                        <View style={styles.rowBetween}>
                          <View style={styles.rowCenter}>
                            <Text style={styles.shotCode}>{shot.shotCode}</Text>
                            {shot.slateNumber ? (
                              <Text style={styles.slateLabel}>
                                Slate {shot.slateNumber}
                              </Text>
                            ) : null}
                          </View>
                          <View style={styles.rowCenter}>
                            <Badge
                              label={stMeta.label}
                              color={stMeta.color}
                              bgColor={stMeta.bg}
                            />
                            <Pressable
                              onPress={(e) => {
                                e.stopPropagation?.();
                                openEditShotModal(scene.id, shot);
                              }}
                              hitSlop={6}
                              style={{ padding: 3 }}
                            >
                              <Ionicons name="create-outline" size={15} color={colors.textSecondary} />
                            </Pressable>
                            <Pressable
                              onPress={(e) => {
                                e.stopPropagation?.();
                                setConfirmDelete({
                                  type: 'shot',
                                  sceneId: scene.id,
                                  shotId: shot.id,
                                  label: `${shot.shotCode} (SC ${scene.sceneNumber})`,
                                });
                              }}
                              hitSlop={6}
                              style={{ padding: 3 }}
                            >
                              <Ionicons name="trash-outline" size={15} color={colors.danger} />
                            </Pressable>
                          </View>
                        </View>

                        <Text style={styles.shotDesc} numberOfLines={2}>
                          {shot.description || 'Tap to open on-set VFX checklist'}
                        </Text>

                        {camSummary ? (
                          <Text style={styles.camSummary}>{camSummary}</Text>
                        ) : null}

                        <View style={styles.tagRow}>
                          {shot.vfxTags.slice(0, 4).map((tag) => (
                            <Badge key={tag} label={tag} />
                          ))}
                        </View>

                        <View style={styles.shotFooter}>
                          <View style={{ flex: 1 }}>
                            <ProgressBar
                              percent={st.percent}
                              color={
                                st.criticalRemaining > 0
                                  ? colors.danger
                                  : st.percent === 100
                                  ? colors.success
                                  : colors.accent
                              }
                            />
                          </View>
                          <Text style={styles.pctLabel}>{st.percent}%</Text>
                          {st.criticalRemaining > 0 && (
                            <Badge
                              label={`${st.criticalRemaining} CRIT`}
                              color={colors.danger}
                              bgColor={colors.dangerSoft}
                            />
                          )}
                        </View>
                      </Pressable>
                    );
                  })
                )}
              </View>
            );
          })}
        </ScrollView>

        <FormModal
          visible={showNewScene}
          title={editingSceneId ? 'Edit Scene' : 'Add Scene'}
          onClose={() => {
            setShowNewScene(false);
            setEditingSceneId(null);
          }}
        >
          <Text style={styles.inputLabel}>Scene Number</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. 14B"
            placeholderTextColor={colors.textMuted}
            value={scNum}
            onChangeText={setScNum}
          />
          <Text style={styles.inputLabel}>Scene Title</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Alleyway Portal Reveal"
            placeholderTextColor={colors.textMuted}
            value={scTitle}
            onChangeText={setScTitle}
          />
          <Text style={styles.inputLabel}>Location / Set</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Stage 4 / Exterior Street"
            placeholderTextColor={colors.textMuted}
            value={scLocation}
            onChangeText={setScLocation}
          />
          <Text style={styles.inputLabel}>INT / EXT</Text>
          <View style={styles.chipWrap}>
            {(['INT', 'EXT', 'INT/EXT'] as const).map((v) => (
              <Pressable
                key={v}
                onPress={() => setScIntExt(v)}
                style={[styles.choiceChip, scIntExt === v && styles.choiceChipActive]}
              >
                <Text
                  style={[
                    styles.choiceChipText,
                    scIntExt === v && styles.choiceChipTextActive,
                  ]}
                >
                  {v}
                </Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.inputLabel}>Time of Day</Text>
          <View style={styles.chipWrap}>
            {(['DAY', 'NIGHT', 'DUSK', 'DAWN'] as const).map((v) => (
              <Pressable
                key={v}
                onPress={() => setScTod(v)}
                style={[styles.choiceChip, scTod === v && styles.choiceChipActive]}
              >
                <Text
                  style={[
                    styles.choiceChipText,
                    scTod === v && styles.choiceChipTextActive,
                  ]}
                >
                  {v}
                </Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.inputLabel}>Scene Notes</Text>
          <TextInput
            style={styles.input}
            placeholder="Optional VFX / lighting / rigging notes"
            placeholderTextColor={colors.textMuted}
            value={scNotes}
            onChangeText={setScNotes}
          />

          {!editingSceneId && (
            <>
              <Pressable
                onPress={() => setAddStarterShot((v) => !v)}
                style={styles.starterToggleRow}
              >
                <Ionicons
                  name={addStarterShot ? 'checkbox' : 'square-outline'}
                  size={20}
                  color={addStarterShot ? colors.accent : colors.textMuted}
                />
                <Text style={styles.starterToggleText}>
                  Create starter shot (SH 010) with selected checks
                </Text>
              </Pressable>

              {addStarterShot && (
                <View style={styles.chipWrap}>
                  {CATEGORY_ORDER.map((cat) => {
                    const active = starterCats.includes(cat);
                    return (
                      <Pressable
                        key={cat}
                        onPress={() => toggleCat(cat, setStarterCats)}
                        style={[styles.choiceChip, active && styles.choiceChipActive]}
                      >
                        <Text
                          style={[
                            styles.choiceChipText,
                            active && styles.choiceChipTextActive,
                          ]}
                        >
                          {CATEGORY_META[cat].shortLabel}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </>
          )}

          <Pressable onPress={handleSaveScene} style={styles.submitBtn}>
            <Text style={styles.submitBtnText}>
              {editingSceneId ? 'Save Scene Changes' : 'Create Scene'}
            </Text>
          </Pressable>
        </FormModal>

        <FormModal
          visible={Boolean(shotModalSceneId)}
          title={editingShotTarget ? 'Edit VFX Shot' : 'Add VFX Shot'}
          onClose={() => {
            setShotModalSceneId(null);
            setEditingShotTarget(null);
          }}
        >
          <Text style={styles.inputLabel}>Shot Code</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. SH 040"
            placeholderTextColor={colors.textMuted}
            value={shCode}
            onChangeText={setShCode}
          />
          <Text style={styles.inputLabel}>Slate Number</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. 12A-4"
            placeholderTextColor={colors.textMuted}
            value={shSlate}
            onChangeText={setShSlate}
          />
          <Text style={styles.inputLabel}>Description</Text>
          <TextInput
            style={styles.input}
            placeholder="What is the VFX / 3DGS / post requirement?"
            placeholderTextColor={colors.textMuted}
            value={shDesc}
            onChangeText={setShDesc}
          />
          {!editingShotTarget && (
            <>
              <Text style={styles.inputLabel}>Checklist Template</Text>
              {SHOT_TEMPLATE_PRESETS.map((preset) => (
                <Pressable
                  key={preset.id}
                  onPress={() => setShTemplate(preset.id)}
                  style={[
                    styles.presetCard,
                    shTemplate === preset.id && styles.presetCardActive,
                  ]}
                >
                  <Text style={styles.presetTitle}>{preset.label}</Text>
                  <Text style={styles.presetDesc}>{preset.description}</Text>
                </Pressable>
              ))}
              <Text style={styles.inputLabel}>Include Checklist Categories</Text>
              <View style={styles.chipWrap}>
                {CATEGORY_ORDER.map((cat) => {
                  const active = shCats.includes(cat);
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => toggleCat(cat, setShCats)}
                      style={[styles.choiceChip, active && styles.choiceChipActive]}
                    >
                      <Text
                        style={[
                          styles.choiceChipText,
                          active && styles.choiceChipTextActive,
                        ]}
                      >
                        {CATEGORY_META[cat].shortLabel}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}
          <Text style={styles.inputLabel}>VFX Tags</Text>
          <View style={styles.chipWrap}>
            {VFX_TAG_OPTIONS.map((tag) => {
              const active = shTags.includes(tag);
              return (
                <Pressable
                  key={tag}
                  onPress={() => toggleTag(tag)}
                  style={[styles.choiceChip, active && styles.choiceChipActive]}
                >
                  <Text
                    style={[
                      styles.choiceChipText,
                      active && styles.choiceChipTextActive,
                    ]}
                  >
                    {tag}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable onPress={handleSaveShot} style={styles.submitBtn}>
            <Text style={styles.submitBtnText}>
              {editingShotTarget ? 'Save Shot Changes' : 'Create Shot & Open Checklist'}
            </Text>
          </Pressable>
        </FormModal>

        <FormModal
          visible={Boolean(confirmDelete)}
          title={confirmDelete?.type === 'scene' ? 'Remove Scene?' : 'Remove Shot?'}
          onClose={() => setConfirmDelete(null)}
        >
          <Text style={styles.confirmText}>
            Are you sure you want to remove{' '}
            <Text style={{ fontWeight: '800', color: colors.textPrimary }}>
              {confirmDelete?.label}
            </Text>
            ? This cannot be undone.
          </Text>
          <View style={styles.confirmRow}>
            <Pressable
              onPress={() => setConfirmDelete(null)}
              style={styles.cancelBtn}
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                if (!confirmDelete) return;
                if (confirmDelete.type === 'scene') {
                  deleteScene(currentProject.id, confirmDelete.sceneId);
                } else {
                  deleteShot(
                    currentProject.id,
                    confirmDelete.sceneId,
                    confirmDelete.shotId
                  );
                }
                setConfirmDelete(null);
              }}
              style={styles.dangerBtn}
            >
              <Text style={styles.dangerBtnText}>Remove</Text>
            </Pressable>
          </View>
        </FormModal>
      </View>
    );
  }

  // PROJECTS LIST VIEW
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.brandTitle}>VFX SLATE</Text>
          <Text style={styles.brandSub}>
            {user ? `${user.displayName} (${user.email})` : 'On-Set & Post-Production Supervision'}
          </Text>
        </View>
        <View style={styles.rowCenter}>
          <Pressable onPress={() => setShowJoinModal(true)} style={styles.addShotBtn}>
            <Ionicons name="key-outline" size={14} color={colors.accent} />
            <Text style={styles.addShotText}>Join</Text>
          </Pressable>
          <Pressable onPress={() => setShowNewProj(true)} style={styles.primarySmallBtn}>
            <Ionicons name="add" size={16} color="#0B0E14" />
            <Text style={styles.primarySmallBtnText}>Project</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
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
            <Pressable onPress={signInGoogle} style={styles.addShotBtn}>
              <Ionicons name="logo-google" size={13} color={colors.accent} />
              <Text style={styles.addShotText}>Sign in</Text>
            </Pressable>
          )}
          {projects.length === 0 && (
            <Pressable onPress={resetDemoProject}>
              <Text style={styles.linkText}>Load Demo Shoot</Text>
            </Pressable>
          )}
        </View>

        {projects.map((proj) => {
          const stats = getProjectStats(proj);
          const isCurrent = activeProject?.id === proj.id;
          const crewCount = Object.keys(proj.members || {}).length;
          return (
            <Pressable
              key={proj.id}
              onPress={() => {
                selectProject(proj.id);
                setViewingProjectId(proj.id);
              }}
              style={[styles.projectCard, isCurrent && styles.projectCardActive]}
            >
              <View style={styles.rowBetween}>
                <Text style={styles.projectTitle}>{proj.name}</Text>
                <View style={styles.rowCenter}>
                  <Pressable
                    onPress={() => setShareProject(proj)}
                    hitSlop={10}
                    style={{ padding: 4 }}
                  >
                    <Ionicons name="share-social-outline" size={17} color={colors.accent} />
                  </Pressable>
                  <Pressable
                    onPress={() => deleteProject(proj.id)}
                    hitSlop={10}
                    style={{ padding: 4 }}
                  >
                    <Ionicons name="trash-outline" size={17} color={colors.textMuted} />
                  </Pressable>
                </View>
              </View>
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
                {proj.shootDate} • {proj.scenes.length} Scenes • {stats.shotCount} Shots
              </Text>
              <Text style={styles.projectMeta}>
                VFX Sup: {proj.vfxSupervisor || '—'} • {proj.location || 'On Location'}
              </Text>
              <View style={styles.shotFooter}>
                <View style={{ flex: 1 }}>
                  <ProgressBar
                    percent={stats.percent}
                    color={stats.criticalRemaining > 0 ? colors.accent : colors.success}
                  />
                </View>
                <Text style={styles.pctLabel}>{stats.percent}%</Text>
                {stats.criticalRemaining > 0 && (
                  <Badge
                    label={`${stats.criticalRemaining} CRIT`}
                    color={colors.danger}
                    bgColor={colors.dangerSoft}
                  />
                )}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      <FormModal
        visible={showNewProj}
        title="New VFX Shoot Project"
        onClose={() => setShowNewProj(false)}
      >
        <Text style={styles.inputLabel}>Project / Unit Name</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Project HORIZON — Unit A"
          placeholderTextColor={colors.textMuted}
          value={projName}
          onChangeText={setProjName}
        />
        <Text style={styles.inputLabel}>Production Code</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. HRZ-2026"
          placeholderTextColor={colors.textMuted}
          value={projCode}
          onChangeText={setProjCode}
        />
        <Text style={styles.inputLabel}>VFX Supervisor</Text>
        <TextInput
          style={styles.input}
          placeholder="Supervisor name"
          placeholderTextColor={colors.textMuted}
          value={projSup}
          onChangeText={setProjSup}
        />
        <Text style={styles.inputLabel}>Director</Text>
        <TextInput
          style={styles.input}
          placeholder="Director name"
          placeholderTextColor={colors.textMuted}
          value={projDirector}
          onChangeText={setProjDirector}
        />
        <Text style={styles.inputLabel}>Location / Stage</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Stage 2 / Downtown"
          placeholderTextColor={colors.textMuted}
          value={projLocation}
          onChangeText={setProjLocation}
        />
        <Pressable onPress={handleCreateProject} style={styles.submitBtn}>
          <Text style={styles.submitBtnText}>Create Project</Text>
        </Pressable>
      </FormModal>

      <ShareProjectModal
        visible={Boolean(shareProject)}
        project={shareProject}
        onClose={() => setShareProject(null)}
      />
      <JoinCodeModal
        visible={showJoinModal}
        onClose={() => setShowJoinModal(false)}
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
  },
  brandTitle: {
    color: colors.accent,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  brandSub: { color: colors.textSecondary, fontSize: 12 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  backText: { color: colors.accent, fontSize: 15, fontWeight: '600' },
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
  scrollContent: { padding: spacing.lg, gap: spacing.md, paddingBottom: 40 },
  syncPillRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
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
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  heroTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: '800', flex: 1 },
  heroSub: { color: colors.textSecondary, fontSize: 13 },
  kpiRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  kpiText: { color: colors.textPrimary, fontSize: 13, fontWeight: '600' },
  critCountText: { color: colors.danger, fontSize: 13, fontWeight: '700' },
  filterBar: { gap: spacing.sm },
  searchInput: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    color: colors.textPrimary,
    fontSize: 14,
  },
  pillRow: { flexDirection: 'row' },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 8,
  },
  filterPillActive: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  filterPillText: { color: colors.textSecondary, fontSize: 11, fontWeight: '700' },
  filterPillTextActive: { color: colors.accent },
  sceneCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  sceneHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  sceneTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: '700' },
  sceneMeta: { color: colors.textSecondary, fontSize: 12 },
  sceneNotesPreview: { color: colors.accent, fontSize: 11, marginTop: 2 },
  sceneActions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  iconActionBtn: { padding: 4 },
  starterToggleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  starterToggleText: { color: colors.textPrimary, fontSize: 13, fontWeight: '600', flex: 1 },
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
  addShotBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.accentSoft,
  },
  addShotText: { color: colors.accent, fontSize: 12, fontWeight: '700' },
  emptyText: { color: colors.textMuted, fontSize: 13, fontStyle: 'italic' },
  shotCard: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  shotCardActive: { borderColor: colors.accent },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  shotCode: { color: colors.textPrimary, fontSize: 15, fontWeight: '700' },
  slateLabel: { color: colors.accent, fontSize: 12, fontWeight: '600' },
  shotDesc: { color: colors.textSecondary, fontSize: 13 },
  camSummary: { color: colors.info, fontSize: 12, fontWeight: '600' },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  shotFooter: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  pctLabel: { color: colors.textPrimary, fontSize: 12, fontWeight: '700', width: 34 },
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
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choiceChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  choiceChipActive: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  choiceChipText: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  choiceChipTextActive: { color: colors.accent },
  presetCard: {
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  presetCardActive: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  presetTitle: { color: colors.textPrimary, fontSize: 14, fontWeight: '700' },
  presetDesc: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  submitBtn: {
    backgroundColor: colors.accent,
    borderRadius: radii.md,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  submitBtnText: { color: '#0B0E14', fontSize: 15, fontWeight: '800' },
});
