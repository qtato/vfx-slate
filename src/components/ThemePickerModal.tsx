import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { ACCENT_SWATCHES, VIBE_ORDER, VIBE_THEMES } from '../theme/themes';
import { FormModal } from './FormModal';
import { spacing } from '../theme/colors';

interface ThemePickerModalProps {
  visible: boolean;
  onClose: () => void;
}

export const ThemePickerModal: React.FC<ThemePickerModalProps> = ({ visible, onClose }) => {
  const { vibe, accentId, theme, setVibe, setAccentId } = useTheme();

  return (
    <FormModal visible={visible} title="UI Vibe & Colors" onClose={onClose}>
      <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>UI VIBE</Text>
      <View style={styles.vibeList}>
        {VIBE_ORDER.map((id) => {
          const item = VIBE_THEMES[id];
          const active = vibe === id;
          return (
            <Pressable
              key={id}
              onPress={() => setVibe(id)}
              style={[
                styles.vibeCard,
                {
                  backgroundColor: item.surface,
                  borderColor: active ? theme.accent : item.border,
                  borderRadius: item.cardRadius,
                  borderWidth: active ? 2 : 1,
                },
              ]}
            >
              <View style={[styles.previewDots, { backgroundColor: item.bg }]}>
                <View style={[styles.dot, { backgroundColor: item.accent }]} />
                <View style={[styles.dot, { backgroundColor: item.textPrimary }]} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.vibeTitle, { color: item.textPrimary }]}>
                  {item.label}
                </Text>
                <Text style={[styles.vibeTagline, { color: item.textSecondary }]}>
                  {item.tagline}
                </Text>
              </View>
              {active && <Ionicons name="checkmark-circle" size={20} color={theme.accent} />}
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.sectionLabel, { color: theme.textSecondary, marginTop: 6 }]}>
        ACCENT COLOR
      </Text>
      <View style={styles.swatchRow}>
        {ACCENT_SWATCHES.map((sw) => {
          const active = accentId === sw.id;
          const displayHex = sw.hex || VIBE_THEMES[vibe].accent;
          return (
            <Pressable
              key={sw.id}
              onPress={() => setAccentId(sw.id)}
              style={[
                styles.swatchWrap,
                {
                  borderColor: active ? theme.textPrimary : 'transparent',
                },
              ]}
            >
              <View style={[styles.swatchCircle, { backgroundColor: displayHex }]} />
              <Text style={[styles.swatchLabel, { color: theme.textSecondary }]}>
                {sw.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </FormModal>
  );
};

const styles = StyleSheet.create({
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  vibeList: { gap: spacing.sm },
  vibeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
  },
  previewDots: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 4,
  },
  dot: { width: 10, height: 10, borderRadius: 999 },
  vibeTitle: { fontSize: 15, fontWeight: '700' },
  vibeTagline: { fontSize: 12, marginTop: 2 },
  swatchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  swatchWrap: {
    alignItems: 'center',
    gap: 4,
    padding: 4,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  swatchCircle: {
    width: 28,
    height: 28,
    borderRadius: 999,
  },
  swatchLabel: { fontSize: 10, fontWeight: '600' },
});
