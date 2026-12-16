import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useVfxStore } from '../context/VfxStoreContext';
import { FormModal } from './FormModal';
import { colors, radii, spacing } from '../theme/colors';

interface JoinCodeModalProps {
  visible: boolean;
  onClose: () => void;
  onJoined?: () => void;
}

export const JoinCodeModal: React.FC<JoinCodeModalProps> = ({
  visible,
  onClose,
  onJoined,
}) => {
  const { firebaseConfigured, user, signInGoogle, joinByShareCode } = useVfxStore();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleJoin = async () => {
    setBusy(true);
    setError(null);
    try {
      await joinByShareCode(code);
      setCode('');
      onClose();
      onJoined?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join project.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormModal visible={visible} title="Join Shared Project" onClose={onClose}>
      {!firebaseConfigured ? (
        <Text style={styles.infoText}>
          Firebase Web Config is not set yet. Add it in `src/config/firebaseConfig.ts` to join shared projects.
        </Text>
      ) : !user ? (
        <View style={styles.box}>
          <Text style={styles.infoText}>
            Sign in with your Google (Gmail) account first to join a shared project.
          </Text>
          <Pressable onPress={signInGoogle} style={styles.primaryBtn}>
            <Ionicons name="logo-google" size={16} color="#0B0E14" />
            <Text style={styles.primaryBtnText}>Sign in with Google</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.box}>
          <Text style={styles.label}>Enter Share Code</Text>
          <TextInput
            style={styles.codeInput}
            placeholder="VFX-7K9P-2M"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="characters"
            autoCorrect={false}
            value={code}
            onChangeText={setCode}
          />
          {error && <Text style={styles.errorText}>{error}</Text>}
          <Pressable
            onPress={handleJoin}
            disabled={busy || !code.trim()}
            style={[styles.primaryBtn, (!code.trim() || busy) && { opacity: 0.6 }]}
          >
            <Ionicons name="enter-outline" size={18} color="#0B0E14" />
            <Text style={styles.primaryBtnText}>
              {busy ? 'Joining...' : 'Join Synced Project'}
            </Text>
          </Pressable>
        </View>
      )}
    </FormModal>
  );
};

const styles = StyleSheet.create({
  box: { gap: spacing.md },
  label: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' },
  infoText: { color: colors.textSecondary, fontSize: 13, lineHeight: 19 },
  codeInput: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    color: colors.textPrimary,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 2,
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  errorText: { color: colors.danger, fontSize: 12, fontWeight: '600', textAlign: 'center' },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.accent,
    paddingVertical: 13,
    borderRadius: radii.md,
  },
  primaryBtnText: { color: '#0B0E14', fontSize: 15, fontWeight: '800' },
});
