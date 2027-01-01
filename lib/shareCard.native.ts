import type { RefObject } from 'react';
import type { View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';

export type ShareResult = 'shared' | 'unavailable' | 'error';

// Capture the referenced card view as a PNG and hand it to the OS share sheet
// (Instagram Stories, Messages, etc.). Native implementation.
export async function shareCardImage(ref: RefObject<View | null>): Promise<ShareResult> {
  try {
    if (!ref.current) return 'error';
    const uri = await captureRef(ref, { format: 'png', quality: 1, result: 'tmpfile' });
    if (!(await Sharing.isAvailableAsync())) return 'unavailable';
    await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Share your streak' });
    return 'shared';
  } catch {
    return 'error';
  }
}
