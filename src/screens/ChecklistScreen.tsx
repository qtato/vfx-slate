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
import { useTheme } from '../theme/ThemeContext';
import { webData } from '../theme/webProps';
import { useDesktopColumns, useIsDesktop } from '../hooks/useIsDesktop';
import {
  VFX_LIST_PRESETS,
  collectActiveWork,
  formatWorkersLabel,
  hasWorkingInSubTree,
  type VfxListPresetId,
} from '../data/templates';
import { getListStats, getProjectStats } from '../utils/exportReport';
import { Badge } from '../components/Badge';
import { FormModal } from '../components/FormModal';
import { ItemDetailModal } from '../components/ItemDetailModal';
import { ProgressBar } from '../components/ProgressBar';
import { ShareProjectModal } from '../components/ShareProjectModal';
import { ThemePickerModal } from '../components/ThemePickerModal';
import { radii, spacing } from '../theme/colors';
import type { ListMode, SubTask, VfxList } from '../types/vfx';

const NATIVE_TOP_PAD = 12;

const LIST_MODE_OPTIONS: Array<{
  id: ListMode;
  label: string;
  desc: string;
  icon: string;
}> = [
  {
    id: 'checklist',
    label: 'Checklist',
    desc: 'Track items done / not done',
    icon: 'checkbox-outline',
  },
  {
    id: 'single_choice',
    label: 'Pick One',
    desc: 'Choose 1 winning option',
    icon: 'radio-button-on-outline',
  },
  {
    id: 'multi_choice',
    label: 'Pick Multiple',
    desc: 'Choose 1 or more options',
    icon: 'checkmark-done-circle-outline',
  },
  {
    id: 'outline',
    label: 'Nested List',
    desc: 'Collapsible items & sub-items',
    icon: 'git-branch-outline',
  },
];

export const ChecklistScreen: React.FC = () => {
  const { theme } = useTheme();
  const isDesktop = useIsDesktop();
  const cols = useDesktopColumns();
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
    toggleWorkingOnTask,
    toggleWorkingOnSubTask,
    addNestedSubTask,
    toggleTaskCollapsed,
    toggleSubTaskCollapsed,
    deleteSubTask,
    updateSubTask,
    currentWorkerId,
  } = useVfxStore();

  const [filter, setFilter] = useState<'all' | 'todo' | 'working' | 'done' | 'crew'>('all');
  const [search, setSearch] = useState('');
  const [quickInputs, setQuickInputs] = useState<Record<string, string>>({});
  const [nestedAddTarget, setNestedAddTarget] = useState<{
    listId: string;
    taskId: string;
    parentSubId: string | null;
  } | null>(null);
  const [nestedInputText, setNestedInputText] = useState('');

  // Modals
  const [showProjectPicker, setShowProjectPicker] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [showListModal, setShowListModal] = useState(false);
  const [editingListId, setEditingListId] = useState<string | null>(null);
  const [listTitle, setListTitle] = useState('');
  const [listDesc, setListDesc] = useState('');
  const [listMode, setListMode] = useState<ListMode>('checklist');
  const [listPreset, setListPreset] = useState<VfxListPresetId>('blank');

  const [menuList, setMenuList] = useState<VfxList | null>(null);
  const [detailTarget, setDetailTarget] = useState<{ listId: string; taskId: string } | null>(
    null
  );
  const [editingSubTarget, setEditingSubTarget] = useState<{
    listId: string;
    taskId: string;
    subId: string;
  } | null>(null);
  const [subTitleDraft, setSubTitleDraft] = useState('');
  const [subDescDraft, setSubDescDraft] = useState('');
  const [confirmDeleteList, setConfirmDeleteList] = useState<VfxList | null>(null);

  const stats = useMemo(
    () => (activeProject ? getProjectStats(activeProject) : null),
    [activeProject]
  );

  const totalActiveWorkCount = useMemo(
    () =>
      activeProject
        ? collectActiveWork(activeProject, currentWorkerId).entries.length
        : 0,
    [activeProject, currentWorkerId]
  );

  const activeWork = useMemo(
    () =>
      activeProject
        ? collectActiveWork(activeProject, currentWorkerId, search)
        : { entries: [], byPerson: [] },
    [activeProject, currentWorkerId, search]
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

  const handleAddNested = () => {
    if (!nestedAddTarget || !nestedInputText.trim()) return;
    addNestedSubTask(
      nestedAddTarget.listId,
      nestedAddTarget.taskId,
      nestedAddTarget.parentSubId,
      nestedInputText
    );
    setNestedInputText('');
    setNestedAddTarget(null);
  };

  const renderOutlineChildren = (
    listId: string,
    taskId: string,
    nodes: SubTask[],
    depth: number
  ): React.ReactNode => {
    return nodes.map((sub) => {
      const hasKids = (sub.children?.length || 0) > 0;
      const subWorkers = sub.workingBy || [];
      const iAmWorkingSub = subWorkers.some((w) => w.uid === currentWorkerId);
      const isAddingHere =
        nestedAddTarget?.listId === listId &&
        nestedAddTarget?.taskId === taskId &&
        nestedAddTarget?.parentSubId === sub.id;

      return (
        <View
          key={sub.id}
          style={[
            styles.outlineNodeWrap,
            {
              marginLeft: Math.min(depth, 5) * 14,
              borderLeftColor: theme.border,
            },
          ]}
        >
          <View style={styles.outlineNodeRow}>
            <Pressable
              onPress={() =>
                hasKids ? toggleSubTaskCollapsed(listId, taskId, sub.id) : undefined
              }
              hitSlop={6}
              style={styles.outlineChevron}
            >
              {hasKids ? (
                <Ionicons
                  name={sub.collapsed ? 'chevron-forward' : 'chevron-down'}
                  size={15}
                  color={theme.accent}
                />
              ) : (
                <Text style={[styles.bulletDot, { color: theme.accent }]}>•</Text>
              )}
            </Pressable>

            <View style={{ flex: 1 }}>
              <Text style={[styles.outlineNodeText, { color: theme.textPrimary }]}>
                {sub.title}
              </Text>
              {Boolean(sub.description?.trim()) && (
                <Text
                  style={{ color: theme.textMuted, fontSize: 11, marginTop: 1 }}
                  numberOfLines={2}
                >
                  {sub.description}
                </Text>
              )}
            </View>

            {subWorkers.length > 0 && (
              <Badge
                label={`● ${formatWorkersLabel(subWorkers, currentWorkerId)}`}
                color={theme.info}
                bgColor={theme.infoSoft}
              />
            )}

            <Pressable
              onPress={() => {
                setEditingSubTarget({ listId, taskId, subId: sub.id });
                setSubTitleDraft(sub.title);
                setSubDescDraft(sub.description || '');
              }}
              hitSlop={6}
              style={{ padding: 3 }}
            >
              <Ionicons name="create-outline" size={15} color={theme.textMuted} />
            </Pressable>
            <Pressable
              onPress={() => {
                setNestedAddTarget({ listId, taskId, parentSubId: sub.id });
                setNestedInputText('');
              }}
              hitSlop={6}
              style={{ padding: 3 }}
            >
              <Ionicons name="add-circle-outline" size={16} color={theme.accent} />
            </Pressable>
            <Pressable
              onPress={() => toggleWorkingOnSubTask(listId, taskId, sub.id)}
              hitSlop={6}
              style={{ padding: 3 }}
            >
              <Ionicons
                name={iAmWorkingSub ? 'hand-left' : 'hand-left-outline'}
                size={14}
                color={iAmWorkingSub ? theme.info : theme.textMuted}
              />
            </Pressable>
            <Pressable
              onPress={() => deleteSubTask(listId, taskId, sub.id)}
              hitSlop={6}
              style={{ padding: 3 }}
            >
              <Ionicons name="close" size={15} color={theme.textMuted} />
            </Pressable>
          </View>

          {isAddingHere && (
            <View style={styles.nestedInputRow}>
              <TextInput
                {...webData({ role: 'input' })}
                style={[
                  styles.nestedInput,
                  {
                    backgroundColor: theme.surfaceElevated,
                    borderColor: theme.accent,
                    borderRadius: theme.inputRadius,
                    color: theme.textPrimary,
                  },
                ]}
                placeholder={`Add sub-item under "${sub.title}"...`}
                placeholderTextColor={theme.textMuted}
                value={nestedInputText}
                onChangeText={setNestedInputText}
                onSubmitEditing={handleAddNested}
                autoFocus
              />
              <Pressable
                onPress={handleAddNested}
                style={[
                  styles.nestedAddBtn,
                  { backgroundColor: theme.accent, borderRadius: theme.buttonRadius },
                ]}
              >
                <Ionicons name="add" size={18} color={theme.accentText} />
              </Pressable>
              <Pressable
                onPress={() => setNestedAddTarget(null)}
                hitSlop={6}
                style={{ padding: 4 }}
              >
                <Ionicons name="close" size={18} color={theme.textMuted} />
              </Pressable>
            </View>
          )}

          {hasKids &&
            !sub.collapsed &&
            renderOutlineChildren(listId, taskId, sub.children!, depth + 1)}
        </View>
      );
    });
  };

  const openNewList = () => {
    setEditingListId(null);
    setListTitle('');
    setListDesc('');
    setListMode('checklist');
    setListPreset('blank');
    setShowListModal(true);
  };

  const openEditList = (list: VfxList) => {
    setEditingListId(list.id);
    setListTitle(list.title);
    setListDesc(list.description);
    setListMode(list.mode || 'checklist');
    setShowListModal(true);
  };

  const handleSaveList = () => {
    if (editingListId) {
      updateList(editingListId, {
        title: listTitle,
        description: listDesc,
        mode: listMode,
      });
    } else {
      addList({
        title: listTitle,
        description: listDesc,
        mode: listMode,
        presetId: listMode === 'checklist' ? listPreset : 'blank',
      });
    }
    setShowListModal(false);
    setEditingListId(null);
  };

  const containerBg =
    Platform.OS === 'web' && theme.vibe === 'modern' ? 'transparent' : theme.bg;

  if (!activeProject || !stats) {
    return (
      <View style={[styles.emptyContainer, { backgroundColor: containerBg }]}>
        <Ionicons name="checkbox-outline" size={44} color={theme.textMuted} />
        <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
          No Project Selected
        </Text>
        <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
          Go to Projects to create a new VFX checklist or join with a Share Code.
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: containerBg }]}>
      {/* Top Bar with Dynamic Island Safe-Area */}
      <View
        {...webData({ safe: 'top', role: 'header' })}
        style={[
          styles.topBar,
          {
            backgroundColor: theme.headerBg,
            borderBottomColor: theme.border,
            paddingTop: NATIVE_TOP_PAD,
          },
        ]}
      >
        <Pressable onPress={() => setShowProjectPicker(true)} style={styles.projectBtn}>
          <View style={styles.rowCenter}>
            <Text
              style={[styles.projectTitle, { color: theme.headerText }]}
              numberOfLines={1}
            >
              {activeProject.name}
            </Text>
            <Ionicons name="chevron-down" size={16} color={theme.headerText} />
          </View>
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
            <Text style={[styles.liveText, { color: theme.headerSubText }]}>
              {cloudStatus.mode === 'live' ? 'LIVE SYNC' : 'OFFLINE'}
              {activeProject.shareCode ? ` • ${activeProject.shareCode}` : ''}
            </Text>
          </View>
        </Pressable>

        <View style={styles.rowCenter}>
          <Pressable
            {...webData({ role: 'button' })}
            onPress={() => setShowThemePicker(true)}
            style={[styles.iconPillBtn, { backgroundColor: theme.surfaceElevated }]}
          >
            <Ionicons name="color-palette-outline" size={17} color={theme.accent} />
          </Pressable>
          <Pressable
            {...webData({ role: 'button' })}
            onPress={() => setShowShare(true)}
            style={[styles.iconPillBtn, { backgroundColor: theme.surfaceElevated }]}
          >
            <Ionicons name="share-social-outline" size={17} color={theme.accent} />
          </Pressable>
          <Pressable
            {...webData({ role: 'button' })}
            onPress={openNewList}
            style={[
              styles.addListBtn,
              { backgroundColor: theme.accent, borderRadius: theme.buttonRadius },
            ]}
          >
            <Ionicons name="add" size={16} color={theme.accentText} />
            <Text style={[styles.addListBtnText, { color: theme.accentText }]}>List</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isDesktop && styles.scrollContentDesktop,
        ]}
      >
        {/* Progress & Filter Card */}
        <View
          {...webData({ role: 'card' })}
          style={[
            styles.summaryCard,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              borderRadius: theme.cardRadius,
            },
            isDesktop && styles.summaryCardDesktop,
          ]}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.summaryTitle, { color: theme.textPrimary }]}>
              {stats.doneItems} / {stats.totalItems} Done ({stats.percent}%)
            </Text>
            <Text style={[styles.summarySub, { color: theme.textSecondary }]}>
              {stats.listCount} Lists
            </Text>
          </View>
          <ProgressBar
            percent={stats.percent}
            color={stats.percent === 100 ? theme.success : theme.accent}
          />
          <TextInput
            {...webData({ role: 'input' })}
            style={[
              styles.searchInput,
              {
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.border,
                borderRadius: theme.inputRadius,
                color: theme.textPrimary,
              },
            ]}
            placeholder="Search items, options, or comments..."
            placeholderTextColor={theme.textMuted}
            value={search}
            onChangeText={setSearch}
          />
          <View style={styles.filterRow}>
            {(['all', 'todo', 'working', 'done', 'crew'] as const).map((f) => {
              const active = filter === f;
              return (
                <Pressable
                  key={f}
                  onPress={() => setFilter(f)}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active ? theme.accentSoft : theme.surfaceElevated,
                      borderColor: active ? theme.accent : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      { color: active ? theme.accent : theme.textSecondary },
                    ]}
                  >
                    {f === 'all'
                      ? 'All'
                      : f === 'todo'
                      ? 'To Do'
                      : f === 'working'
                      ? 'Working'
                      : f === 'done'
                      ? 'Done'
                      : totalActiveWorkCount > 0
                      ? `By Person (${totalActiveWorkCount})`
                      : 'By Person'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Lists or By-Person Active Work */}
        {filter === 'crew' ? (
          activeWork.byPerson.length === 0 ? (
            <View
              style={[
                styles.emptyListBox,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  borderRadius: theme.cardRadius,
                  alignItems: 'center',
                  gap: 8,
                },
              ]}
            >
              <Ionicons name="hand-left-outline" size={28} color={theme.textMuted} />
              <Text style={[styles.emptyTitle, { color: theme.textPrimary, fontSize: 15 }]}>
                {search.trim()
                  ? 'No active work matches your search'
                  : 'Nobody is working on anything yet'}
              </Text>
              <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
                Tap the hand icon on any item or sub-item to mark that you're working on it.
              </Text>
            </View>
          ) : (
            <View style={{ gap: spacing.md }}>
              <Text style={{ color: theme.textSecondary, fontSize: 12, fontWeight: '600' }}>
                {`${activeWork.byPerson.length} ${
                  activeWork.byPerson.length === 1 ? 'person' : 'people'
                } working on ${activeWork.entries.length} ${
                  activeWork.entries.length === 1 ? 'item' : 'items'
                }`}
              </Text>
              <View style={isDesktop ? styles.desktopGrid : styles.mobileStack}>
                {activeWork.byPerson.map((group) => {
                  const initials = group.name
                    .split(/\s+/)
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((p) => p[0]?.toUpperCase() || '')
                    .join('') || '?';

                  return (
                    <View
                      key={group.uid}
                      {...webData({ role: 'card' })}
                      style={[
                        styles.listCard,
                        {
                          backgroundColor: theme.surface,
                          borderColor: group.isMe ? theme.info : theme.border,
                          borderRadius: theme.cardRadius,
                        },
                        isDesktop && {
                          width: cols === 3 ? '32%' : '48.8%',
                          minWidth: 320,
                          flexGrow: 1,
                        },
                      ]}
                    >
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 10,
                          marginBottom: 4,
                        }}
                      >
                        <View
                          style={{
                            width: 30,
                            height: 30,
                            borderRadius: 15,
                            backgroundColor: group.isMe ? theme.infoSoft : theme.accentSoft,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Text
                            style={{
                              color: group.isMe ? theme.info : theme.accent,
                              fontWeight: '800',
                              fontSize: 12,
                            }}
                          >
                            {initials}
                          </Text>
                        </View>
                        <Text
                          style={{
                            flex: 1,
                            color: theme.textPrimary,
                            fontWeight: '800',
                            fontSize: 15,
                          }}
                          numberOfLines={1}
                        >
                          {group.name}
                          {group.isMe ? ' (You)' : ''}
                        </Text>
                        <Badge
                          label={`${group.entries.length} active`}
                          color={theme.info}
                          bgColor={theme.infoSoft}
                        />
                      </View>

                      {group.entries.map((entry) => {
                        const iAmWorking = entry.workers.some(
                          (w) => w.uid === currentWorkerId
                        );
                        const others = entry.workers.filter((w) => w.uid !== group.uid);

                        return (
                          <View
                            key={entry.key}
                            style={{
                              borderTopWidth: 1,
                              borderTopColor: theme.border,
                              paddingVertical: 10,
                              flexDirection: 'row',
                              alignItems: 'center',
                              gap: 10,
                            }}
                          >
                            {!entry.isOutline ? (
                              <Pressable
                                onPress={() =>
                                  entry.subId
                                    ? toggleSubTaskDone(
                                        entry.listId,
                                        entry.taskId,
                                        entry.subId
                                      )
                                    : toggleTaskDone(entry.listId, entry.taskId)
                                }
                                hitSlop={6}
                              >
                                <Ionicons
                                  name="square-outline"
                                  size={20}
                                  color={theme.textMuted}
                                />
                              </Pressable>
                            ) : (
                              <Text
                                style={{
                                  color: theme.accent,
                                  fontSize: 16,
                                  fontWeight: '900',
                                  width: 20,
                                  textAlign: 'center',
                                }}
                              >
                                •
                              </Text>
                            )}

                            <Pressable
                              style={{ flex: 1 }}
                              onPress={() =>
                                setDetailTarget({
                                  listId: entry.listId,
                                  taskId: entry.taskId,
                                })
                              }
                            >
                              <Text
                                style={{
                                  color: theme.textPrimary,
                                  fontWeight: '700',
                                  fontSize: 14,
                                }}
                              >
                                {entry.title}
                              </Text>
                              <Text
                                style={{
                                  color: theme.textMuted,
                                  fontSize: 11,
                                  marginTop: 2,
                                }}
                                numberOfLines={2}
                              >
                                {entry.parentPath
                                  ? `${entry.listTitle} › ${entry.parentPath}`
                                  : entry.listTitle}
                              </Text>
                              {others.length > 0 && (
                                <View style={{ marginTop: 4, alignSelf: 'flex-start' }}>
                                  <Badge
                                    label={`with ${others
                                      .map((o) => (o.uid === currentWorkerId ? 'You' : o.name))
                                      .join(', ')}`}
                                    color={theme.info}
                                    bgColor={theme.infoSoft}
                                  />
                                </View>
                              )}
                            </Pressable>

                            <Pressable
                              onPress={() =>
                                entry.subId
                                  ? toggleWorkingOnSubTask(
                                      entry.listId,
                                      entry.taskId,
                                      entry.subId
                                    )
                                  : toggleWorkingOnTask(entry.listId, entry.taskId)
                              }
                              hitSlop={6}
                              style={{ padding: 4 }}
                            >
                              <Ionicons
                                name={iAmWorking ? 'hand-left' : 'hand-left-outline'}
                                size={16}
                                color={iAmWorking ? theme.info : theme.textMuted}
                              />
                            </Pressable>
                          </View>
                        );
                      })}
                    </View>
                  );
                })}
              </View>
            </View>
          )
        ) : activeProject.lists.length === 0 ? (
          <View
            style={[
              styles.emptyListBox,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                borderRadius: theme.cardRadius,
              },
            ]}
          >
            <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
              No lists yet. Tap "+ List" to create a Checklist or Choice list!
            </Text>
          </View>
        ) : (
          <View style={isDesktop ? styles.desktopGrid : styles.mobileStack}>
            {activeProject.lists.map((list) => {
            const lStats = getListStats(list);
            const mode = lStats.mode;
            const isOutline = mode === 'outline';
            const isChoice = mode === 'single_choice' || mode === 'multi_choice';
            const q = search.trim().toLowerCase();
            const visibleItems = list.items.filter((item) => {
              if (!isOutline) {
                if (filter === 'todo' && item.done) return false;
                if (filter === 'done' && !item.done) return false;
              } else if (filter === 'done') {
                return false;
              }
              if (filter === 'working') {
                const itemWorking =
                  (isOutline || !item.done) && (item.workingBy?.length || 0) > 0;
                const subWorking = hasWorkingInSubTree(item.children, isOutline);
                if (!itemWorking && !subWorking) return false;
              }
              if (!q) return true;
              return (
                item.title.toLowerCase().includes(q) ||
                item.description.toLowerCase().includes(q) ||
                item.comments.some((c) => c.text.toLowerCase().includes(q)) ||
                item.children.some((s) => s.title.toLowerCase().includes(q))
              );
            });

            if (filter === 'working' && visibleItems.length === 0) {
              return null;
            }

            return (
              <View
                key={list.id}
                {...webData({ role: 'card' })}
                style={[
                  styles.listCard,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    borderRadius: theme.cardRadius,
                  },
                  isDesktop && {
                    width: cols === 3 ? '32%' : '48.8%',
                    minWidth: 320,
                    flexGrow: 1,
                  },
                ]}
              >
                {/* Clean Uncluttered List Header */}
                <View style={[styles.listHeader, { borderBottomColor: theme.border }]}>
                  <Pressable
                    onPress={() => toggleListCollapsed(list.id)}
                    style={[styles.rowCenter, { flex: 1 }]}
                  >
                    <Ionicons
                      name={list.collapsed ? 'chevron-forward' : 'chevron-down'}
                      size={18}
                      color={theme.accent}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.listTitle, { color: theme.textPrimary }]}>
                        {list.title}
                      </Text>
                      {list.description ? (
                        <Text
                          style={[styles.listDesc, { color: theme.textSecondary }]}
                          numberOfLines={2}
                        >
                          {list.description}
                        </Text>
                      ) : null}
                    </View>
                  </Pressable>

                  <View style={styles.rowCenter}>
                    <Badge
                      label={lStats.badgeLabel}
                      color={lStats.isComplete ? theme.success : theme.accent}
                      bgColor={lStats.isComplete ? theme.successSoft : theme.accentSoft}
                    />
                    <Pressable
                      onPress={() => setMenuList(list)}
                      hitSlop={8}
                      style={[
                        styles.menuDotsBtn,
                        { backgroundColor: theme.surfaceElevated },
                      ]}
                    >
                      <Ionicons
                        name="ellipsis-horizontal"
                        size={16}
                        color={theme.textSecondary}
                      />
                    </Pressable>
                  </View>
                </View>

                {/* List Items */}
                {!list.collapsed && (
                  <>
                    {visibleItems.length === 0 ? (
                      <Text style={[styles.emptyItemsText, { color: theme.textMuted }]}>
                        {list.items.length === 0
                          ? isChoice
                            ? 'No options yet — add your choices below.'
                            : 'Empty list — add your first item below.'
                          : 'No matching items.'}
                      </Text>
                    ) : (
                      visibleItems.map((item) => {
                        const subDone = item.children.filter((c) => c.done).length;
                        const workers = !item.done ? item.workingBy || [] : [];
                        const iAmWorking = workers.some(
                          (w) => w.uid === currentWorkerId
                        );
                        return (
                          <View
                            key={item.id}
                            style={[
                              styles.itemBlock,
                              { borderBottomColor: theme.border + '66' },
                              workers.length > 0 &&
                                !(isChoice && item.done) && {
                                  borderLeftWidth: 3,
                                  borderLeftColor: theme.info,
                                  backgroundColor: theme.infoSoft,
                                  borderRadius: theme.inputRadius,
                                  paddingHorizontal: 8,
                                },
                              isChoice &&
                                item.done && {
                                  backgroundColor: theme.accentSoft,
                                  borderRadius: theme.inputRadius,
                                  paddingHorizontal: 8,
                                  borderBottomColor: 'transparent',
                                },
                            ]}
                          >
                            <View style={styles.itemRow}>
                              {isOutline ? (
                                <Pressable
                                  onPress={() =>
                                    item.children.length > 0
                                      ? toggleTaskCollapsed(list.id, item.id)
                                      : undefined
                                  }
                                  hitSlop={6}
                                  style={styles.outlineChevron}
                                >
                                  {item.children.length > 0 ? (
                                    <Ionicons
                                      name={
                                        item.collapsed
                                          ? 'chevron-forward'
                                          : 'chevron-down'
                                      }
                                      size={17}
                                      color={theme.accent}
                                    />
                                  ) : (
                                    <Text
                                      style={[styles.bulletDot, { color: theme.accent }]}
                                    >
                                      •
                                    </Text>
                                  )}
                                </Pressable>
                              ) : (
                                <Pressable
                                  onPress={() => handleToggleItem(list.id, item.id)}
                                  style={[
                                    mode === 'single_choice'
                                      ? styles.radioOuter
                                      : mode === 'multi_choice'
                                      ? styles.multiCircle
                                      : styles.checkbox,
                                    {
                                      borderColor: item.done
                                        ? isChoice
                                          ? theme.accent
                                          : theme.success
                                        : theme.textMuted,
                                      backgroundColor:
                                        item.done && mode !== 'single_choice'
                                          ? isChoice
                                            ? theme.accent
                                            : theme.success
                                          : 'transparent',
                                    },
                                  ]}
                                  hitSlop={6}
                                >
                                  {item.done && mode === 'single_choice' && (
                                    <View
                                      style={[
                                        styles.radioInner,
                                        { backgroundColor: theme.accent },
                                      ]}
                                    />
                                  )}
                                  {item.done && mode !== 'single_choice' && (
                                    <Ionicons
                                      name="checkmark"
                                      size={16}
                                      color={isChoice ? theme.accentText : '#FFFFFF'}
                                    />
                                  )}
                                </Pressable>
                              )}

                              <Pressable
                                onPress={() =>
                                  setDetailTarget({ listId: list.id, taskId: item.id })
                                }
                                style={{ flex: 1 }}
                              >
                                <Text
                                  style={[
                                    styles.itemTitle,
                                    { color: theme.textPrimary },
                                    item.done &&
                                      mode === 'checklist' && {
                                        textDecorationLine: 'line-through',
                                        color: theme.textSecondary,
                                      },
                                    item.done &&
                                      isChoice && {
                                        color: theme.accent,
                                      },
                                  ]}
                                >
                                  {item.title}
                                </Text>
                                {item.description ? (
                                  <Text
                                    style={[styles.itemDesc, { color: theme.textSecondary }]}
                                    numberOfLines={2}
                                  >
                                    {item.description}
                                  </Text>
                                ) : null}

                                <View style={styles.metaRow}>
                                  {item.important && (
                                    <Badge
                                      label="IMPORTANT"
                                      color={theme.danger}
                                      bgColor={theme.dangerSoft}
                                    />
                                  )}
                                  {item.done && item.checkedBy && (
                                    <Text
                                      style={[styles.checkedBy, { color: theme.success }]}
                                    >
                                      {isChoice ? 'Selected by ' : '✓ '}
                                      {item.checkedBy}
                                    </Text>
                                  )}
                                  {workers.length > 0 && (
                                    <Badge
                                      label={`● ${formatWorkersLabel(
                                        workers,
                                        currentWorkerId
                                      )} working`}
                                      color={theme.info}
                                      bgColor={theme.infoSoft}
                                    />
                                  )}
                                  {item.children.length > 0 && (
                                    <Text style={[styles.metaChip, { color: theme.info }]}>
                                      ☑ {subDone}/{item.children.length}
                                    </Text>
                                  )}
                                  {item.comments.length > 0 && (
                                    <Text style={[styles.metaChip, { color: theme.info }]}>
                                      💬 {item.comments.length}
                                    </Text>
                                  )}
                                </View>
                              </Pressable>

                              {isOutline && (
                                <Pressable
                                  onPress={() => {
                                    setNestedAddTarget({
                                      listId: list.id,
                                      taskId: item.id,
                                      parentSubId: null,
                                    });
                                    setNestedInputText('');
                                  }}
                                  hitSlop={8}
                                  style={{ padding: 4 }}
                                >
                                  <Ionicons
                                    name="add-circle-outline"
                                    size={17}
                                    color={theme.accent}
                                  />
                                </Pressable>
                              )}
                              {!item.done && (
                                <Pressable
                                  onPress={() => toggleWorkingOnTask(list.id, item.id)}
                                  hitSlop={8}
                                  style={{ padding: 4 }}
                                >
                                  <Ionicons
                                    name={iAmWorking ? 'hand-left' : 'hand-left-outline'}
                                    size={17}
                                    color={iAmWorking ? theme.info : theme.textMuted}
                                  />
                                </Pressable>
                              )}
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
                                      ? theme.accent
                                      : theme.textMuted
                                  }
                                />
                              </Pressable>
                            </View>

                            {isOutline ? (
                              <>
                                {nestedAddTarget?.listId === list.id &&
                                  nestedAddTarget?.taskId === item.id &&
                                  nestedAddTarget?.parentSubId === null && (
                                    <View style={styles.nestedInputRow}>
                                      <TextInput
                                        {...webData({ role: 'input' })}
                                        style={[
                                          styles.nestedInput,
                                          {
                                            backgroundColor: theme.surfaceElevated,
                                            borderColor: theme.accent,
                                            borderRadius: theme.inputRadius,
                                            color: theme.textPrimary,
                                          },
                                        ]}
                                        placeholder={`Add sub-item under "${item.title}"...`}
                                        placeholderTextColor={theme.textMuted}
                                        value={nestedInputText}
                                        onChangeText={setNestedInputText}
                                        onSubmitEditing={handleAddNested}
                                        autoFocus
                                      />
                                      <Pressable
                                        onPress={handleAddNested}
                                        style={[
                                          styles.nestedAddBtn,
                                          {
                                            backgroundColor: theme.accent,
                                            borderRadius: theme.buttonRadius,
                                          },
                                        ]}
                                      >
                                        <Ionicons
                                          name="add"
                                          size={18}
                                          color={theme.accentText}
                                        />
                                      </Pressable>
                                      <Pressable
                                        onPress={() => setNestedAddTarget(null)}
                                        hitSlop={6}
                                        style={{ padding: 4 }}
                                      >
                                        <Ionicons
                                          name="close"
                                          size={18}
                                          color={theme.textMuted}
                                        />
                                      </Pressable>
                                    </View>
                                  )}
                                {item.children.length > 0 &&
                                  !item.collapsed &&
                                  renderOutlineChildren(
                                    list.id,
                                    item.id,
                                    item.children,
                                    1
                                  )}
                              </>
                            ) : (
                              item.children.length > 0 && (
                              <View style={styles.childrenWrap}>
                                {item.children.map((sub) => {
                                  const subWorkers = !sub.done ? sub.workingBy || [] : [];
                                  const iAmWorkingSub = subWorkers.some(
                                    (w) => w.uid === currentWorkerId
                                  );
                                  return (
                                    <View key={sub.id} style={styles.childRow}>
                                      <Pressable
                                        onPress={() =>
                                          toggleSubTaskDone(list.id, item.id, sub.id)
                                        }
                                        style={styles.childCheckArea}
                                      >
                                        <Ionicons
                                          name={
                                            sub.done ? 'checkbox' : 'square-outline'
                                          }
                                          size={16}
                                          color={
                                            sub.done ? theme.success : theme.textMuted
                                          }
                                        />
                                        <View style={{ flex: 1 }}>
                                          <Text
                                            style={[
                                              styles.childText,
                                              { color: theme.textSecondary },
                                              sub.done && {
                                                textDecorationLine: 'line-through',
                                                color: theme.textMuted,
                                              },
                                            ]}
                                          >
                                            {sub.title}
                                          </Text>
                                          {Boolean(sub.description?.trim()) && (
                                            <Text
                                              style={{
                                                color: theme.textMuted,
                                                fontSize: 11,
                                                marginTop: 1,
                                              }}
                                              numberOfLines={2}
                                            >
                                              {sub.description}
                                            </Text>
                                          )}
                                        </View>
                                      </Pressable>
                                      <Pressable
                                        onPress={() => {
                                          setEditingSubTarget({
                                            listId: list.id,
                                            taskId: item.id,
                                            subId: sub.id,
                                          });
                                          setSubTitleDraft(sub.title);
                                          setSubDescDraft(sub.description || '');
                                        }}
                                        hitSlop={6}
                                        style={{ padding: 2 }}
                                      >
                                        <Ionicons
                                          name="create-outline"
                                          size={14}
                                          color={theme.textMuted}
                                        />
                                      </Pressable>
                                      {subWorkers.length > 0 && (
                                        <Badge
                                          label={`● ${formatWorkersLabel(
                                            subWorkers,
                                            currentWorkerId
                                          )}`}
                                          color={theme.info}
                                          bgColor={theme.infoSoft}
                                        />
                                      )}
                                      {!sub.done && (
                                        <Pressable
                                          onPress={() =>
                                            toggleWorkingOnSubTask(
                                              list.id,
                                              item.id,
                                              sub.id
                                            )
                                          }
                                          hitSlop={6}
                                          style={{ padding: 2 }}
                                        >
                                          <Ionicons
                                            name={
                                              iAmWorkingSub
                                                ? 'hand-left'
                                                : 'hand-left-outline'
                                            }
                                            size={14}
                                            color={
                                              iAmWorkingSub
                                                ? theme.info
                                                : theme.textMuted
                                            }
                                          />
                                        </Pressable>
                                      )}
                                    </View>
                                  );
                                })}
                              </View>
                              )
                            )}
                          </View>
                        );
                      })
                    )}

                    {/* Quick Add Child Item / Option */}
                    <View style={styles.quickAddRow}>
                      <TextInput
                        {...webData({ role: 'input' })}
                        style={[
                          styles.quickAddInput,
                          {
                            backgroundColor: theme.surfaceElevated,
                            borderColor: theme.border,
                            borderRadius: theme.inputRadius,
                            color: theme.textPrimary,
                          },
                        ]}
                        placeholder={
                          isChoice
                            ? `Add option to "${list.title}"...`
                            : `Add item to "${list.title}"...`
                        }
                        placeholderTextColor={theme.textMuted}
                        value={quickInputs[list.id] || ''}
                        onChangeText={(txt) =>
                          setQuickInputs((prev) => ({ ...prev, [list.id]: txt }))
                        }
                        onSubmitEditing={() => handleQuickAdd(list.id)}
                      />
                      <Pressable
                        {...webData({ role: 'button' })}
                        onPress={() => handleQuickAdd(list.id)}
                        style={[
                          styles.quickAddBtn,
                          { backgroundColor: theme.accent, borderRadius: theme.buttonRadius },
                        ]}
                      >
                        <Ionicons name="add" size={20} color={theme.accentText} />
                      </Pressable>
                    </View>
                  </>
                )}
              </View>
            );
          })}
          </View>
        )}

        <Pressable
          onPress={openNewList}
          style={[
            styles.bottomNewListBtn,
            {
              borderColor: theme.accent,
              backgroundColor: theme.accentSoft,
              borderRadius: theme.cardRadius,
            },
          ]}
        >
          <Ionicons name="add-circle-outline" size={18} color={theme.accent} />
          <Text style={[styles.bottomNewListText, { color: theme.accent }]}>
            Add New List / Choice
          </Text>
        </Pressable>
      </ScrollView>

      {/* List Options Menu Modal */}
      <FormModal
        visible={Boolean(menuList)}
        title={menuList?.title || 'List Options'}
        onClose={() => setMenuList(null)}
      >
        {menuList && (
          <View style={{ gap: spacing.sm }}>
            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>
              SWITCH LIST MODE
            </Text>
            <View style={styles.modeRow}>
              {LIST_MODE_OPTIONS.map((opt) => {
                const active = (menuList.mode || 'checklist') === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => {
                      updateList(menuList.id, {
                        title: menuList.title,
                        description: menuList.description,
                        mode: opt.id,
                      });
                      setMenuList(null);
                    }}
                    style={[
                      styles.modeCard,
                      {
                        backgroundColor: active
                          ? theme.accentSoft
                          : theme.surfaceElevated,
                        borderColor: active ? theme.accent : theme.border,
                        borderRadius: theme.inputRadius,
                      },
                    ]}
                  >
                    <Ionicons
                      name={opt.icon as never}
                      size={18}
                      color={active ? theme.accent : theme.textSecondary}
                    />
                    <Text
                      style={[
                        styles.modeLabel,
                        { color: active ? theme.accent : theme.textPrimary },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              onPress={() => {
                const target = menuList;
                setMenuList(null);
                openEditList(target);
              }}
              style={[
                styles.menuActionRow,
                { backgroundColor: theme.surfaceElevated, borderColor: theme.border },
              ]}
            >
              <Ionicons name="create-outline" size={18} color={theme.textPrimary} />
              <Text style={[styles.menuActionText, { color: theme.textPrimary }]}>
                Edit Title & Description
              </Text>
            </Pressable>

            <View style={styles.rowCenter}>
              <Pressable
                onPress={() => {
                  reorderList(menuList.id, 'up');
                  setMenuList(null);
                }}
                style={[
                  styles.menuActionRow,
                  { flex: 1, backgroundColor: theme.surfaceElevated, borderColor: theme.border },
                ]}
              >
                <Ionicons name="arrow-up" size={16} color={theme.textPrimary} />
                <Text style={[styles.menuActionText, { color: theme.textPrimary }]}>
                  Move Up
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  reorderList(menuList.id, 'down');
                  setMenuList(null);
                }}
                style={[
                  styles.menuActionRow,
                  { flex: 1, backgroundColor: theme.surfaceElevated, borderColor: theme.border },
                ]}
              >
                <Ionicons name="arrow-down" size={16} color={theme.textPrimary} />
                <Text style={[styles.menuActionText, { color: theme.textPrimary }]}>
                  Move Down
                </Text>
              </Pressable>
            </View>

            <Pressable
              onPress={() => {
                const target = menuList;
                setMenuList(null);
                setConfirmDeleteList(target);
              }}
              style={[
                styles.menuActionRow,
                { backgroundColor: theme.dangerSoft, borderColor: theme.danger },
              ]}
            >
              <Ionicons name="trash-outline" size={18} color={theme.danger} />
              <Text style={[styles.menuActionText, { color: theme.danger }]}>
                Delete List
              </Text>
            </Pressable>
          </View>
        )}
      </FormModal>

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
              style={[
                styles.pickerRow,
                {
                  backgroundColor: selected ? theme.accentSoft : theme.surfaceElevated,
                  borderColor: selected ? theme.accent : theme.border,
                  borderRadius: theme.inputRadius,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.pickerTitle, { color: theme.textPrimary }]}>
                  {p.name}
                </Text>
                <Text style={[styles.pickerSub, { color: theme.textSecondary }]}>
                  {ps.listCount} lists • {ps.doneItems}/{ps.totalItems} done ({ps.percent}%)
                </Text>
              </View>
              {selected && <Ionicons name="checkmark-circle" size={20} color={theme.accent} />}
            </Pressable>
          );
        })}
      </FormModal>

      {/* Add / Edit List Modal */}
      <FormModal
        visible={showListModal}
        title={editingListId ? 'Edit List' : 'New List'}
        onClose={() => setShowListModal(false)}
      >
        <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>List Type</Text>
        <View style={styles.modeRow}>
          {LIST_MODE_OPTIONS.map((opt) => {
            const active = listMode === opt.id;
            return (
              <Pressable
                key={opt.id}
                onPress={() => setListMode(opt.id)}
                style={[
                  styles.modeCard,
                  {
                    backgroundColor: active ? theme.accentSoft : theme.surfaceElevated,
                    borderColor: active ? theme.accent : theme.border,
                    borderRadius: theme.inputRadius,
                  },
                ]}
              >
                <Ionicons
                  name={opt.icon as never}
                  size={18}
                  color={active ? theme.accent : theme.textSecondary}
                />
                <Text
                  style={[
                    styles.modeLabel,
                    { color: active ? theme.accent : theme.textPrimary },
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>List Title</Text>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.border,
              borderRadius: theme.inputRadius,
              color: theme.textPrimary,
            },
          ]}
          placeholder={
            listMode === 'checklist'
              ? 'e.g. Hero Car Look-Dev, HDRI, 3DGS...'
              : 'e.g. Car Color Replacement Choice'
          }
          placeholderTextColor={theme.textMuted}
          value={listTitle}
          onChangeText={setListTitle}
        />
        <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>
          Description (Optional)
        </Text>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.border,
              borderRadius: theme.inputRadius,
              color: theme.textPrimary,
            },
          ]}
          placeholder="What is this list for?"
          placeholderTextColor={theme.textMuted}
          value={listDesc}
          onChangeText={setListDesc}
        />

        {!editingListId && listMode === 'checklist' && (
          <>
            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>
              Start From
            </Text>
            {VFX_LIST_PRESETS.map((preset) => {
              const active = listPreset === preset.id;
              return (
                <Pressable
                  key={preset.id}
                  onPress={() => setListPreset(preset.id)}
                  style={[
                    styles.presetCard,
                    {
                      backgroundColor: active ? theme.accentSoft : theme.surfaceElevated,
                      borderColor: active ? theme.accent : theme.border,
                      borderRadius: theme.inputRadius,
                    },
                  ]}
                >
                  <Text style={[styles.presetTitle, { color: theme.textPrimary }]}>
                    {preset.label}
                  </Text>
                  <Text style={[styles.presetDesc, { color: theme.textSecondary }]}>
                    {preset.description}
                  </Text>
                </Pressable>
              );
            })}
          </>
        )}

        <Pressable
          onPress={handleSaveList}
          style={[
            styles.submitBtn,
            { backgroundColor: theme.accent, borderRadius: theme.buttonRadius },
          ]}
        >
          <Text style={[styles.submitBtnText, { color: theme.accentText }]}>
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
        <Text style={[styles.confirmText, { color: theme.textSecondary }]}>
          Delete{' '}
          <Text style={{ fontWeight: '800', color: theme.textPrimary }}>
            {confirmDeleteList?.title}
          </Text>{' '}
          and all its items?
        </Text>
        <View style={styles.confirmRow}>
          <Pressable
            onPress={() => setConfirmDeleteList(null)}
            style={[
              styles.cancelBtn,
              { borderColor: theme.border, borderRadius: theme.buttonRadius },
            ]}
          >
            <Text style={[styles.cancelBtnText, { color: theme.textSecondary }]}>
              Cancel
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              if (confirmDeleteList) deleteList(confirmDeleteList.id);
              setConfirmDeleteList(null);
            }}
            style={[
              styles.dangerBtn,
              { backgroundColor: theme.danger, borderRadius: theme.buttonRadius },
            ]}
          >
            <Text style={styles.dangerBtnText}>Delete</Text>
          </Pressable>
        </View>
      </FormModal>

      {/* Edit Sub-Item */}
      <FormModal
        visible={Boolean(editingSubTarget)}
        title="Edit Sub-Item"
        onClose={() => setEditingSubTarget(null)}
      >
        <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Title</Text>
        <TextInput
          style={[
            {
              borderWidth: 1,
              paddingHorizontal: 12,
              paddingVertical: 10,
              fontSize: 14,
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.border,
              color: theme.textPrimary,
              borderRadius: theme.inputRadius,
            },
          ]}
          value={subTitleDraft}
          onChangeText={setSubTitleDraft}
          placeholder="Sub-item title"
          placeholderTextColor={theme.textMuted}
          autoFocus
        />
        <Text style={[styles.inputLabel, { color: theme.textSecondary, marginTop: 12 }]}>
          Description / Notes
        </Text>
        <TextInput
          style={[
            {
              borderWidth: 1,
              paddingHorizontal: 12,
              paddingVertical: 10,
              fontSize: 14,
              minHeight: 72,
              textAlignVertical: 'top',
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.border,
              color: theme.textPrimary,
              borderRadius: theme.inputRadius,
            },
          ]}
          value={subDescDraft}
          onChangeText={setSubDescDraft}
          placeholder="Optional notes or instructions..."
          placeholderTextColor={theme.textMuted}
          multiline
          numberOfLines={3}
        />
        <View style={styles.confirmRow}>
          <Pressable
            onPress={() => {
              if (editingSubTarget) {
                deleteSubTask(
                  editingSubTarget.listId,
                  editingSubTarget.taskId,
                  editingSubTarget.subId
                );
              }
              setEditingSubTarget(null);
            }}
            style={[
              styles.dangerBtn,
              { backgroundColor: theme.dangerSoft, borderRadius: theme.buttonRadius },
            ]}
          >
            <Text style={[styles.dangerBtnText, { color: theme.danger }]}>Delete</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              if (editingSubTarget && subTitleDraft.trim()) {
                updateSubTask(
                  editingSubTarget.listId,
                  editingSubTarget.taskId,
                  editingSubTarget.subId,
                  { title: subTitleDraft.trim(), description: subDescDraft }
                );
              }
              setEditingSubTarget(null);
            }}
            style={{
              flex: 1,
              paddingVertical: 12,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: theme.accent,
              borderRadius: theme.buttonRadius,
            }}
          >
            <Text style={{ color: theme.bg, fontWeight: '700', fontSize: 14 }}>Save</Text>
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

      <ThemePickerModal
        visible={showThemePicker}
        onClose={() => setShowThemePicker(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
    gap: spacing.md,
  },
  emptyTitle: { fontSize: 18, fontWeight: '700' },
  emptySub: { fontSize: 13, textAlign: 'center' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    gap: spacing.sm,
  },
  projectBtn: { flex: 1 },
  projectTitle: { fontSize: 16, fontWeight: '800', maxWidth: '88%' },
  liveDot: { width: 7, height: 7, borderRadius: 999 },
  liveText: { fontSize: 11, fontWeight: '600' },
  iconPillBtn: {
    padding: 8,
    borderRadius: radii.pill,
  },
  addListBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  addListBtnText: { fontSize: 13, fontWeight: '800' },
  scrollContent: { padding: spacing.lg, gap: spacing.md, paddingBottom: 32 },
  scrollContentDesktop: {
    padding: 24,
    maxWidth: 1440,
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
  summaryCardDesktop: {
    width: '100%',
  },
  summaryCard: {
    padding: spacing.md,
    borderWidth: 1,
    gap: spacing.sm,
  },
  summaryTitle: { fontSize: 14, fontWeight: '700' },
  summarySub: { fontSize: 12, fontWeight: '600' },
  searchInput: {
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    fontSize: 13,
  },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  filterChipText: { fontSize: 12, fontWeight: '700' },
  emptyListBox: {
    padding: spacing.xl,
    borderWidth: 1,
  },
  listCard: {
    padding: spacing.md,
    borderWidth: 1,
    gap: spacing.sm,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingBottom: 8,
    borderBottomWidth: 1,
  },
  listTitle: { fontSize: 15, fontWeight: '800' },
  listDesc: { fontSize: 12, marginTop: 2 },
  menuDotsBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  emptyItemsText: { fontSize: 12, fontStyle: 'italic', paddingVertical: 4 },
  itemBlock: {
    borderBottomWidth: 1,
    paddingVertical: 8,
    gap: 6,
  },
  itemRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  radioOuter: {
    width: 24,
    height: 24,
    borderRadius: 999,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 999,
  },
  multiCircle: {
    width: 24,
    height: 24,
    borderRadius: 999,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  itemTitle: { fontSize: 14, fontWeight: '700' },
  itemDesc: { fontSize: 12, marginTop: 2 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 4 },
  checkedBy: { fontSize: 11, fontWeight: '600' },
  metaChip: { fontSize: 11, fontWeight: '600' },
  childrenWrap: { paddingLeft: 34, gap: 5 },
  childRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  childCheckArea: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  childText: { fontSize: 13, flex: 1 },
  quickAddRow: { flexDirection: 'row', gap: 8, marginTop: 4, alignItems: 'center' },
  quickAddInput: {
    flex: 1,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    fontSize: 13,
  },
  quickAddBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomNewListBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  bottomNewListText: { fontSize: 14, fontWeight: '700' },
  modeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  modeCard: {
    width: '48%',
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderWidth: 1,
  },
  outlineChevron: {
    width: 22,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  bulletDot: { fontSize: 18, fontWeight: '800', lineHeight: 20 },
  outlineNodeWrap: {
    borderLeftWidth: 1.5,
    paddingLeft: 10,
    marginTop: 4,
    gap: 4,
  },
  outlineNodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 3,
  },
  outlineNodeText: { fontSize: 13, fontWeight: '600', flex: 1 },
  nestedInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    marginLeft: 16,
  },
  nestedInput: {
    flex: 1,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 13,
  },
  nestedAddBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeLabel: { fontSize: 11, fontWeight: '700', textAlign: 'center' },
  menuActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  menuActionText: { fontSize: 14, fontWeight: '700' },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderWidth: 1,
  },
  pickerTitle: { fontSize: 15, fontWeight: '700' },
  pickerSub: { fontSize: 12, marginTop: 2 },
  inputLabel: { fontSize: 12, fontWeight: '600' },
  input: {
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 14,
  },
  presetCard: { padding: spacing.md, borderWidth: 1 },
  presetTitle: { fontSize: 14, fontWeight: '700' },
  presetDesc: { fontSize: 12, marginTop: 2 },
  submitBtn: {
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  submitBtnText: { fontSize: 15, fontWeight: '800' },
  confirmText: { fontSize: 14, lineHeight: 20 },
  confirmRow: { flexDirection: 'row', gap: spacing.sm, marginTop: 8 },
  cancelBtn: { flex: 1, paddingVertical: 12, borderWidth: 1, alignItems: 'center' },
  cancelBtnText: { fontSize: 14, fontWeight: '700' },
  dangerBtn: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  dangerBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
