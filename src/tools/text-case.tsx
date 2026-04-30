import { Form, ActionPanel, Action, Detail, useNavigation, showToast, Toast } from '@raycast/api';
import { useState } from 'react';
import { CopyAction, PasteAction, markdownCodeBlock } from '../shared/output-utils';

const CASES = [
  { value: 'upper', title: '大写 (UPPERCASE)' },
  { value: 'lower', title: '小写 (lowercase)' },
  { value: 'title', title: '首字母大写 (Title Case)' },
  { value: 'camel', title: '驼峰 (camelCase)' },
  { value: 'pascal', title: '帕斯卡 (PascalCase)' },
  { value: 'snake', title: '蛇形 (snake_case)' },
  { value: 'kebab', title: '短横线 (kebab-case)' },
];

interface TextCaseProps {
  input?: string;
}

export default function TextCase({ input }: TextCaseProps) {
  const { push } = useNavigation();
  const [value, setValue] = useState(input || '');
  const [targetCase, setTargetCase] = useState('upper');

  function handleSubmit() {
    if (!value.trim()) {
      showToast({ style: Toast.Style.Failure, title: '请输入文本' });
      return;
    }
    const result = convertCase(value, targetCase);
    push(<TextCaseResult result={result} />);
  }

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm title="转换" onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextArea
        id="input"
        title="输入文本"
        placeholder="输入要转换的文本..."
        value={value}
        onChange={setValue}
      />
      <Form.Dropdown id="targetCase" title="目标格式" value={targetCase} onChange={setTargetCase}>
        {CASES.map((c) => (
          <Form.Dropdown.Item key={c.value} value={c.value} title={c.title} />
        ))}
      </Form.Dropdown>
    </Form>
  );
}

function TextCaseResult({ result }: { result: { target: string; output: string; original: string } }) {
  return (
    <Detail
      markdown={[
        `# 文本大小写转换`,
        '',
        `**格式:** ${CASES.find((c) => c.value === result.target)?.title}`,
        `**原文:** ${result.original.length} 字符`,
        '',
        '## 结果',
        markdownCodeBlock(result.output),
      ].join('\n')}
      actions={
        <ActionPanel>
          <CopyAction content={result.output} title="复制结果" />
          <PasteAction content={result.output} />
        </ActionPanel>
      }
    />
  );
}

function toWords(text: string): string[] {
  // Split on case boundaries and separators
  return text
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[-_]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function convertCase(input: string, target: string) {
  const words = toWords(input);

  switch (target) {
    case 'upper':
      return { target, output: input.toUpperCase(), original: input };
    case 'lower':
      return { target, output: input.toLowerCase(), original: input };
    case 'title':
      return {
        target,
        output: words.map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' '),
        original: input,
      };
    case 'camel':
      return {
        target,
        output: words
          .map((w, i) => (i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
          .join(''),
        original: input,
      };
    case 'pascal':
      return {
        target,
        output: words.map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(''),
        original: input,
      };
    case 'snake':
      return { target, output: words.map((w) => w.toLowerCase()).join('_'), original: input };
    case 'kebab':
      return { target, output: words.map((w) => w.toLowerCase()).join('-'), original: input };
    default:
      return { target, output: input, original: input };
  }
}
