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

    const decoded = Buffer.from(text, 'base64').toString('utf8');
    await Clipboard.copy(decoded);
    await showHUD('Base64 decoded text copied');
  } catch (error) {
    await showToast({
      style: Toast.Style.Failure,
      title: 'Decoding failed',
      message: 'Invalid Base64 input',
    });
  }
}
