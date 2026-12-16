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
import { ALL_TEMPLATE_ITEMS } from '../data/templates';
import { CATEGORY_META, CATEGORY_ORDER, colors, radii, spacing } from '../theme/colors';
import { getShotStats } from '../utils/exportReport';
import { Badge } from '../components/Badge';
import { FormModal } from '../components/FormModal';
import { ProgressBar } from '../components/ProgressBar';
import { ShotPickerModal } from '../components/ShotPickerModal';
import type { ChecklistCategory, ShotStatus } from '../types/vfx';

const STATUS_CYCLE: ShotStatus[] = ['prep', 'shooting', 'wrapped'];

export const ActiveShotScreen: React.FC = () => {
  const {
    activeProject,
    activeScene,
    activeShot,
    setShotStatus,
    incrementTake,
    toggleChecklistItem,
    toggleChecklistNA,
    updateChecklistNote,
    addCustomChecklistItem,
    deleteChecklistItem,
    toggleStandardChecklistItem,
    toggleChecklistCategoryOnActiveShot,
  } = useVfxStore();

  const [categoryFilter, setCategoryFilter] = useState<
    'all' | 'missing' | ChecklistCategory
  >('all');
  const [expandedNoteId, setExpandedNoteId] = useState<string | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [showAddCheck, setShowAddCheck] = useState(false);
  const [showCustomize, setShowCustomize] = useState(false);

  const [customTitle, setCustomTitle] = useState('');
  const [customSub, setCustomSub] = useState('');
  const [customCat, setCustomCat] = useState<ChecklistCategory>('lighting');
  const [customCrit, setCustomCrit] = useState(true);

  const stats = useMemo(
    () => (activeShot ? getShotStats(activeShot) : null),
    [activeShot]
  );

  const missingCriticalItems = useMemo(() => {
    if (!activeShot) return [];
    return activeShot.checklist.filter(
      (c) => c.critical && !c.checked && !c.notApplicable
    );
  }, [activeShot]);

  const handleToggle = (id: string) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    toggleChecklistItem(id);
  };

  const handleCycleStatus = () => {
    if (!activeShot) return;
    const idx = STATUS_CYCLE.indexOf(activeShot.status);
    setShotStatus(STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length]);
  };

  const handleAddCustom = () => {
    if (!customTitle.trim()) return;
    addCustomChecklistItem({
      category: customCat,
      title: customTitle,
      subtitle: customSub,
      critical: customCrit,
    });
    setCustomTitle('');
    setCustomSub('');
    setShowAddCheck(false);
  };

  if (!activeShot || !activeScene || !activeProject || !stats) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="film-outline" size={44} color={colors.textMuted} />
        <Text style={styles.emptyTitle}>No Active Shot Selected</Text>
        <Text style={styles.emptySub}>
          Select or create a shot in Projects to start your on-set VFX checklist.
        </Text>
        <Pressable onPress={() => setShowPicker(true)} style={styles.submitBtn}>
          <Text style={styles.submitBtnText}>Choose Shot</Text>
        </Pressable>
        <ShotPickerModal visible={showPicker} onClose={() => setShowPicker(false)} />
      </View>
    );
  }

  const visibleCategories = CATEGORY_ORDER.filter((cat) => {
    if (categoryFilter === 'all' || categoryFilter === 'missing') return true;
    return cat === categoryFilter;
  });

  return (
    <View style={styles.container}>
      {/* Top Shot Bar */}
      <View style={styles.shotBar}>
        <Pressable onPress={() => setShowPicker(true)} style={styles.shotSelector}>
          <View style={styles.rowCenter}>
            <Text style={styles.shotBarTitle}>
              SC {activeScene.sceneNumber} / {activeShot.shotCode}
            </Text>
            <Ionicons name="chevron-down" size={16} color={colors.accent} />
          </View>
          <Text style={styles.shotBarSub} numberOfLines={1}>
            {activeProject.name} • Slate {activeShot.slateNumber || '—'}
          </Text>
        </Pressable>

        <View style={styles.shotActions}>
          <Pressable onPress={handleCycleStatus} style={styles.statusBtn}>
            <Text style={styles.statusBtnText}>{activeShot.status.toUpperCase()}</Text>
          </Pressable>
          <Pressable onPress={() => incrementTake(1)} style={styles.takeBtn}>
            <Text style={styles.takeBtnText}>T{activeShot.takesCount} +</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Set Safety / Readiness Banner */}
        <View
          style={[
            styles.banner,
            stats.criticalRemaining > 0
              ? styles.bannerDanger
              : stats.percent === 100
              ? styles.bannerSuccess
              : styles.bannerWarn,
          ]}
        >
          <View style={styles.rowBetween}>
            <View style={styles.rowCenter}>
              <Ionicons
                name={
                  stats.criticalRemaining > 0
                    ? 'warning'
                    : stats.percent === 100
                    ? 'checkmark-circle'
                    : 'shield-checkmark'
                }
                size={20}
                color={
                  stats.criticalRemaining > 0
                    ? colors.danger
                    : stats.percent === 100
                    ? colors.success
                    : colors.accent
                }
              />
              <Text
                style={[
                  styles.bannerTitle,
                  {
                    color:
                      stats.criticalRemaining > 0
                        ? colors.danger
                        : stats.percent === 100
                        ? colors.success
                        : colors.accent,
                  },
                ]}
              >
                {stats.criticalRemaining > 0
                  ? `HOLD ROLL — ${stats.criticalRemaining} CRITICAL MISSING`
                  : stats.percent === 100
                  ? 'ALL CHECKS VERIFIED — SAFE TO STRIKE'
                  : 'CRITICALS CLEAR — OPTIONAL ITEMS LEFT'}
              </Text>
            </View>
            <Text style={styles.bannerPct}>
              {stats.completed}/{stats.total} ({stats.percent}%)
            </Text>
          </View>

          {missingCriticalItems.length > 0 && (
            <Text style={styles.bannerList} numberOfLines={2}>
              Missing: {missingCriticalItems.map((i) => i.title).join(' • ')}
            </Text>
          )}
          <ProgressBar
            percent={stats.percent}
            color={
              stats.criticalRemaining > 0
                ? colors.danger
                : stats.percent === 100
                ? colors.success
                : colors.accent
            }
          />
        </View>

        {/* Category Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterChipsRow}
        >
          <Pressable
            onPress={() => setCategoryFilter('all')}
            style={[styles.chip, categoryFilter === 'all' && styles.chipActive]}
          >
            <Text
              style={[
                styles.chipText,
                categoryFilter === 'all' && styles.chipTextActive,
              ]}
            >
              All ({stats.total})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setCategoryFilter('missing')}
            style={[styles.chip, categoryFilter === 'missing' && styles.chipActive]}
          >
            <Text
              style={[
                styles.chipText,
                categoryFilter === 'missing' && styles.chipTextActive,
              ]}
            >
              Missing ({stats.remaining})
            </Text>
          </Pressable>
          {CATEGORY_ORDER.map((cat) => {
            const meta = CATEGORY_META[cat];
            const count = activeShot.checklist.filter((c) => c.category === cat).length;
            if (count === 0) return null;
            const active = categoryFilter === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => setCategoryFilter(cat)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {meta.shortLabel}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Checklist Sections */}
        {visibleCategories.map((cat) => {
          const meta = CATEGORY_META[cat];
          const items = activeShot.checklist.filter((c) => {
            if (c.category !== cat) return false;
            if (categoryFilter === 'missing') return !c.checked && !c.notApplicable;
            return true;
          });
          if (items.length === 0) return null;

          return (
            <View key={cat} style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <Ionicons name={meta.icon as never} size={18} color={meta.color} />
                <Text style={[styles.sectionTitle, { color: meta.color }]}>
                  {meta.label}
                </Text>
              </View>

              {items.map((item) => {
                const noteOpen = expandedNoteId === item.id;
                return (
                  <View
                    key={item.id}
                    style={[
                      styles.itemRow,
                      item.notApplicable && styles.itemRowNA,
                    ]}
                  >
                    <View style={styles.itemMain}>
                      <Pressable
                        onPress={() => handleToggle(item.id)}
                        style={[
                          styles.checkbox,
                          item.checked && styles.checkboxChecked,
                          item.notApplicable && styles.checkboxNA,
                        ]}
                        hitSlop={6}
                      >
                        {item.checked && (
                          <Ionicons name="checkmark" size={18} color="#0B0E14" />
                        )}
                      </Pressable>

                      <Pressable
                        onPress={() => handleToggle(item.id)}
                        style={{ flex: 1 }}
                      >
                        <View style={styles.itemTitleRow}>
                          <Text
                            style={[
                              styles.itemTitle,
                              (item.checked || item.notApplicable) && styles.itemTitleDone,
                            ]}
                          >
                            {item.title}
                          </Text>
                        </View>
                        <Text style={styles.itemSub}>{item.subtitle}</Text>
                        <View style={styles.itemBadges}>
                          {item.critical && !item.notApplicable && (
                            <Badge
                              label="CRITICAL"
                              color={colors.danger}
                              bgColor={colors.dangerSoft}
                            />
                          )}
                          {item.notApplicable && (
                            <Badge
                              label="N/A"
                              color={colors.textMuted}
                              bgColor={colors.surface}
                            />
                          )}
                          {item.checked && item.checkedBy && (
                            <Text style={styles.checkedByText} numberOfLines={1}>
                              ✓ {item.checkedBy}
                            </Text>
                          )}
                          {item.note ? (
                            <Text style={styles.inlineNotePreview} numberOfLines={1}>
                              Note: {item.note}
                            </Text>
                          ) : null}
                        </View>
                      </Pressable>

                      <View style={styles.itemControls}>
                        <Pressable
                          onPress={() =>
                            setExpandedNoteId(noteOpen ? null : item.id)
                          }
                          style={styles.iconBtn}
                        >
                          <Ionicons
                            name="chatbubble-ellipses-outline"
                            size={16}
                            color={item.note ? colors.accent : colors.textMuted}
                          />
                        </Pressable>
                        <Pressable
                          onPress={() => toggleChecklistNA(item.id)}
                          style={[
                            styles.naBtn,
                            item.notApplicable && styles.naBtnActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.naBtnText,
                              item.notApplicable && styles.naBtnTextActive,
                            ]}
                          >
                            N/A
                          </Text>
                        </Pressable>
                        <Pressable
                          onPress={() => deleteChecklistItem(item.id)}
                          style={styles.iconBtn}
                          hitSlop={6}
                        >
                          <Ionicons
                            name="trash-outline"
                            size={15}
                            color={colors.textMuted}
                          />
                        </Pressable>
                      </View>
                    </View>

                    {noteOpen && (
                      <TextInput
                        style={styles.noteInput}
                        placeholder="Add card #, lens/HDRI note, or post issue..."
                        placeholderTextColor={colors.textMuted}
                        value={item.note}
                        onChangeText={(txt) => updateChecklistNote(item.id, txt)}
                      />
                    )}
                  </View>
                );
              })}
            </View>
          );
        })}

        <View style={styles.bottomActionsRow}>
          <Pressable
            onPress={() => setShowCustomize(true)}
            style={[styles.addCustomBtn, { flex: 1, borderColor: colors.info, backgroundColor: colors.infoSoft }]}
          >
            <Ionicons name="options-outline" size={18} color={colors.info} />
            <Text style={[styles.addCustomText, { color: colors.info }]}>
              Customize Checks
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setShowAddCheck(true)}
            style={[styles.addCustomBtn, { flex: 1 }]}
          >
            <Ionicons name="add-circle-outline" size={18} color={colors.accent} />
            <Text style={styles.addCustomText}>Custom Check</Text>
          </Pressable>
        </View>
      </ScrollView>

      <ShotPickerModal visible={showPicker} onClose={() => setShowPicker(false)} />

      <FormModal
        visible={showAddCheck}
        title="Add Custom Check"
        onClose={() => setShowAddCheck(false)}
      >
        <Text style={styles.inputLabel}>Check Title</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Practical LED flicker test at 48fps"
          placeholderTextColor={colors.textMuted}
          value={customTitle}
          onChangeText={setCustomTitle}
        />
        <Text style={styles.inputLabel}>Guidance / Details</Text>
        <TextInput
          style={styles.input}
          placeholder="Optional details for crew"
          placeholderTextColor={colors.textMuted}
          value={customSub}
          onChangeText={setCustomSub}
        />
        <Text style={styles.inputLabel}>Category</Text>
        <View style={styles.chipWrap}>
          {CATEGORY_ORDER.map((cat) => (
            <Pressable
              key={cat}
              onPress={() => setCustomCat(cat)}
              style={[styles.chip, customCat === cat && styles.chipActive]}
            >
              <Text
                style={[
                  styles.chipText,
                  customCat === cat && styles.chipTextActive,
                ]}
              >
                {CATEGORY_META[cat].shortLabel}
              </Text>
            </Pressable>
          ))}
        </View>
        <Pressable
          onPress={() => setCustomCrit((v) => !v)}
          style={styles.critToggleRow}
        >
          <Ionicons
            name={customCrit ? 'checkbox' : 'square-outline'}
            size={20}
            color={customCrit ? colors.danger : colors.textMuted}
          />
          <Text style={styles.critToggleText}>Mark as CRITICAL (Hold Roll)</Text>
        </Pressable>
        <Pressable onPress={handleAddCustom} style={styles.submitBtn}>
          <Text style={styles.submitBtnText}>Add to Shot Checklist</Text>
        </Pressable>
      </FormModal>

      <FormModal
        visible={showCustomize}
        title="Customize Shot Checks"
        onClose={() => setShowCustomize(false)}
      >
        <Text style={styles.inputLabel}>Toggle Entire Categories</Text>
        <View style={styles.chipWrap}>
          {CATEGORY_ORDER.map((cat) => {
            const count = activeShot.checklist.filter((c) => c.category === cat).length;
            const active = count > 0;
            return (
              <Pressable
                key={cat}
                onPress={() => toggleChecklistCategoryOnActiveShot(cat)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {CATEGORY_META[cat].shortLabel} ({count})
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.inputLabel, { marginTop: 6 }]}>
          Add / Remove Individual Checks
        </Text>
        {CATEGORY_ORDER.map((cat) => {
          const defs = ALL_TEMPLATE_ITEMS.filter((d) => d.category === cat);
          return (
            <View key={cat} style={styles.customCatGroup}>
              <Text style={[styles.customCatTitle, { color: CATEGORY_META[cat].color }]}>
                {CATEGORY_META[cat].label}
              </Text>
              {defs.map((def) => {
                const included = activeShot.checklist.some((c) => c.title === def.title);
                return (
                  <Pressable
                    key={def.key}
                    onPress={() => toggleStandardChecklistItem(def.key)}
                    style={styles.customCheckRow}
                  >
                    <Ionicons
                      name={included ? 'checkbox' : 'square-outline'}
                      size={20}
                      color={included ? colors.success : colors.textMuted}
                    />
                    <Text
                      style={[
                        styles.customCheckLabel,
                        !included && { color: colors.textMuted },
                      ]}
                    >
                      {def.title}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          );
        })}
      </FormModal>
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
  shotBar: {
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
  shotSelector: { flex: 1 },
  shotBarTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: '800' },
  shotBarSub: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  shotActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusBtn: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accent,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  statusBtnText: { color: colors.accent, fontSize: 11, fontWeight: '800' },
  takeBtn: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.border,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  takeBtnText: { color: colors.textPrimary, fontSize: 11, fontWeight: '700' },
  scrollContent: { padding: spacing.lg, gap: spacing.md, paddingBottom: 40 },
  banner: {
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    gap: 8,
  },
  bannerDanger: { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
  bannerSuccess: { backgroundColor: colors.successSoft, borderColor: colors.success },
  bannerWarn: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  bannerTitle: { fontSize: 12, fontWeight: '800', letterSpacing: 0.4 },
  bannerPct: { color: colors.textPrimary, fontSize: 12, fontWeight: '700' },
  bannerList: { color: colors.textPrimary, fontSize: 12 },
  filterChipsRow: { gap: 8, paddingVertical: 2 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  chipText: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  chipTextActive: { color: colors.accent, fontWeight: '700' },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sectionTitle: { fontSize: 13, fontWeight: '800', letterSpacing: 0.3 },
  itemRow: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border + '66',
    gap: 8,
  },
  itemRowNA: { opacity: 0.5 },
  itemMain: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxChecked: { backgroundColor: colors.success, borderColor: colors.success },
  checkboxNA: { borderColor: colors.border },
  itemTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  itemTitle: { color: colors.textPrimary, fontSize: 14, fontWeight: '700', flex: 1 },
  itemTitleDone: { textDecorationLine: 'line-through', color: colors.textSecondary },
  itemSub: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  itemBadges: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 5 },
  checkedByText: { color: colors.success, fontSize: 11, fontWeight: '600' },
  inlineNotePreview: { color: colors.accent, fontSize: 11, flex: 1 },
  itemControls: { alignItems: 'flex-end', gap: 6 },
  iconBtn: { padding: 4 },
  naBtn: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  naBtnActive: { backgroundColor: colors.surfaceElevated, borderColor: colors.textMuted },
  naBtnText: { color: colors.textMuted, fontSize: 10, fontWeight: '700' },
  naBtnTextActive: { color: colors.textPrimary },
  noteInput: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    color: colors.textPrimary,
    fontSize: 13,
  },
  bottomActionsRow: { flexDirection: 'row', gap: spacing.sm },
  addCustomBtn: {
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
  addCustomText: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  customCatGroup: { gap: 6, marginTop: 6 },
  customCatTitle: { fontSize: 12, fontWeight: '800', textTransform: 'uppercase' },
  customCheckRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border + '55',
  },
  customCheckLabel: { color: colors.textPrimary, fontSize: 13, fontWeight: '600', flex: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 6 },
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
  critToggleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  critToggleText: { color: colors.textPrimary, fontSize: 13, fontWeight: '600' },
  submitBtn: {
    backgroundColor: colors.accent,
    borderRadius: radii.md,
    paddingVertical: 13,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginTop: 4,
  },
  submitBtnText: { color: '#0B0E14', fontSize: 15, fontWeight: '800' },
});
