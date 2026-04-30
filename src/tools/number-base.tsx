import { Form, ActionPanel, Action, Detail, useNavigation, showToast, Toast } from '@raycast/api';
import { useState } from 'react';
import { CopyAction, markdownCodeBlock } from '../shared/output-utils';

const BASES = [
  { name: '二进制 (Binary)', value: 2, prefix: '0b' },
  { name: '八进制 (Octal)', value: 8, prefix: '0o' },
  { name: '十进制 (Decimal)', value: 10, prefix: '' },
  { name: '十六进制 (Hex)', value: 16, prefix: '0x' },
];

interface NumberBaseProps {
  input?: string;
}

export default function NumberBase({ input }: NumberBaseProps) {
  const { push } = useNavigation();
  const [value, setValue] = useState(input || '');
  const [fromBase, setFromBase] = useState('10');

  function handleSubmit() {
    if (!value.trim()) {
      showToast({ style: Toast.Style.Failure, title: '请输入数字' });
      return;
    }

    try {
      const num = parseInt(value.trim().replace(/^0[xob]/i, ''), parseInt(fromBase));
      if (isNaN(num)) throw new Error('无效数字');

      push(
        <NumberResult
          num={num}
          originalValue={value.trim()}
          fromBase={parseInt(fromBase)}
        />,
      );
    } catch (error) {
      showToast({
        style: Toast.Style.Failure,
        title: '转换失败',
        message: error instanceof Error ? error.message : '无效输入',
      });
    }
  }

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm title="转换" onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextField
        id="input"
        title="输入数字"
        placeholder="输入要转换的数字..."
        value={value}
        onChange={setValue}
      />
      <Form.Dropdown id="fromBase" title="输入进制" value={fromBase} onChange={setFromBase}>
        {BASES.map((b) => (
          <Form.Dropdown.Item key={String(b.value)} value={String(b.value)} title={b.name} />
        ))}
      </Form.Dropdown>
    </Form>
  );
}

function NumberResult({ num, originalValue, fromBase }: { num: number; originalValue: string; fromBase: number }) {
  const lines = [
    `# 进制转换结果`,
    '',
    `**输入:** \`${originalValue}\` (${BASES.find((b) => b.value === fromBase)?.name})`,
    '',
    '| 进制 | 值 |',
    '|------|-----|',
    ...BASES.map((b) => `| ${b.name} | \`${b.prefix}${num.toString(b.value).toUpperCase()}\` |`),
  ].join('\n');

  const output = num.toString(10);

  return (
    <Detail
      markdown={lines}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label title="十进制值" text={output} />
          <Detail.Metadata.Label title="十六进制" text={`0x${num.toString(16).toUpperCase()}`} />
          <Detail.Metadata.Label title="二进制" text={`0b${num.toString(2)}`} />
        </Detail.Metadata>
      }
      actions={
        <ActionPanel>
          <CopyAction content={output} title="复制十进制" />
          <CopyAction content={num.toString(16).toUpperCase()} title="复制十六进制" />
          <CopyAction content={num.toString(2)} title="复制二进制" />
          <CopyAction content={num.toString(8)} title="复制八进制" />
        </ActionPanel>
      }
    />
  );
}
