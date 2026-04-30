import { Form, ActionPanel, Action, Detail, useNavigation, showToast, Toast } from '@raycast/api';
import { useState } from 'react';
import { CopyAction, PasteAction } from '../shared/output-utils';
import { LOREM_WORDS } from '../shared/constants';

interface LoremProps {
  input?: string;
}

export default function LoremGenerator({ input: _input }: LoremProps) {
  const { push } = useNavigation();
  const [unit, setUnit] = useState('paragraphs');
  const [count, setCount] = useState('1');
  const [startWithLorem, setStartWithLorem] = useState(true);

  function handleSubmit() {
    const n = parseInt(count, 10);
    if (isNaN(n) || n < 1 || n > 100) {
      showToast({ style: Toast.Style.Failure, title: '请输入 1-100 之间的数字' });
      return;
    }
    const result = generateLorem(unit, n, startWithLorem);
    push(<LoremResult result={result} />);
  }

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm title="生成" onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.Dropdown id="unit" title="生成单位" value={unit} onChange={setUnit}>
        <Form.Dropdown.Item value="words" title="单词 (Words)" />
        <Form.Dropdown.Item value="sentences" title="句子 (Sentences)" />
        <Form.Dropdown.Item value="paragraphs" title="段落 (Paragraphs)" />
      </Form.Dropdown>
      <Form.TextField
        id="count"
        title="数量"
        placeholder="1-100"
        value={count}
        onChange={setCount}
      />
      <Form.Checkbox
        id="startWithLorem"
        label='以 "Lorem ipsum dolor sit amet" 开头'
        value={startWithLorem}
        onChange={setStartWithLorem}
      />
    </Form>
  );
}

function LoremResult({ result }: { result: { unit: string; text: string } }) {
  return (
    <Detail
      markdown={[
        `# Lorem Ipsum`,
        '',
        `**${result.unit}** | ${result.text.split(/\\s+/).length} 词 | ${result.text.length} 字符`,
        '',
        result.text,
      ].join('\n')}
      actions={
        <ActionPanel>
          <CopyAction content={result.text} title="复制文本" />
          <PasteAction content={result.text} />
        </ActionPanel>
      }
    />
  );
}

function randomWord(): string {
  return LOREM_WORDS[Math.floor(Math.random() * LOREM_WORDS.length)];
}

function generateSentence(startWithLorem = false, isFirst = false): string {
  const len = 5 + Math.floor(Math.random() * 11); // 5-15 words
  const words: string[] = [];

  if (startWithLorem && isFirst) {
    words.push('Lorem', 'ipsum', 'dolor', 'sit', 'amet');
    for (let i = 5; i < len; i++) words.push(randomWord());
  } else {
    for (let i = 0; i < len; i++) words.push(randomWord());
  }

  return words[0].charAt(0).toUpperCase() + words.slice(1).join(' ') + '.';
}

function generateParagraph(startWithLorem = false, isFirst = false): string {
  const len = 3 + Math.floor(Math.random() * 5); // 3-7 sentences
  const sentences = [];
  for (let i = 0; i < len; i++) {
    sentences.push(generateSentence(startWithLorem, isFirst && i === 0));
  }
  return sentences.join(' ');
}

function generateLorem(unit: string, count: number, startWithLorem: boolean) {
  let text = '';

  switch (unit) {
    case 'words': {
      const words: string[] = [];
      if (startWithLorem) {
        const prefix = ['Lorem', 'ipsum', 'dolor', 'sit', 'amet'];
        for (let i = 0; i < count; i++) {
          words.push(i < prefix.length ? prefix[i] : randomWord());
        }
      } else {
        for (let i = 0; i < count; i++) words.push(randomWord());
      }
      text = words.join(' ');
      break;
    }
    case 'sentences': {
      const sentences = [];
      for (let i = 0; i < count; i++) {
        sentences.push(generateSentence(startWithLorem, i === 0));
      }
      text = sentences.join(' ');
      break;
    }
    case 'paragraphs': {
      const paragraphs = [];
      for (let i = 0; i < count; i++) {
        paragraphs.push(generateParagraph(startWithLorem, i === 0));
      }
      text = paragraphs.join('\n\n');
      break;
    }
  }

  return { unit: { words: '单词', sentences: '句子', paragraphs: '段落' }[unit] || unit, text };
}
