import { Form, ActionPanel, Action, Detail, useNavigation, showToast, Toast } from '@raycast/api';
import { useState } from 'react';
import { CopyAction, PasteAction, markdownCodeBlock } from '../shared/output-utils';

interface Base64Props {
  input?: string;
}

export default function Base64Tool({ input }: Base64Props) {
  const { push } = useNavigation();
  const [value, setValue] = useState(input || '');
  const [direction, setDirection] = useState('encode');

  function handleSubmit() {
    if (!value.trim()) {
      showToast({ style: Toast.Style.Failure, title: 'Please enter text' });
      return;
    }

    let result: { direction: string; input: string; output: string };
    try {
      result = processBase64(value, direction);
    } catch (error) {
      showToast({
        style: Toast.Style.Failure,
        title: direction === 'encode' ? 'Encoding failed' : 'Decoding failed',
        message: error instanceof Error ? error.message : 'Invalid input',
      });
      return;
    }

    push(<Base64Result result={result} onSwitch={() => handleSwitch()} />);
  }

  function handleSwitch() {
    const newDir = direction === 'encode' ? 'decode' : 'encode';
    setDirection(newDir);
    showToast({ style: Toast.Style.Animated, title: `Switched to ${newDir === 'encode' ? 'Encode' : 'Decode'}` });
  }

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Process" onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextArea
        id="input"
        title="Input"
        placeholder={direction === 'encode' ? 'Enter text to encode...' : 'Enter Base64 to decode...'}
        value={value}
        onChange={setValue}
      />
      <Form.Dropdown id="direction" title="Direction" value={direction} onChange={setDirection}>
        <Form.Dropdown.Item value="encode" title="Encode" />
        <Form.Dropdown.Item value="decode" title="Decode" />
      </Form.Dropdown>
    </Form>
  );
}

function Base64Result({
  result,
  onSwitch,
}: {
  result: { direction: string; input: string; output: string };
  onSwitch: () => void;
}) {
  const markdown = [
    `# ${result.direction}`,
    '',
    `**Input size:** ${result.input.length} characters → **Output size:** ${result.output.length} characters`,
    '',
    '## Result',
    markdownCodeBlock(result.output),
  ].join('\n');

  return (
    <Detail
      markdown={markdown}
      actions={
        <ActionPanel>
          <CopyAction content={result.output} title="Copy Result" />
          <PasteAction content={result.output} />
          <Action.CopyToClipboard
            title="Copy as Code Block"
            content={markdownCodeBlock(result.output)}
            shortcut={{ modifiers: ['cmd', 'shift'], key: 'c' }}
          />
          <Action
            title={`Switch to ${result.direction === 'Encode' ? 'Decode' : 'Encode'}`}
            shortcut={{ modifiers: ['cmd'], key: 's' }}
            onAction={onSwitch}
          />
        </ActionPanel>
      }
    />
  );
}

function processBase64(
  input: string,
  direction: string,
): { direction: string; input: string; output: string } {
  if (direction === 'encode') {
    return {
      direction: 'Encode',
      input,
      output: Buffer.from(input, 'utf8').toString('base64'),
    };
  } else {
    const decoded = Buffer.from(input, 'base64').toString('utf8');
    return {
      direction: 'Decode',
      input,
      output: decoded,
    };
  }
}
