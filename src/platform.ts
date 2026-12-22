import { Capacitor } from '@capacitor/core';

/** True inside the Android app, false in a normal browser. */
export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform();
}

/**
 * Hands a text file to the user.
 * Browser: normal download. Android app: writes it to the app's cache and opens the share sheet
 * (save to Files/Drive, send via Messenger/Gmail…). Returns false if the user cancelled sharing.
 */
export async function saveTextFile(filename: string, text: string, mime = 'application/json'): Promise<boolean> {
  if (!isNativeApp()) {
    const url = URL.createObjectURL(new Blob([text], { type: mime }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    return true;
  }
  // Loaded on demand so the browser build does not pull in native plugins it never uses.
  const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([
    import('@capacitor/filesystem'),
    import('@capacitor/share'),
  ]);
  const { uri } = await Filesystem.writeFile({ path: filename, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
  try {
    await Share.share({ title: filename, files: [uri] });
    return true;
  } catch (err) {
    // The share sheet rejects when the user dismisses it; that is not an error.
    console.info('[formiqo] Share dismissed', err);
    return false;
  }
}
