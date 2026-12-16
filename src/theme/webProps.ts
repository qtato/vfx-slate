import { Platform } from 'react-native';

export function webData(dataSet: Record<string, string>): Record<string, unknown> {
  return Platform.OS === 'web' ? { dataSet } : {};
}
