import { Form, ActionPanel, Action, Detail, useNavigation, showToast, Toast } from '@raycast/api';
import { sm3 } from 'sm-crypto';
import { useState } from 'react';
import { CopyAction, PasteAction, markdownCodeBlock } from '../shared/output-utils';

interface Sm3Props {
  input?: string;
}

export default function Sm3Hash({ input }: Sm3Props) {
  const { push } = useNavigation();
  const [value, setValue] = useState(input || '');

  function handleSubmit() {
    if (!value.trim()) {
      showToast({ style: Toast.Style.Failure, title: '请输入文本' });
      return;
    }
    push(<Sm3Result input={value} output={sm3(value)} />);
  }

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm title="生成 SM3 哈希" onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextArea
        id="input"
        title="输入文本"
        placeholder="输入要计算 SM3 哈希的文本..."
        value={value}
        onChange={setValue}
      />
    </Form>
  );
}

function Sm3Result({ input, output }: { input: string; output: string }) {
  return (
    <Detail
      markdown={[
        '# SM3 哈希结果',
        '',
        `**算法:** SM3 (256 bit)  |  基于 sm-crypto`,
        `**输入长度:** ${input.length} 字符`,
        '',
        '## 结果 (Hex)',
        markdownCodeBlock(output),
        '',
        '## 大写 (Uppercase)',
        markdownCodeBlock(output.toUpperCase()),
      ].join('\n')}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label title="算法" text="SM3" />
          <Detail.Metadata.Label title="输出长度" text="256 bit (64 hex)" />
        </Detail.Metadata>
      }
      actions={
        <ActionPanel>
          <CopyAction content={output} title="复制哈希 (小写)" />
          <CopyAction content={output.toUpperCase()} title="复制哈希 (大写)" />
          <PasteAction content={output} />
        </ActionPanel>
      }
    />
  );
}
