import { Form, ActionPanel, Action, Detail, useNavigation, showToast, Toast } from '@raycast/api';
import { useState } from 'react';

interface RegexProps {
  input?: string;
}

export default function RegexTester({ input }: RegexProps) {
  const { push } = useNavigation();
  const [pattern, setPattern] = useState('');
  const [flags, setFlags] = useState('g');
  const [testString, setTestString] = useState(input || '');

  function handleSubmit() {
    if (!pattern.trim()) {
      showToast({ style: Toast.Style.Failure, title: '请输入正则表达式' });
      return;
    }
    if (!testString) {
      showToast({ style: Toast.Style.Failure, title: '请输入测试文本' });
      return;
    }

    try {
      const result = testRegex(pattern, flags, testString);
      push(<RegexResult result={result} />);
    } catch (error) {
      showToast({
        style: Toast.Style.Failure,
        title: '正则表达式无效',
        message: error instanceof Error ? error.message : '语法错误',
      });
    }
  }

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm title="测试" onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextField
        id="pattern"
        title="正则表达式"
        placeholder="/pattern/"
        value={pattern}
        onChange={setPattern}
      />
      <Form.TextField
        id="flags"
        title="标志 (Flags)"
        placeholder="g, i, m, s, u, y"
        value={flags}
        onChange={setFlags}
      />
      <Form.TextArea
        id="testString"
        title="测试文本"
        placeholder="输入要匹配的文本..."
        value={testString}
        onChange={setTestString}
      />
    </Form>
  );
}

function RegexResult({ result }: { result: ReturnType<typeof testRegex> }) {
  const parts = ['# 正则测试结果', '', '**模式:** `/' + result.pattern + '/' + result.flags + '`', '**匹配数:** ' + result.matches.length, ''];

  if (result.matches.length === 0) {
    parts.push('无匹配');
  } else {
    parts.push('## 匹配列表', '');
    for (let i = 0; i < result.matches.length; i++) {
      const m = result.matches[i];
      parts.push('### 匹配 ' + (i + 1));
      parts.push('- **内容:** `' + m.match + '`');
      parts.push('- **位置:** ' + m.index + ' (行 ' + m.line + ':' + m.col + ')');
      if (m.groups.length > 0) {
        const groupParts = [];
        for (let gi = 0; gi < m.groups.length; gi++) {
          groupParts.push('`$' + (gi + 1) + '` = `' + m.groups[gi] + '`');
        }
        parts.push('- **捕获组:** ' + groupParts.join(', '));
      }
      parts.push('');
    }
  }

  return (
    <Detail
      markdown={parts.join('\n')}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.TagList title="标志">
            {result.flags.split('').map(function (f) {
              return <Detail.Metadata.TagList.Item key={f} text={f} />;
            })}
          </Detail.Metadata.TagList>
          <Detail.Metadata.Label title="匹配数" text={String(result.matches.length)} />
        </Detail.Metadata>
      }
      actions={
        <ActionPanel>
          <Action.CopyToClipboard
            title="复制所有匹配"
            content={result.matches.map(function (m) {
              return m.match;
            }).join('\n')}
          />
          <Action.CopyToClipboard title="复制匹配详情" content={JSON.stringify(result.matches, null, 2)} />
        </ActionPanel>
      }
    />
  );
}

function testRegex(
  pattern: string,
  flags: string,
  testString: string,
): {
  pattern: string;
  flags: string;
  matches: Array<{ match: string; index: number; line: number; col: number; groups: string[] }>;
} {
  const cleanFlags = flags.replace(/[^gimsuy]/g, '');
  const re = new RegExp(pattern, cleanFlags);
  const matches: Array<{ match: string; index: number; line: number; col: number; groups: string[] }> = [];

  const runMatch = function (str: string, lastIndex: number) {
    re.lastIndex = lastIndex;
    const m = re.exec(str);
    if (!m) return null;
    const lc = getLineCol(str, m.index);
    return { match: m[0], index: m.index, line: lc.line, col: lc.col, groups: Array.from(m).slice(1) };
  };

  if (cleanFlags.includes('g')) {
    let lastIdx = 0;
    let match = runMatch(testString, lastIdx);
    while (match !== null) {
      matches.push(match);
      if (match.match.length === 0) {
        lastIdx = match.index + 1;
      } else {
        lastIdx = match.index + match.match.length;
      }
      if (lastIdx > testString.length) break;
      match = runMatch(testString, lastIdx);
    }
  } else {
    const match = runMatch(testString, 0);
    if (match) matches.push(match);
  }

  return { pattern, flags: cleanFlags, matches };
}

function getLineCol(text: string, index: number): { line: number; col: number } {
  const before = text.slice(0, index);
  const lines = before.split('\n');
  return { line: lines.length, col: (lines[lines.length - 1]?.length || 0) + 1 };
}
