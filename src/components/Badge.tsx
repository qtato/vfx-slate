import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { radii } from '../theme/colors';

interface BadgeProps {
  label: string;
  color?: string;
  bgColor?: string;
}

export const Badge: React.FC<BadgeProps> = ({ label, color, bgColor }) => {
  const { theme } = useTheme();
  const fg = color || theme.textSecondary;
  const bg = bgColor || theme.surfaceElevated;
  return (
    <View style={[styles.badge, { backgroundColor: bg, borderColor: fg + '33' }]}>
      <Text
        style={[styles.text, { color: fg, fontFamily: theme.monoFont }]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
