import { Detail, ActionPanel, Action, useNavigation, showToast, Toast } from '@raycast/api';
import { randomUUID, randomBytes } from 'crypto';
import { useState } from 'react';
import { CopyAction, markdownCodeBlock } from '../shared/output-utils';

interface UuidProps {
  input?: string;
}

export default function UuidGenerator({ input: _input }: UuidProps) {
  const [uuids, setUuids] = useState(() => [randomUUID()]);
  const [quantity, setQuantity] = useState(1);

  function regenerate() {
    const newUuids = Array.from({ length: quantity }, () => randomUUID());
    setUuids(newUuids);
  }

  const text = uuids.join('\n');
  const jsonArray = JSON.stringify(uuids, null, 2);

  return (
    <Detail
      markdown={[
        `# UUID 生成器`,
        '',
        uuids.length === 1
          ? `### \`${uuids[0]}\``
          : markdownCodeBlock(text),
        '',
        `共 **${uuids.length}** 个 UUID v4`,
      ].join('\n')}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label title="版本" text="v4 (random)" />
          <Detail.Metadata.Label title="数量" text={String(uuids.length)} />
        </Detail.Metadata>
      }
      actions={
        <ActionPanel>
          <CopyAction content={text} title="复制全部" />
          <Action.CopyToClipboard title="复制为 JSON 数组" content={jsonArray} shortcut={{ modifiers: ['cmd'], key: 'j' }} />
          {uuids.length > 1 && <CopyAction content={uuids[0]} title="复制第一个" />}
          <Action title="重新生成" shortcut={{ modifiers: ['cmd'], key: 'r' }} onAction={regenerate} />
          <Action
            title={quantity === 1 ? '生成 5 个' : '生成 1 个'}
            shortcut={{ modifiers: ['cmd'], key: 'n' }}
            onAction={() => {
              setQuantity(quantity === 1 ? 5 : 1);
              setUuids(Array.from({ length: quantity === 1 ? 5 : 1 }, () => randomUUID()));
            }}
          />
        </ActionPanel>
      }
    />
  );
}
