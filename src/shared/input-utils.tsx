import { getSelectedText, Clipboard, showToast, Toast, Form, ActionPanel, Action } from '@raycast/api';
import { useState } from 'react';

export async function getInput(): Promise<string | null> {
  try {
    const selectedText = await getSelectedText();
    if (selectedText) return selectedText;
  } catch {
    // No selection in frontmost app
  }

  try {
    const clipboardText = await Clipboard.readText();
    if (clipboardText) return clipboardText;
  } catch {
    // No clipboard access
  }

  return null;
}

export async function withErrorToast<T>(fn: () => Promise<T>): Promise<T | undefined> {
  try {
    return await fn();
  } catch (error) {
    await showToast({
      style: Toast.Style.Failure,
      title: 'Error',
      message: error instanceof Error ? error.message : String(error),
    });
    return undefined;
  }
}

export function InputForm(props: {
  toolName: string;
  defaultValue: string;
  placeholder?: string;
  onSubmit: (input: string) => void;
}) {
  const [value, setValue] = useState(props.defaultValue);

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title={`Process with ${props.toolName}`}
            onSubmit={() => props.onSubmit(value)}
          />
        </ActionPanel>
      }
    >
      <Form.TextArea
        id="input"
        title="Input"
        placeholder={props.placeholder || 'Paste or type your input here...'}
        value={value}
        onChange={setValue}
      />
    </Form>
  );
}
