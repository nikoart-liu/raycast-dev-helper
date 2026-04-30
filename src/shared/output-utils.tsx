import {
  Action,
  Clipboard,
  showToast,
  Toast,
  Icon,
} from '@raycast/api';

export async function copyToClipboard(text: string, label: string): Promise<void> {
  await Clipboard.copy(text);
  await showToast({
    style: Toast.Style.Success,
    title: 'Copied',
    message: label,
  });
}

export async function pasteToApp(text: string): Promise<void> {
  await Clipboard.paste(text);
  await showToast({ style: Toast.Style.Success, title: 'Pasted' });
}

export function markdownCodeBlock(content: string, language?: string): string {
  return ['```' + (language || ''), content, '```'].join('\n');
}

export function CopyAction(props: { content: string; title?: string }) {
  return (
    <Action
      title={props.title || 'Copy Result'}
      icon={Icon.Clipboard}
      shortcut={{ modifiers: ['cmd'], key: 'return' }}
      onAction={() => copyToClipboard(props.content, props.title || 'Result copied')}
    />
  );
}

export function PasteAction(props: { content: string }) {
  return (
    <Action
      title="Paste Result"
      icon={Icon.Window}
      shortcut={{ modifiers: ['cmd', 'shift'], key: 'return' }}
      onAction={() => pasteToApp(props.content)}
    />
  );
}
