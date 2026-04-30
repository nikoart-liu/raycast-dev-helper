import { showHUD, showToast, Toast, getSelectedText, Clipboard } from '@raycast/api';

export default async function Command() {
  try {
    let text: string;
    try {
      text = await getSelectedText();
    } catch {
      const clipboard = await Clipboard.readText();
      if (!clipboard) {
        await showToast({ style: Toast.Style.Failure, title: 'No text selected or in clipboard' });
        return;
      }
      text = clipboard;
    }

    const encoded = Buffer.from(text, 'utf8').toString('base64');
    await Clipboard.copy(encoded);
    await showHUD('Base64 encoded text copied');
  } catch (error) {
    await showToast({
      style: Toast.Style.Failure,
      title: 'Encoding failed',
      message: error instanceof Error ? error.message : String(error),
    });
  }
}
