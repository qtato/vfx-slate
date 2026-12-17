import { Platform, useWindowDimensions } from 'react-native';

export function useIsDesktop(): boolean {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= 900;
}

export function useDesktopColumns(): number {
  const { width } = useWindowDimensions();
  if (Platform.OS !== 'web' || width < 900) return 1;
  return width >= 1380 ? 3 : 2;
}
