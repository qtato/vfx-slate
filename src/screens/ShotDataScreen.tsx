import React, { useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useVfxStore } from '../context/VfxStoreContext';
import { Badge } from '../components/Badge';
import { colors, radii, spacing } from '../theme/colors';
import type { CameraData, MediaTag } from '../types/vfx';

const FPS_PRESETS = ['24', '25', '30', '48', '60', '120'];
const SHUTTER_PRESETS = ['180°', '90°', '45°', '360°'];
const RIG_PRESETS = ['Tripod', 'Steadicam', 'Handheld', 'Dolly', 'Crane', 'Drone'];
const MEDIA_TAGS: MediaTag[] = [
  'Slate',
  'Chrome/Gray Ball',
  'Color Chart',
  'HDRI Ref',
  'Subject Angles',
  '3DGS Sweep',
  'Set Layout',
  'Other',
];

export const ShotDataScreen: React.FC = () => {
  const {
    activeShot,
    activeScene,
    previousShotInScene,
    updateCameraData,
    copyPreviousShotCameraData,
    addMediaReference,
    deleteMediaReference,
    updateMediaCaption,
    updateShotNotes,
  } = useVfxStore();

  const [tab, setTab] = useState<'camera' | 'media'>('camera');
  const [selectedTag, setSelectedTag] = useState<MediaTag>('Subject Angles');
  const [copyBanner, setCopyBanner] = useState<string | null>(null);

  if (!activeShot || !activeScene) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="camera-outline" size={44} color={colors.textMuted} />
        <Text style={styles.emptyTitle}>No Active Shot</Text>
        <Text style={styles.emptySub}>
          Select a shot from Projects to log camera telemetry, reference media, and post notes.
        </Text>
      </View>
    );
  }

  const cam = activeShot.cameraData;

  const handleCopyPrev = () => {
    const ok = copyPreviousShotCameraData();
    if (ok) {
      setCopyBanner(`Copied camera & lens setup from ${previousShotInScene?.shotCode}`);
      setTimeout(() => setCopyBanner(null), 2500);
    }
  };

  const handlePickMedia = async (source: 'camera' | 'library') => {
    try {
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Permission needed', 'Camera permission is required to capture reference.');
          return;
        }
        const res = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images', 'videos'],
          quality: 0.85,
        });
        if (!res.canceled && res.assets[0]) {
          const asset = res.assets[0];
          addMediaReference({
            uri: asset.uri,
            mediaType: asset.type === 'video' ? 'video' : 'image',
            tag: selectedTag,
            caption: '',
          });
        }
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Permission needed', 'Photo library permission is required.');
          return;
        }
        const res = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images', 'videos'],
          quality: 0.85,
        });
        if (!res.canceled && res.assets[0]) {
          const asset = res.assets[0];
          addMediaReference({
            uri: asset.uri,
            mediaType: asset.type === 'video' ? 'video' : 'image',
            tag: selectedTag,
            caption: '',
          });
        }
      }
    } catch (err) {
      Alert.alert('Media Error', err instanceof Error ? err.message : 'Could not attach media.');
    }
  };

  const renderField = (
    label: string,
    key: keyof CameraData,
    placeholder: string
  ) => (
    <View style={styles.fieldBox}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={styles.fieldInput}
        value={cam[key]}
        onChangeText={(val) => updateCameraData({ [key]: val })}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
      />
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          SC {activeScene.sceneNumber} / {activeShot.shotCode} — Data & Media
        </Text>
        <View style={styles.segmentWrap}>
          <Pressable
            onPress={() => setTab('camera')}
            style={[styles.segmentBtn, tab === 'camera' && styles.segmentBtnActive]}
          >
            <Text
              style={[
                styles.segmentText,
                tab === 'camera' && styles.segmentTextActive,
              ]}
            >
              Camera & Lens
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setTab('media')}
            style={[styles.segmentBtn, tab === 'media' && styles.segmentBtnActive]}
          >
            <Text
              style={[
                styles.segmentText,
                tab === 'media' && styles.segmentTextActive,
              ]}
            >
              Ref Media & Notes
            </Text>
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {tab === 'camera' ? (
          <>
            {previousShotInScene && (
              <Pressable onPress={handleCopyPrev} style={styles.copyPrevBtn}>
                <Ionicons name="copy-outline" size={16} color={colors.accent} />
                <Text style={styles.copyPrevText}>
                  Copy Setup from {previousShotInScene.shotCode}
                </Text>
              </Pressable>
            )}
            {copyBanner && <Text style={styles.copyBanner}>{copyBanner}</Text>}

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Camera & Lens</Text>
              <View style={styles.grid2}>
                {renderField('Camera Body', 'cameraBody', 'ARRI Alexa 35')}
                {renderField('Sensor Mode', 'sensorMode', '4.6K Open Gate')}
                {renderField('Lens Model', 'lensModel', 'Cooke Anamorphic')}
                {renderField('Focal Length (mm)', 'focalLengthMm', '35')}
                {renderField('T-Stop', 'tStop', 'T2.8')}
                {renderField('ND Filter', 'ndFilter', 'ND 0.6')}
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Exposure & Speed</Text>
              <Text style={styles.presetLabel}>Quick FPS</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.presetRow}>
                {FPS_PRESETS.map((f) => (
                  <Pressable
                    key={f}
                    onPress={() => updateCameraData({ fps: f })}
                    style={[styles.presetChip, cam.fps === f && styles.presetChipActive]}
                  >
                    <Text
                      style={[
                        styles.presetChipText,
                        cam.fps === f && styles.presetChipTextActive,
                      ]}
                    >
                      {f}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <Text style={styles.presetLabel}>Quick Shutter</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.presetRow}>
                {SHUTTER_PRESETS.map((s) => (
                  <Pressable
                    key={s}
                    onPress={() => updateCameraData({ shutterAngle: s })}
                    style={[
                      styles.presetChip,
                      cam.shutterAngle === s && styles.presetChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.presetChipText,
                        cam.shutterAngle === s && styles.presetChipTextActive,
                      ]}
                    >
                      {s}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <View style={styles.grid2}>
                {renderField('FPS', 'fps', '24')}
                {renderField('Shutter Angle', 'shutterAngle', '180°')}
                {renderField('ISO', 'iso', '800')}
                {renderField('White Balance (K)', 'whiteBalanceK', '5600')}
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Position, Rig & LUT</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.presetRow}>
                {RIG_PRESETS.map((r) => (
                  <Pressable
                    key={r}
                    onPress={() => updateCameraData({ rigType: r })}
                    style={[styles.presetChip, cam.rigType === r && styles.presetChipActive]}
                  >
                    <Text
                      style={[
                        styles.presetChipText,
                        cam.rigType === r && styles.presetChipTextActive,
                      ]}
                    >
                      {r}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <View style={styles.grid2}>
                {renderField('Focus Distance', 'focusDistance', '14 ft')}
                {renderField('Camera Height', 'cameraHeight', '5 ft 2 in')}
                {renderField('Tilt (°)', 'tiltDegrees', '+4°')}
                {renderField('Roll (°)', 'rollDegrees', '0°')}
                {renderField('Dist to Subject', 'distanceToSubject', '14 ft')}
                {renderField('Rig Type', 'rigType', 'Steadicam')}
              </View>
              {renderField('LUT / Color Pipeline', 'lutApplied', 'LogC4 -> ShowLUT')}
            </View>
          </>
        ) : (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Attach Reference Photo / 3DGS Video</Text>
              <Text style={styles.presetLabel}>Tag for Next Capture</Text>
              <View style={styles.tagWrap}>
                {MEDIA_TAGS.map((t) => (
                  <Pressable
                    key={t}
                    onPress={() => setSelectedTag(t)}
                    style={[
                      styles.presetChip,
                      selectedTag === t && styles.presetChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.presetChipText,
                        selectedTag === t && styles.presetChipTextActive,
                      ]}
                    >
                      {t}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View style={styles.mediaBtnRow}>
                <Pressable
                  onPress={() => handlePickMedia('camera')}
                  style={styles.mediaActionBtn}
                >
                  <Ionicons name="camera" size={18} color="#0B0E14" />
                  <Text style={styles.mediaActionText}>Take Photo / Video</Text>
                </Pressable>
                <Pressable
                  onPress={() => handlePickMedia('library')}
                  style={styles.mediaSecondaryBtn}
                >
                  <Ionicons name="images-outline" size={18} color={colors.accent} />
                  <Text style={styles.mediaSecondaryText}>From Library</Text>
                </Pressable>
              </View>

              {activeShot.media.length === 0 ? (
                <Text style={styles.emptyMediaText}>
                  No reference media attached yet. Capture slate, spheres, subject angles, or 3DGS sweeps.
                </Text>
              ) : (
                <View style={styles.mediaList}>
                  {activeShot.media.map((m) => (
                    <View key={m.id} style={styles.mediaItem}>
                      <Image source={{ uri: m.uri }} style={styles.mediaThumb} />
                      <View style={{ flex: 1, gap: 4 }}>
                        <View style={styles.rowBetween}>
                          <Badge
                            label={`${m.tag} • ${m.mediaType.toUpperCase()}`}
                            color={colors.info}
                            bgColor={colors.infoSoft}
                          />
                          <Pressable onPress={() => deleteMediaReference(m.id)}>
                            <Ionicons name="trash-outline" size={16} color={colors.textMuted} />
                          </Pressable>
                        </View>
                        <TextInput
                          style={styles.captionInput}
                          placeholder="Add caption (e.g. Front-left 45° orbit)..."
                          placeholderTextColor={colors.textMuted}
                          value={m.caption}
                          onChangeText={(txt) => updateMediaCaption(m.id, txt)}
                        />
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>On-Set Supervision Notes</Text>
              <TextInput
                style={styles.textArea}
                multiline
                numberOfLines={4}
                placeholder="Rigging notes, wind/lighting shifts, lens flare warnings..."
                placeholderTextColor={colors.textMuted}
                value={activeShot.notes}
                onChangeText={(txt) => updateShotNotes(txt, activeShot.postNotes)}
              />

              <Text style={[styles.cardTitle, { marginTop: 8 }]}>
                Post-Production Turnover Notes
              </Text>
              <TextInput
                style={styles.textArea}
                multiline
                numberOfLines={4}
                placeholder="Deliverables for comp, 3DGS, look-dev, clean plate instructions..."
                placeholderTextColor={colors.textMuted}
                value={activeShot.postNotes}
                onChangeText={(txt) => updateShotNotes(activeShot.notes, txt)}
              />
            </View>
          </>
        )}
      </ScrollView>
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
  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing.sm,
  },
  headerTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: '800' },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: colors.bg,
    borderRadius: radii.md,
    padding: 3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: radii.sm,
  },
  segmentBtnActive: { backgroundColor: colors.accent },
  segmentText: { color: colors.textSecondary, fontSize: 13, fontWeight: '700' },
  segmentTextActive: { color: '#0B0E14' },
  scrollContent: { padding: spacing.lg, gap: spacing.md, paddingBottom: 40 },
  copyPrevBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.accentSoft,
    borderColor: colors.accent,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingVertical: 10,
  },
  copyPrevText: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  copyBanner: { color: colors.success, fontSize: 12, textAlign: 'center', fontWeight: '600' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  cardTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: '700' },
  grid2: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  fieldBox: { width: '48%', flexGrow: 1, gap: 4 },
  fieldLabel: { color: colors.textSecondary, fontSize: 11, fontWeight: '600' },
  fieldInput: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: colors.textPrimary,
    fontSize: 13,
  },
  presetLabel: { color: colors.textSecondary, fontSize: 11, fontWeight: '600' },
  presetRow: { flexDirection: 'row', marginBottom: 4 },
  tagWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  presetChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 6,
  },
  presetChipActive: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  presetChipText: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  presetChipTextActive: { color: colors.accent },
  mediaBtnRow: { flexDirection: 'row', gap: spacing.sm, marginTop: 4 },
  mediaActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.accent,
    paddingVertical: 11,
    borderRadius: radii.md,
  },
  mediaActionText: { color: '#0B0E14', fontSize: 13, fontWeight: '800' },
  mediaSecondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accent,
    paddingVertical: 11,
    borderRadius: radii.md,
  },
  mediaSecondaryText: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  emptyMediaText: { color: colors.textMuted, fontSize: 12, fontStyle: 'italic', marginTop: 4 },
  mediaList: { gap: spacing.sm, marginTop: 6 },
  mediaItem: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  mediaThumb: { width: 64, height: 64, borderRadius: radii.sm, backgroundColor: colors.bg },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  captionInput: {
    backgroundColor: colors.bg,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 6,
    color: colors.textPrimary,
    fontSize: 12,
  },
  textArea: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.md,
    color: colors.textPrimary,
    fontSize: 13,
    minHeight: 86,
    textAlignVertical: 'top',
  },
});
