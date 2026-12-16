import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { webData } from '../theme/webProps';
import { radii } from '../theme/colors';

interface ProgressBarProps {
  percent: number;
  color?: string;
  height?: number;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  percent,
  color,
  height = 6,
}) => {
  const { theme } = useTheme();
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <View
      style={[
        styles.track,
        { height, backgroundColor: theme.surfaceElevated },
      ]}
    >
      <View
        {...webData({ role: 'progress-fill' })}
        style={[
          styles.fill,
          { width: `${clamped}%`, backgroundColor: color || theme.accent },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  track: {
    width: '100%',
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radii.pill,
  },
});
