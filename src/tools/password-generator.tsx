import { Form, ActionPanel, Action, Detail, useNavigation, showToast, Toast } from '@raycast/api';
import { randomInt } from 'crypto';
import { useState } from 'react';
import { CopyAction, PasteAction, markdownCodeBlock } from '../shared/output-utils';

const CHAR_SETS: Record<string, { label: string; chars: string }> = {
  uppercase: { label: '大写字母 (A-Z)', chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' },
  lowercase: { label: '小写字母 (a-z)', chars: 'abcdefghijklmnopqrstuvwxyz' },
  digits: { label: '数字 (0-9)', chars: '0123456789' },
  symbols: { label: '特殊符号 (!@#$%^&*)', chars: '!@#$%^&*()_+-=[]{}|;:,.<>?' },
};

const AMBIGUOUS_CHARS = new Set(['0', 'O', 'I', 'l', '1']);

function generatePassword(
  length: number,
  selectedSets: string[],
  excludeAmbiguous: boolean,
): string {
  let pool = selectedSets.map((s) => CHAR_SETS[s].chars).join('');
  if (excludeAmbiguous) {
    pool = [...pool].filter((c) => !AMBIGUOUS_CHARS.has(c)).join('');
  }
  if (!pool) return '';

  const chars: string[] = [];
  for (let i = 0; i < length; i++) {
    chars.push(pool[randomInt(0, pool.length)]);
  }
  return chars.join('');
}

function assessStrength(length: number, charsetSize: number): { label: string; color: string } {
  const entropy = length * Math.log2(charsetSize);
  if (entropy >= 80) return { label: '很强', color: 'green' };
  if (entropy >= 60) return { label: '强', color: 'green' };
  if (entropy >= 40) return { label: '中等', color: 'yellow' };
  return { label: '弱', color: 'red' };
}

interface PasswordGeneratorProps {
  input?: string;
}

export default function PasswordGenerator({ input: _input }: PasswordGeneratorProps) {
  const { push } = useNavigation();
  const [length, setLength] = useState('16');
  const [selectedSets, setSelectedSets] = useState<string[]>([
    'uppercase',
    'lowercase',
    'digits',
    'symbols',
  ]);
  const [excludeAmbiguous, setExcludeAmbiguous] = useState(false);
  const [count, setCount] = useState('1');

  function toggleSet(setId: string) {
    setSelectedSets((prev) =>
      prev.includes(setId) ? prev.filter((s) => s !== setId) : [...prev, setId],
    );
  }

  function handleSubmit() {
    const n = parseInt(length, 10);
    if (isNaN(n) || n < 1 || n > 128) {
      showToast({ style: Toast.Style.Failure, title: '长度需在 1-128 之间' });
      return;
    }
    const c = parseInt(count, 10);
    if (isNaN(c) || c < 1 || c > 20) {
      showToast({ style: Toast.Style.Failure, title: '数量需在 1-20 之间' });
      return;
    }
    if (selectedSets.length === 0) {
      showToast({ style: Toast.Style.Failure, title: '至少选择一种字符集' });
      return;
    }

    const passwords = Array.from({ length: c }, () =>
      generatePassword(n, selectedSets, excludeAmbiguous),
    );
    let pool = selectedSets.map((s) => CHAR_SETS[s].chars).join('');
    if (excludeAmbiguous) {
      pool = [...pool].filter((ch) => !AMBIGUOUS_CHARS.has(ch)).join('');
    }
    const strength = assessStrength(n, new Set(pool).size);
    push(<PasswordResult passwords={passwords} strength={strength} length={n} />);
  }

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm title="生成密码" onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextField
        id="length"
        title="密码长度"
        placeholder="8-128"
        value={length}
        onChange={setLength}
      />
      <Form.Separator />
      <Form.Description text="" />
      <Form.Checkbox
        id="charset-uppercase"
        label={CHAR_SETS.uppercase.label}
        value={selectedSets.includes('uppercase')}
        onChange={() => toggleSet('uppercase')}
      />
      <Form.Checkbox
        id="charset-lowercase"
        label={CHAR_SETS.lowercase.label}
        value={selectedSets.includes('lowercase')}
        onChange={() => toggleSet('lowercase')}
      />
      <Form.Checkbox
        id="charset-digits"
        label={CHAR_SETS.digits.label}
        value={selectedSets.includes('digits')}
        onChange={() => toggleSet('digits')}
      />
      <Form.Checkbox
        id="charset-symbols"
        label={CHAR_SETS.symbols.label}
        value={selectedSets.includes('symbols')}
        onChange={() => toggleSet('symbols')}
      />
      <Form.Separator />
      <Form.Checkbox
        id="excludeAmbiguous"
        label="排除易混淆字符 (0 O I l 1)"
        value={excludeAmbiguous}
        onChange={setExcludeAmbiguous}
      />
      <Form.TextField
        id="count"
        title="生成数量"
        placeholder="1-20"
        value={count}
        onChange={setCount}
      />
    </Form>
  );
}

function PasswordResult({
  passwords,
  strength,
  length,
}: {
  passwords: string[];
  strength: { label: string; color: string };
  length: number;
}) {
  const text = passwords.join('\n');
  const markdown = [
    `# 密码生成结果`,
    ``,
    `${passwords.length > 1 ? markdownCodeBlock(text) : `## ${passwords[0]}`}`,
    ``,
    `长度: **${length}** | 强度: **${strength.label}** | 数量: **${passwords.length}**`,
  ].join('\n');

  return (
    <Detail
      markdown={markdown}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label title="强度" text={strength.label} />
          <Detail.Metadata.Label title="长度" text={String(length)} />
          <Detail.Metadata.Label title="数量" text={String(passwords.length)} />
        </Detail.Metadata>
      }
      actions={
        <ActionPanel>
          <CopyAction content={text} title="复制全部密码" />
          {passwords.length > 1 && <CopyAction content={passwords[0]} title="复制第一个密码" />}
          <PasteAction content={passwords[0]} />
        </ActionPanel>
      }
    />
  );
}
