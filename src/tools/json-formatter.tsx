import { Form, ActionPanel, Action, Detail, useNavigation, showToast, Toast } from '@raycast/api';
import { useState } from 'react';
import { CopyAction, PasteAction, markdownCodeBlock } from '../shared/output-utils';

interface JsonFormatterProps {
  input?: string;
}

export default function JsonFormatter({ input }: JsonFormatterProps) {
  const { push } = useNavigation();
  const [value, setValue] = useState(input || '');
  const [mode, setMode] = useState('prettify');
  const [indent, setIndent] = useState('2');

  function handleSubmit() {
    if (!value.trim()) {
      showToast({ style: Toast.Style.Failure, title: 'Please enter JSON text' });
      return;
    }

    let result: ReturnType<typeof formatJson>;
    try {
      result = formatJson(value, mode, indent);
    } catch (error) {
      showToast({
        style: Toast.Style.Failure,
        title: 'Processing failed',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
      return;
    }

    push(<JsonResult result={result} />);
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
        title="JSON Input"
        placeholder={'{"key": "value"}'}
        value={value}
        onChange={setValue}
      />
      <Form.Dropdown id="mode" title="Action" value={mode} onChange={setMode}>
        <Form.Dropdown.Item value="prettify" title="Prettify" />
        <Form.Dropdown.Item value="minify" title="Minify" />
        <Form.Dropdown.Item value="validate" title="Validate" />
      </Form.Dropdown>
      {mode === 'prettify' && (
        <Form.Dropdown id="indent" title="Indentation" value={indent} onChange={setIndent}>
          <Form.Dropdown.Item value="2" title="2 Spaces" />
          <Form.Dropdown.Item value="4" title="4 Spaces" />
          <Form.Dropdown.Item value="tab" title="Tab" />
        </Form.Dropdown>
      )}
    </Form>
  );
}

function JsonResult({ result }: { result: ReturnType<typeof formatJson> }) {
  const markdown =
    result.mode === 'Validate'
      ? `# ${result.output}\n\n${result.details.map((d) => `- ${d}`).join('\n')}`
      : [
          `# Result`,
          '',
          `**Mode:** ${result.mode} | **Size:** ${result.details[0]} → ${result.details[1]} (${result.details[2]})`,
          '',
          markdownCodeBlock(result.output, 'json'),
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
            content={markdownCodeBlock(result.output, 'json')}
            shortcut={{ modifiers: ['cmd', 'shift'], key: 'c' }}
          />
        </ActionPanel>
      }
    />
  );
}

function formatJson(
  input: string,
  mode: string,
  indent: string,
): { mode: string; output: string; details: string[] } {
  if (mode === 'validate') {
    try {
      JSON.parse(input);
      return {
        mode: 'Validate',
        output: '✅ Valid JSON',
        details: ['The input is valid JSON.', `Original size: ${input.length} characters`],
      };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      return {
        mode: 'Validate',
        output: '❌ Invalid JSON',
        details: [`Error: ${msg}`],
      };
    }
  }

  const parsed = JSON.parse(input);
  const indentSize = indent === 'tab' ? '\t' : parseInt(indent, 10);

  const output =
    mode === 'prettify'
      ? JSON.stringify(parsed, null, indentSize)
      : JSON.stringify(parsed);

  const originalSize = String(input.length);
  const resultSize = String(output.length);
  const delta = output.length - input.length;
  const deltaStr = delta > 0 ? `+${delta}` : String(delta);

  return {
    mode: mode === 'prettify' ? 'Prettify' : 'Minify',
    output,
    details: [originalSize, resultSize, deltaStr],
  };
}
