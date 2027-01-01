import type { RefObject } from 'react';
import type { View } from 'react-native';

export type ShareResult = 'shared' | 'unavailable' | 'error';

// Web has no native share-sheet image capture here; the feature is native-only,
// so this stub keeps the web bundle from pulling in view-shot's web deps.
export async function shareCardImage(_ref: RefObject<View | null>): Promise<ShareResult> {
  return 'unavailable';
}
