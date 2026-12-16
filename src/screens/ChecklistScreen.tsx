import React, { useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useVfxStore } from '../context/VfxStoreContext';
import { VFX_LIST_PRESETS, type VfxListPresetId } from '../data/templates';
import { getListStats, getProjectStats } from '../utils/exportReport';
import { Badge } from '../components/Badge';
import { FormModal } from '../components/FormModal';
import { ItemDetailModal } from '../components/ItemDetailModal';
import { ProgressBar } from '../components/ProgressBar';
import { ShareProjectModal } from '../components/ShareProjectModal';
import { colors, radii, spacing } from '../theme/colors';
import type { VfxList } from '../types/vfx';

export const ChecklistScreen: React.FC = () => {
  const {
    projects,
    activeProject,
    cloudStatus,
    selectProject,
    addList,
    updateList,
    toggleListCollapsed,
    reorderList,
    deleteList,
    addTask,
    toggleTaskDone,
    toggleSubTaskDone,
  } = useVfxStore();

  const [filter, setFilter] = useState<'all' | 'todo' | 'done'>('all');
  const [search, setSearch] = useState('');
  const [quickInputs, setQuickInputs] = useState<Record<string, string>>({});

  // Modals
  const [showProjectPicker, setShowProjectPicker] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showListModal, setShowListModal] = useState(false);
  const [editingListId, setEditingListId] = useState<string | null>(null);
  const [listTitle, setListTitle] = useState('');
  const [listDesc, setListDesc] = useState('');
  const [listPreset, setListPreset] = useState<VfxListPresetId>('blank');

  const [detailTarget, setDetailTarget] = useState<{ listId: string; taskId: string } | null>(
    null
  );
  const [confirmDeleteList, setConfirmDeleteList] = useState<VfxList | null>(null);

  const stats = useMemo(
    () => (activeProject ? getProjectStats(activeProject) : null),
    [activeProject]
  );

  const detailTask = useMemo(() => {
    if (!activeProject || !detailTarget) return null;
    const list = activeProject.lists.find((l) => l.id === detailTarget.listId);
    return list?.items.find((t) => t.id === detailTarget.taskId) || null;
  }, [activeProject, detailTarget]);

  const handleToggleItem = (listId: string, taskId: string) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    toggleTaskDone(listId, taskId);
  };

  const handleQuickAdd = (listId: string) => {
    const val = (quickInputs[listId] || '').trim();
    if (!val) return;
    addTask(listId, { title: val });
    setQuickInputs((prev) => ({ ...prev, [listId]: '' }));
  };

  const openNewList = () => {
    setEditingListId(null);
    setListTitle('');
    setListDesc('');
    setListPreset('blank');
    setShowListModal(true);
  };

  const openEditList = (list: VfxList) => {
    setEditingListId(list.id);
    setListTitle(list.title);
    setListDesc(list.description);
    setShowListModal(true);
  };

  const handleSaveList = () => {
    if (editingListId) {
      updateList(editingListId, { title: listTitle, description: listDesc });
    } else {
      addList({ title: listTitle, description: listDesc, presetId: listPreset });
    }
    setShowListModal(false);
    setEditingListId(null);
  };

  if (!activeProject || !stats) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="checkbox-outline" size={44} color={colors.textMuted} />
        <Text style={styles.emptyTitle}>No Project Selected</Text>
        <Text style={styles.emptySub}>
          Go to Projects to create a new VFX checklist or join with a Share Code.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Pressable onPress={() => setShowProjectPicker(true)} style={styles.projectBtn}>
          <View style={styles.rowCenter}>
            <Text style={styles.projectTitle} numberOfLines={1}>
              {activeProject.name}
            </Text>
            <Ionicons name="chevron-down" size={16} color={colors.accent} />
          </View>
          <View style={styles.rowCenter}>
            <View
              style={[
                styles.liveDot,
                {
                  backgroundColor:
                    cloudStatus.mode === 'live' ? colors.success : colors.textMuted,
                },
              ]}
            />
            <Text style={styles.liveText}>
              {cloudStatus.mode === 'live' ? 'LIVE SYNC' : 'OFFLINE'}
              {activeProject.shareCode ? ` • ${activeProject.shareCode}` : ''}
            </Text>
          </View>
        </Pressable>

        <View style={styles.rowCenter}>
          <Pressable onPress={() => setShowShare(true)} style={styles.iconPillBtn}>
            <Ionicons name="share-social-outline" size={16} color={colors.accent} />
          </Pressable>
          <Pressable onPress={openNewList} style={styles.addListBtn}>
            <Ionicons name="add" size={16} color="#0B0E14" />
            <Text style={styles.addListBtnText}>List</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Progress & Filter Card */}
        <View style={styles.summaryCard}>
          <View style={styles.rowBetween}>
            <Text style={styles.summaryTitle}>
              {stats.doneItems} / {stats.totalItems} Done ({stats.percent}%)
            </Text>
            <Text style={styles.summarySub}>{stats.listCount} Lists</Text>
          </View>
          <ProgressBar
            percent={stats.percent}
            color={stats.percent === 100 ? colors.success : colors.accent}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search items, descriptions, or comments..."
            placeholderTextColor={colors.textMuted}
            value={search}
            onChangeText={setSearch}
          />
          <View style={styles.filterRow}>
            {(['all', 'todo', 'done'] as const).map((f) => (
              <Pressable
                key={f}
                onPress={() => setFilter(f)}
                style={[styles.filterChip, filter === f && styles.filterChipActive]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    filter === f && styles.filterChipTextActive,
                  ]}
                >
                  {f === 'all' ? 'All' : f === 'todo' ? 'To Do' : 'Done'}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Lists */}
        {activeProject.lists.length === 0 ? (
          <View style={styles.emptyListBox}>
            <Text style={styles.emptySub}>
              No lists yet. Tap "+ List" to create your first VFX checklist!
            </Text>
          </View>
        ) : (
          activeProject.lists.map((list) => {
            const lStats = getListStats(list);
            const q = search.trim().toLowerCase();
            const visibleItems = list.items.filter((item) => {
              if (filter === 'todo' && item.done) return false;
              if (filter === 'done' && !item.done) return false;
              if (!q) return true;
              return (
                item.title.toLowerCase().includes(q) ||
                item.description.toLowerCase().includes(q) ||
                item.comments.some((c) => c.text.toLowerCase().includes(q)) ||
                item.children.some((s) => s.title.toLowerCase().includes(q))
              );
            });

            return (
              <View key={list.id} style={styles.listCard}>
                {/* List Header */}
                <View style={styles.listHeader}>
                  <Pressable
                    onPress={() => toggleListCollapsed(list.id)}
                    style={[styles.rowCenter, { flex: 1 }]}
                  >
                    <Ionicons
                      name={list.collapsed ? 'chevron-forward' : 'chevron-down'}
                      size={18}
                      color={colors.accent}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.listTitle}>{list.title}</Text>
                      {list.description ? (
                        <Text style={styles.listDesc} numberOfLines={2}>
                          {list.description}
                        </Text>
                      ) : null}
                    </View>
                  </Pressable>

                  <View style={styles.listControls}>
                    <Badge
                      label={`${lStats.done}/${lStats.total}`}
                      color={lStats.percent === 100 ? colors.success : colors.accent}
                      bgColor={
                        lStats.percent === 100 ? colors.successSoft : colors.accentSoft
                      }
                    />
                    <Pressable onPress={() => reorderList(list.id, 'up')} hitSlop={6}>
                      <Ionicons name="chevron-up" size={16} color={colors.textSecondary} />
                    </Pressable>
                    <Pressable onPress={() => reorderList(list.id, 'down')} hitSlop={6}>
                      <Ionicons name="chevron-down" size={16} color={colors.textSecondary} />
                    </Pressable>
                    <Pressable onPress={() => openEditList(list)} hitSlop={6}>
                      <Ionicons name="create-outline" size={16} color={colors.textSecondary} />
                    </Pressable>
                    <Pressable onPress={() => setConfirmDeleteList(list)} hitSlop={6}>
                      <Ionicons name="trash-outline" size={16} color={colors.danger} />
                    </Pressable>
                  </View>
                </View>

                {/* List Items */}
                {!list.collapsed && (
                  <>
                    {visibleItems.length === 0 ? (
                      <Text style={styles.emptyItemsText}>
                        {list.items.length === 0
                          ? 'Empty list — add your first item below.'
                          : 'No matching items.'}
                      </Text>
                    ) : (
                      visibleItems.map((item) => {
                        const subDone = item.children.filter((c) => c.done).length;
                        return (
                          <View key={item.id} style={styles.itemBlock}>
                            <View style={styles.itemRow}>
                              <Pressable
                                onPress={() => handleToggleItem(list.id, item.id)}
                                style={[
                                  styles.checkbox,
                                  item.done && styles.checkboxChecked,
                                ]}
                                hitSlop={6}
                              >
                                {item.done && (
                                  <Ionicons name="checkmark" size={17} color="#0B0E14" />
                                )}
                              </Pressable>

                              <Pressable
                                onPress={() =>
                                  setDetailTarget({ listId: list.id, taskId: item.id })
                                }
                                style={{ flex: 1 }}
                              >
                                <Text
                                  style={[
                                    styles.itemTitle,
                                    item.done && styles.itemTitleDone,
                                  ]}
                                >
                                  {item.title}
                                </Text>
                                {item.description ? (
                                  <Text style={styles.itemDesc} numberOfLines={2}>
                                    {item.description}
                                  </Text>
                                ) : null}

                                <View style={styles.metaRow}>
                                  {item.important && (
                                    <Badge
                                      label="IMPORTANT"
                                      color={colors.danger}
                                      bgColor={colors.dangerSoft}
                                    />
                                  )}
                                  {item.done && item.checkedBy && (
                                    <Text style={styles.checkedBy}>✓ {item.checkedBy}</Text>
                                  )}
                                  {item.children.length > 0 && (
                                    <Text style={styles.metaChip}>
                                      ☑ {subDone}/{item.children.length}
                                    </Text>
                                  )}
                                  {item.comments.length > 0 && (
                                    <Text style={styles.metaChip}>
                                      💬 {item.comments.length}
                                    </Text>
                                  )}
                                </View>
                              </Pressable>

                              <Pressable
                                onPress={() =>
                                  setDetailTarget({ listId: list.id, taskId: item.id })
                                }
                                hitSlop={8}
                                style={{ padding: 4 }}
                              >
                                <Ionicons
                                  name="chatbubble-ellipses-outline"
                                  size={17}
                                  color={
                                    item.comments.length > 0
                                      ? colors.accent
                                      : colors.textMuted
                                  }
                                />
                              </Pressable>
                            </View>

                            {/* Nested Children Preview */}
                            {item.children.length > 0 && (
                              <View style={styles.childrenWrap}>
                                {item.children.map((sub) => (
                                  <Pressable
                                    key={sub.id}
                                    onPress={() =>
                                      toggleSubTaskDone(list.id, item.id, sub.id)
                                    }
                                    style={styles.childRow}
                                  >
                                    <Ionicons
                                      name={sub.done ? 'checkbox' : 'square-outline'}
                                      size={16}
                                      color={sub.done ? colors.success : colors.textMuted}
                                    />
                                    <Text
                                      style={[
                                        styles.childText,
                                        sub.done && styles.childTextDone,
                                      ]}
                                    >
                                      {sub.title}
                                    </Text>
                                  </Pressable>
                                ))}
                              </View>
                            )}
                          </View>
                        );
                      })
                    )}

                    {/* Quick Add Child Item */}
                    <View style={styles.quickAddRow}>
                      <TextInput
                        style={styles.quickAddInput}
                        placeholder={`Add item to "${list.title}"...`}
                        placeholderTextColor={colors.textMuted}
                        value={quickInputs[list.id] || ''}
                        onChangeText={(txt) =>
                          setQuickInputs((prev) => ({ ...prev, [list.id]: txt }))
                        }
                        onSubmitEditing={() => handleQuickAdd(list.id)}
                      />
                      <Pressable
                        onPress={() => handleQuickAdd(list.id)}
                        style={styles.quickAddBtn}
                      >
                        <Ionicons name="add" size={20} color="#0B0E14" />
                      </Pressable>
                    </View>
                  </>
                )}
              </View>
            );
          })
        )}

        <Pressable onPress={openNewList} style={styles.bottomNewListBtn}>
          <Ionicons name="add-circle-outline" size={18} color={colors.accent} />
          <Text style={styles.bottomNewListText}>Add New Checklist</Text>
        </Pressable>
      </ScrollView>

      {/* Switch Project Modal */}
      <FormModal
        visible={showProjectPicker}
        title="Switch Project"
        onClose={() => setShowProjectPicker(false)}
      >
        {projects.map((p) => {
          const ps = getProjectStats(p);
          const selected = p.id === activeProject.id;
          return (
            <Pressable
              key={p.id}
              onPress={() => {
                selectProject(p.id);
                setShowProjectPicker(false);
              }}
              style={[styles.pickerRow, selected && styles.pickerRowActive]}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.pickerTitle}>{p.name}</Text>
                <Text style={styles.pickerSub}>
                  {ps.listCount} lists • {ps.doneItems}/{ps.totalItems} done ({ps.percent}%)
                </Text>
              </View>
              {selected && <Ionicons name="checkmark-circle" size={20} color={colors.accent} />}
            </Pressable>
          );
        })}
      </FormModal>

      {/* Add / Edit List Modal */}
      <FormModal
        visible={showListModal}
        title={editingListId ? 'Edit List' : 'New VFX List'}
        onClose={() => setShowListModal(false)}
      >
        <Text style={styles.inputLabel}>List Title</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Hero Car Look-Dev, HDRI, 3DGS..."
          placeholderTextColor={colors.textMuted}
          value={listTitle}
          onChangeText={setListTitle}
        />
        <Text style={styles.inputLabel}>Description (Optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="What is this list for?"
          placeholderTextColor={colors.textMuted}
          value={listDesc}
          onChangeText={setListDesc}
        />

        {!editingListId && (
          <>
            <Text style={styles.inputLabel}>Start From</Text>
            {VFX_LIST_PRESETS.map((preset) => (
              <Pressable
                key={preset.id}
                onPress={() => setListPreset(preset.id)}
                style={[
                  styles.presetCard,
                  listPreset === preset.id && styles.presetCardActive,
                ]}
              >
                <Text style={styles.presetTitle}>{preset.label}</Text>
                <Text style={styles.presetDesc}>{preset.description}</Text>
              </Pressable>
            ))}
          </>
        )}

        <Pressable onPress={handleSaveList} style={styles.submitBtn}>
          <Text style={styles.submitBtnText}>
            {editingListId ? 'Save List' : 'Create List'}
          </Text>
        </Pressable>
      </FormModal>

      {/* Delete List Confirmation */}
      <FormModal
        visible={Boolean(confirmDeleteList)}
        title="Delete List?"
        onClose={() => setConfirmDeleteList(null)}
      >
        <Text style={styles.confirmText}>
          Delete{' '}
          <Text style={{ fontWeight: '800', color: colors.textPrimary }}>
            {confirmDeleteList?.title}
          </Text>{' '}
          and all its items?
        </Text>
        <View style={styles.confirmRow}>
          <Pressable onPress={() => setConfirmDeleteList(null)} style={styles.cancelBtn}>
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              if (confirmDeleteList) deleteList(confirmDeleteList.id);
              setConfirmDeleteList(null);
            }}
            style={styles.dangerBtn}
          >
            <Text style={styles.dangerBtnText}>Delete</Text>
          </Pressable>
        </View>
      </FormModal>

      <ItemDetailModal
        visible={Boolean(detailTarget && detailTask)}
        listId={detailTarget?.listId ?? null}
        task={detailTask}
        onClose={() => setDetailTarget(null)}
      />

      <ShareProjectModal
        visible={showShare}
        project={activeProject}
        onClose={() => setShowShare(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  emptyContainer: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
    gap: spacing.md,
  },
  emptyTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: '700' },
  emptySub: { color: colors.textSecondary, fontSize: 13, textAlign: 'center' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing.sm,
  },
  projectBtn: { flex: 1 },
  projectTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: '800', maxWidth: '88%' },
  liveDot: { width: 7, height: 7, borderRadius: 999 },
  liveText: { color: colors.textSecondary, fontSize: 11, fontWeight: '600' },
  iconPillBtn: {
    padding: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.accentSoft,
  },
  addListBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.accent,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
  },
  addListBtnText: { color: '#0B0E14', fontSize: 13, fontWeight: '800' },
  scrollContent: { padding: spacing.lg, gap: spacing.md, paddingBottom: 40 },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  summaryTitle: { color: colors.textPrimary, fontSize: 14, fontWeight: '700' },
  summarySub: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  searchInput: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    color: colors.textPrimary,
    fontSize: 13,
  },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  filterChipText: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  filterChipTextActive: { color: colors.accent, fontWeight: '700' },
  emptyListBox: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  listCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  listTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: '800' },
  listDesc: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  listControls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  emptyItemsText: { color: colors.textMuted, fontSize: 12, fontStyle: 'italic', paddingVertical: 4 },
  itemBlock: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border + '66',
    paddingVertical: 8,
    gap: 6,
  },
  itemRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxChecked: { backgroundColor: colors.success, borderColor: colors.success },
  itemTitle: { color: colors.textPrimary, fontSize: 14, fontWeight: '700' },
  itemTitleDone: { textDecorationLine: 'line-through', color: colors.textSecondary },
  itemDesc: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 4 },
  checkedBy: { color: colors.success, fontSize: 11, fontWeight: '600' },
  metaChip: { color: colors.info, fontSize: 11, fontWeight: '600' },
  childrenWrap: { paddingLeft: 36, gap: 5 },
  childRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  childText: { color: colors.textSecondary, fontSize: 13 },
  childTextDone: { textDecorationLine: 'line-through', color: colors.textMuted },
  quickAddRow: { flexDirection: 'row', gap: 8, marginTop: 4, alignItems: 'center' },
  quickAddInput: {
    flex: 1,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    color: colors.textPrimary,
    fontSize: 13,
  },
  quickAddBtn: {
    backgroundColor: colors.accent,
    width: 38,
    height: 38,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomNewListBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  bottomNewListText: { color: colors.accent, fontSize: 14, fontWeight: '700' },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pickerRowActive: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  pickerTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: '700' },
  pickerSub: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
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
    marginTop: 4,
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
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
