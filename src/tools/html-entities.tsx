import { Form, ActionPanel, Action, Detail, useNavigation, showToast, Toast } from '@raycast/api';
import { useState } from 'react';
import { CopyAction, PasteAction, markdownCodeBlock } from '../shared/output-utils';
import { HTML_ENTITIES, HTML_ENTITIES_REVERSE } from '../shared/constants';

interface HtmlProps {
  input?: string;
}

export default function HtmlEntities({ input }: HtmlProps) {
  const { push } = useNavigation();
  const [value, setValue] = useState(input || '');
  const [direction, setDirection] = useState('encode');

  function handleSubmit() {
    if (!value.trim()) {
      showToast({ style: Toast.Style.Failure, title: '请输入文本' });
      return;
    }

    const result = processHtml(value, direction);
    push(<HtmlResult result={result} />);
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
        placeholder={direction === 'encode' ? '输入 HTML 文本...' : '输入含 HTML 实体的文本...'}
        value={value}
        onChange={setValue}
      />
      <Form.Dropdown id="direction" title="操作" value={direction} onChange={setDirection}>
        <Form.Dropdown.Item value="encode" title="编码 (文本 → HTML 实体)" />
        <Form.Dropdown.Item value="decode" title="解码 (HTML 实体 → 文本)" />
      </Form.Dropdown>
    </Form>
  );
}

function HtmlResult({ result }: { result: ReturnType<typeof processHtml> }) {
  return (
    <Detail
      markdown={[
        `# ${result.direction}`,
        '',
        `输入 ${result.inputLength} 字符 → 输出 ${result.output.length} 字符`,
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

function processHtml(input: string, direction: string) {
  if (direction === 'encode') {
    let output = input;
    for (const [char, entity] of Object.entries(HTML_ENTITIES)) {
      output = output.replaceAll(char, entity);
    }
    return { direction: 'HTML 实体编码', output, inputLength: input.length };
  } else {
    let output = input;
    for (const [entity, char] of Object.entries(HTML_ENTITIES_REVERSE)) {
      output = output.replaceAll(entity, char);
    }
    return { direction: 'HTML 实体解码', output, inputLength: input.length };
  }
}
