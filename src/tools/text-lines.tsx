import { Form, ActionPanel, Action, Detail, useNavigation, showToast, Toast } from '@raycast/api';
import { useState } from 'react';
import { CopyAction, PasteAction, markdownCodeBlock } from '../shared/output-utils';

const OPERATIONS = [
  { value: 'sort', title: '排序 (字典序 A→Z)' },
  { value: 'dedup', title: '去重 (保留首次出现)' },
  { value: 'reverse', title: '反转顺序' },
  { value: 'shuffle', title: '随机打乱' },
  { value: 'trim', title: '清理空白 (去首尾空格 + 删除空行)' },
  { value: 'stats', title: '仅统计' },
];

interface LineResult {
  operation: string;
  input: string;
  output: string;
  inputLines: number;
  outputLines: number;
  words: number;
  chars: number;
}

function processLines(text: string, operation: string): LineResult {
  const lines = text.split('\n');
  let processed: string[];

  switch (operation) {
    case 'sort':
      processed = [...lines].sort((a, b) => a.localeCompare(b, 'zh'));
      break;
    case 'dedup': {
      const seen = new Set<string>();
      processed = lines.filter((line) => {
        if (seen.has(line)) return false;
        seen.add(line);
        return true;
      });
      break;
    }
    case 'reverse':
      processed = [...lines].reverse();
      break;
    case 'shuffle':
      processed = [...lines];
      for (let i = processed.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [processed[i], processed[j]] = [processed[j], processed[i]];
      }
      break;
    case 'trim':
      processed = lines.map((l) => l.trim()).filter((l) => l.length > 0);
      break;
    case 'stats':
      processed = lines;
      break;
    default:
      processed = lines;
  }

  const output = processed.join('\n');
  const totalWords = output ? output.split(/\s+/).filter(Boolean).length : 0;

  return {
    operation,
    input: text,
    output,
    inputLines: lines.length,
    outputLines: processed.length,
    words: totalWords,
    chars: output.length,
  };
}

interface TextLinesProps {
  input?: string;
}

export default function TextLines({ input }: TextLinesProps) {
  const { push } = useNavigation();
  const [value, setValue] = useState(input || '');
  const [operation, setOperation] = useState('sort');

  function handleSubmit() {
    if (!value) {
      showToast({ style: Toast.Style.Failure, title: '请输入文本' });
      return;
    }
    const result = processLines(value, operation);
    push(<TextLinesResult result={result} />);
  }

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm title="处理" onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextArea
        id="input"
        title="输入文本"
        placeholder="输入多行文本..."
        value={value}
        onChange={setValue}
      />
      <Form.Dropdown id="operation" title="操作" value={operation} onChange={setOperation}>
        {OPERATIONS.map((op) => (
          <Form.Dropdown.Item key={op.value} value={op.value} title={op.title} />
        ))}
      </Form.Dropdown>
    </Form>
  );
}

function TextLinesResult({ result }: { result: LineResult }) {
  const opTitle = OPERATIONS.find((o) => o.value === result.operation)?.title || result.operation;

  return (
    <Detail
      markdown={[
        `# 文本行处理`,
        '',
        `**操作:** ${opTitle}`,
        '',
        result.operation === 'stats'
          ? [
              '## 统计结果',
              '',
              `| 指标 | 数值 |`,
              `|------|------|`,
              `| 行数 | ${result.inputLines} |`,
              `| 词数 | ${result.words} |`,
              `| 字符数 | ${result.chars} |`,
            ].join('\n')
          : [
              `**输入:** ${result.inputLines} 行 → **输出:** ${result.outputLines} 行 | ${result.chars} 字符`,
              '',
              '## 结果',
              result.output ? markdownCodeBlock(result.output) : '(空)',
            ].join('\n'),
      ].join('\n')}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label title="操作" text={opTitle} />
          <Detail.Metadata.Label title="输入行数" text={String(result.inputLines)} />
          <Detail.Metadata.Label title="输出行数" text={String(result.outputLines)} />
          <Detail.Metadata.Label title="字符数" text={String(result.chars)} />
        </Detail.Metadata>
      }
      actions={
        <ActionPanel>
          <CopyAction content={result.output} title="复制结果" />
          <PasteAction content={result.output} />
        </ActionPanel>
      }
    />
  );
}
