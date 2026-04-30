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

    const parsed = JSON.parse(text);
    const formatted = JSON.stringify(parsed, null, 2);
    await Clipboard.paste(formatted);
    await showHUD('JSON formatted and pasted');
  } catch (error) {
    await showToast({
      style: Toast.Style.Failure,
      title: 'Invalid JSON',
      message: error instanceof Error ? error.message : String(error),
    });
  }
}
