import { Alert, Platform } from 'react-native';

type ConfirmOptions = {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
};

/** A confirmation that behaves consistently on web and native. */
export function confirmAction({
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
}: ConfirmOptions): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(window.confirm([title, message].filter(Boolean).join('\n\n')));
  }

  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: cancelLabel, style: 'cancel', onPress: () => resolve(false) },
      {
        text: confirmLabel,
        style: destructive ? 'destructive' : 'default',
        onPress: () => resolve(true),
      },
    ], { cancelable: true, onDismiss: () => resolve(false) });
  });
}

export function showMessage(title: string, message?: string): void {
  if (Platform.OS === 'web') {
    window.alert([title, message].filter(Boolean).join('\n\n'));
    return;
  }
  Alert.alert(title, message);
}

export type ActionOption = { key: string; label: string; destructive?: boolean };

/** A little action sheet (native) / numbered prompt (web) that returns the
 *  chosen option key, or null if dismissed. */
export function chooseAction(title: string, options: ActionOption[]): Promise<string | null> {
  if (Platform.OS === 'web') {
    const list = options.map((o, i) => `${i + 1}. ${o.label}`).join('\n');
    const raw = window.prompt(`${title}\n${list}\n\nEnter a number:`);
    const idx = raw ? parseInt(raw, 10) - 1 : -1;
    return Promise.resolve(options[idx]?.key ?? null);
  }

  return new Promise((resolve) => {
    Alert.alert(
      title,
      undefined,
      [
        ...options.map((o) => ({
          text: o.label,
          style: (o.destructive ? 'destructive' : 'default') as 'destructive' | 'default',
          onPress: () => resolve(o.key),
        })),
        { text: 'Cancel', style: 'cancel' as const, onPress: () => resolve(null) },
      ],
      { cancelable: true, onDismiss: () => resolve(null) }
    );
  });
}

export type PhotoSource = 'camera' | 'library';

/** Browsers use their file picker; native devices get the platform action sheet. */
export function choosePhotoSource(): Promise<PhotoSource | null> {
  if (Platform.OS === 'web') return Promise.resolve('library');

  return new Promise((resolve) => {
    Alert.alert('Profile photo', undefined, [
      { text: 'Take photo', onPress: () => resolve('camera') },
      { text: 'Choose from library', onPress: () => resolve('library') },
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(null) },
    ], { cancelable: true, onDismiss: () => resolve(null) });
  });
}
