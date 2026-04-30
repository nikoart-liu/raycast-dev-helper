import { Form, ActionPanel, Action, Detail, useNavigation, showToast, Toast, Icon } from '@raycast/api';
import { useState } from 'react';
import { CopyAction, PasteAction, markdownCodeBlock } from '../shared/output-utils';

interface TimestampProps {
  input?: string;
}

export default function TimestampConverter({ input }: TimestampProps) {
  const { push } = useNavigation();
  const now = Math.floor(Date.now() / 1000);

  const [value, setValue] = useState(input || '');
  const [mode, setMode] = useState(autoDetectMode(value) ? 'ts-to-date' : 'date-to-ts');
  const [unit, setUnit] = useState('seconds');

  function handleSubmit() {
    if (!value.trim()) {
      showToast({ style: Toast.Style.Failure, title: 'Please enter a value' });
      return;
    }

    let result: { mode: string; input: string; output: string; details: string[] };
    try {
      result = convert(value.trim(), mode, unit);
    } catch (error) {
      showToast({
        style: Toast.Style.Failure,
        title: 'Conversion failed',
        message: error instanceof Error ? error.message : 'Invalid input',
      });
      return;
    }

    push(<TimestampResult result={result} />);
  }

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Convert" onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextField
        id="input"
        title="Input"
        placeholder={mode === 'ts-to-date' ? 'e.g. 1700000000' : 'e.g. 2024-01-01 or now'}
        value={value}
        onChange={(v) => {
          setValue(v);
          if (!v) return;
          const detected = autoDetectMode(v);
          setMode(detected ? 'ts-to-date' : 'date-to-ts');
        }}
      />
      <Form.Dropdown id="mode" title="Direction" value={mode} onChange={setMode}>
        <Form.Dropdown.Item value="ts-to-date" title="Timestamp → Date" />
        <Form.Dropdown.Item value="date-to-ts" title="Date → Timestamp" />
      </Form.Dropdown>
      {mode === 'ts-to-date' && (
        <Form.Dropdown id="unit" title="Timestamp Unit" value={unit} onChange={setUnit}>
          <Form.Dropdown.Item value="seconds" title="Seconds" />
          <Form.Dropdown.Item value="milliseconds" title="Milliseconds" />
        </Form.Dropdown>
      )}
      <Form.Description title="Quick Reference" text={`Current timestamp: ${now}`} />
    </Form>
  );
}

function TimestampResult({ result }: { result: ReturnType<typeof convert> }) {
  const lines = [result.output, '', '---', '', ...result.details.map((d) => `- ${d}`)];

  return (
    <Detail
      markdown={lines.join('\n')}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label title="Mode" text={result.mode} />
          <Detail.Metadata.Label title="Input" text={result.input} />
        </Detail.Metadata>
      }
      actions={
        <ActionPanel>
          <CopyAction content={result.output} title="Copy Result" />
          <PasteAction content={result.output} />
          <Action.CopyToClipboard
            title="Copy as Code Block"
            content={markdownCodeBlock(result.output)}
            shortcut={{ modifiers: ['cmd', 'shift'], key: 'c' }}
          />
        </ActionPanel>
      }
    />
  );
}

function autoDetectMode(input: string): boolean {
  return /^\d{9,13}$/.test(input.trim());
}

function convert(
  input: string,
  mode: string,
  unit: string,
): { mode: string; input: string; output: string; details: string[] } {
  if (mode === 'ts-to-date') {
    let ts = parseInt(input, 10);
    if (isNaN(ts)) throw new Error(`Invalid timestamp: ${input}`);
    if (unit === 'seconds') ts *= 1000;
    const date = new Date(ts);
    if (isNaN(date.getTime())) throw new Error(`Invalid timestamp: ${input}`);

    const iso = date.toISOString();
    const locale = date.toLocaleString('zh-CN', { timeZoneName: 'short' });
    const utc = date.toUTCString();
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

    const now = Date.now();
    const diff = now - date.getTime();
    const diffSec = Math.abs(Math.floor(diff / 1000));
    let relative: string;
    if (diff > 0) {
      relative = formatRelative(diffSec) + ' ago';
    } else {
      relative = 'in ' + formatRelative(diffSec);
    }

    return {
      mode: 'Timestamp → Date',
      input: `${input} (${unit})`,
      output: iso,
      details: [
        `**ISO 8601:** ${iso}`,
        `**Local:** ${locale}`,
        `**UTC:** ${utc}`,
        `**Timezone:** ${timezone}`,
        `**Relative:** ${relative}`,
        `**Day of Week:** ${date.toLocaleDateString('en-US', { weekday: 'long' })}`,
        `**Unix (seconds):** ${Math.floor(date.getTime() / 1000)}`,
        `**Unix (milliseconds):** ${date.getTime()}`,
      ],
    };
  } else {
    let date: Date;
    if (input.toLowerCase() === 'now') {
      date = new Date();
    } else {
      date = new Date(input);
      if (isNaN(date.getTime())) throw new Error(`Invalid date string: ${input}`);
    }

    const sec = Math.floor(date.getTime() / 1000);
    const ms = date.getTime();

    return {
      mode: 'Date → Timestamp',
      input: input,
      output: String(sec),
      details: [
        `**Seconds:** ${sec}`,
        `**Milliseconds:** ${ms}`,
        `**ISO 8601:** ${date.toISOString()}`,
        `**Local:** ${date.toLocaleString('zh-CN', { timeZoneName: 'short' })}`,
      ],
    };
  }
}

function formatRelative(totalSec: number): string {
  if (totalSec < 60) return `${totalSec}s`;
  if (totalSec < 3600) return `${Math.floor(totalSec / 60)}m`;
  if (totalSec < 86400) return `${Math.floor(totalSec / 3600)}h`;
  if (totalSec < 2592000) return `${Math.floor(totalSec / 86400)}d`;
  return `${Math.floor(totalSec / 2592000)}mo`;
}
