import { Form, ActionPanel, Action, Detail, useNavigation, showToast, Toast } from '@raycast/api';
import { useState } from 'react';
import { CopyAction, PasteAction, markdownCodeBlock } from '../shared/output-utils';

interface UrlProps {
  input?: string;
}

export default function UrlEncode({ input }: UrlProps) {
  const { push } = useNavigation();
  const [value, setValue] = useState(input || '');
  const [direction, setDirection] = useState('encode');
  const [scope, setScope] = useState('component');

  function handleSubmit() {
    if (!value.trim()) {
      showToast({ style: Toast.Style.Failure, title: '请输入文本' });
      return;
    }

    try {
      const result = processUrl(value, direction, scope);
      push(<UrlResult result={result} />);
    } catch (error) {
      showToast({
        style: Toast.Style.Failure,
        title: direction === 'encode' ? '编码失败' : '解码失败',
        message: error instanceof Error ? error.message : '无效输入',
      });
    }
  }

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm title={direction === 'encode' ? '编码' : '解码'} onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextArea
        id="input"
        title="输入"
        placeholder={direction === 'encode' ? '输入 URL 或文本...' : '输入 URL 编码文本...'}
        value={value}
        onChange={setValue}
      />
      <Form.Dropdown id="direction" title="操作" value={direction} onChange={setDirection}>
        <Form.Dropdown.Item value="encode" title="编码 (Encode)" />
        <Form.Dropdown.Item value="decode" title="解码 (Decode)" />
      </Form.Dropdown>
      {direction === 'encode' && (
        <Form.Dropdown id="scope" title="编码范围" value={scope} onChange={setScope}>
          <Form.Dropdown.Item value="component" title="encodeURIComponent (推荐)" />
          <Form.Dropdown.Item value="uri" title="encodeURI (保留URL结构)" />
        </Form.Dropdown>
      )}
    </Form>
  );
}

function UrlResult({ result }: { result: ReturnType<typeof processUrl> }) {
  return (
    <Detail
      markdown={[
        `# ${result.direction}`,
        '',
        `**${result.scope}** | 输入 ${result.inputLength} 字符 → 输出 ${result.output.length} 字符`,
        '',
        '## 结果',
        markdownCodeBlock(result.output),
      ].join('\n')}
      actions={
        <ActionPanel>
          <CopyAction content={result.output} title="复制结果" />
          <PasteAction content={result.output} />
          <Action.CopyToClipboard
            title="复制为代码块"
            content={markdownCodeBlock(result.output)}
            shortcut={{ modifiers: ['cmd', 'shift'], key: 'c' }}
          />
        </ActionPanel>
      }
    />
  );
}

function processUrl(input: string, direction: string, scope: string) {
  if (direction === 'encode') {
    const output = scope === 'component' ? encodeURIComponent(input) : encodeURI(input);
    return { direction: 'URL 编码', scope: scope === 'component' ? 'encodeURIComponent' : 'encodeURI', output, inputLength: input.length };
  } else {
    const output = decodeURIComponent(input);
    return { direction: 'URL 解码', scope: 'decodeURIComponent', output, inputLength: input.length };
  }
}
