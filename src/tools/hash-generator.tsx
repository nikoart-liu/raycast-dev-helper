import { Form, ActionPanel, Action, Detail, useNavigation, showToast, Toast } from '@raycast/api';
import { createHash } from 'crypto';
import { useState } from 'react';
import { CopyAction, PasteAction, markdownCodeBlock } from '../shared/output-utils';

const ALGORITHMS: { value: string; title: string }[] = [
  { value: 'md5', title: 'MD5' },
  { value: 'sha1', title: 'SHA1' },
  { value: 'sha256', title: 'SHA256' },
  { value: 'sha512', title: 'SHA512' },
];

interface HashGeneratorProps {
  input?: string;
}

export default function HashGenerator({ input }: HashGeneratorProps) {
  const { push } = useNavigation();
  const [value, setValue] = useState(input || '');
  const [algorithm, setAlgorithm] = useState('sha256');

  function handleSubmit() {
    if (!value.trim()) {
      showToast({ style: Toast.Style.Failure, title: 'Please enter text to hash' });
      return;
    }

    try {
      const result = generateHash(value, algorithm);
      push(<HashResult result={result} algorithm={algorithm} />);
    } catch (error) {
      showToast({
        style: Toast.Style.Failure,
        title: 'Hash failed',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Generate Hash" onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextArea
        id="input"
        title="Text Input"
        placeholder="Enter text to hash..."
        value={value}
        onChange={setValue}
      />
      <Form.Dropdown id="algorithm" title="Algorithm" value={algorithm} onChange={setAlgorithm}>
        {ALGORITHMS.map((alg) => (
          <Form.Dropdown.Item key={alg.value} value={alg.value} title={alg.title} />
        ))}
      </Form.Dropdown>
    </Form>
  );
}

function HashResult({ result, algorithm }: { result: ReturnType<typeof generateHash>; algorithm: string }) {
  const markdown = [
    `# ${algorithm.toUpperCase()} Hash`,
    '',
    `**Input length:** ${result.inputLength} characters`,
    '',
    '## Hex',
    markdownCodeBlock(result.hex, 'plaintext'),
    ...(result.hex.toUpperCase() !== result.hex
      ? ['## Uppercase Hex', markdownCodeBlock(result.hex.toUpperCase(), 'plaintext')]
      : []),
    '## Base64',
    markdownCodeBlock(result.base64, 'plaintext'),
  ].join('\n');

  return (
    <Detail
      markdown={markdown}
      actions={
        <ActionPanel>
          <CopyAction content={result.hex} title="Copy Hex Hash" />
          <CopyAction content={result.hex.toUpperCase()} title="Copy Uppercase Hash" />
          <CopyAction content={result.base64} title="Copy Base64 Hash" />
          <PasteAction content={result.hex} />
        </ActionPanel>
      }
    />
  );
}

function generateHash(input: string, algorithm: string) {
  const hash = createHash(algorithm).update(input);
  const hex = hash.digest('hex');
  const base64 = Buffer.from(hex, 'hex').toString('base64');

  return {
    hex,
    base64,
    inputLength: input.length,
  };
}
