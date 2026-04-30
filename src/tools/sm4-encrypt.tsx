import { Form, ActionPanel, Action, Detail, useNavigation, showToast, Toast } from '@raycast/api';
import { createCipheriv, createDecipheriv, randomBytes, createHash } from 'crypto';
import { sm4 } from 'sm-crypto';
import { useState } from 'react';
import { CopyAction, PasteAction, markdownCodeBlock } from '../shared/output-utils';

interface Sm4Props {
  input?: string;
}

export default function Sm4Encrypt({ input }: Sm4Props) {
  const { push } = useNavigation();
  const [value, setValue] = useState(input || '');
  const [direction, setDirection] = useState('encrypt');
  const [mode, setMode] = useState('ecb');
  const [keyHex, setKeyHex] = useState('');
  const [usePassword, setUsePassword] = useState(true);
  const [password, setPassword] = useState('');

  function handleSubmit() {
    if (!value.trim()) {
      showToast({ style: Toast.Style.Failure, title: '请输入文本' });
      return;
    }
    const keyInput = usePassword ? password : keyHex;
    if (!keyInput.trim()) {
      showToast({ style: Toast.Style.Failure, title: usePassword ? '请输入密码' : '请输入密钥' });
      return;
    }

    try {
      const result = processSm4(value, direction, mode, keyInput, usePassword);
      push(<Sm4Result result={result} />);
    } catch (error) {
      showToast({
        style: Toast.Style.Failure,
        title: direction === 'encrypt' ? '加密失败' : '解密失败',
        message: error instanceof Error ? error.message : '未知错误',
      });
    }
  }

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm title={direction === 'encrypt' ? '加密' : '解密'} onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextArea
        id="input"
        title="输入"
        placeholder={direction === 'encrypt' ? '输入要加密的文本...' : '输入密文 (hex)...'}
        value={value}
        onChange={setValue}
      />
      <Form.Dropdown id="direction" title="操作" value={direction} onChange={setDirection}>
        <Form.Dropdown.Item value="encrypt" title="加密 (Encrypt)" />
        <Form.Dropdown.Item value="decrypt" title="解密 (Decrypt)" />
      </Form.Dropdown>
      <Form.Dropdown id="mode" title="模式" value={mode} onChange={setMode}>
        <Form.Dropdown.Item value="ecb" title="ECB (sm-crypto, 无需 IV)" />
        <Form.Dropdown.Item value="cbc" title="CBC (PKCS7 填充)" />
        <Form.Dropdown.Item value="cfb" title="CFB (流模式)" />
        <Form.Dropdown.Item value="ofb" title="OFB (流模式)" />
        <Form.Dropdown.Item value="ctr" title="CTR (流模式)" />
      </Form.Dropdown>
      <Form.Checkbox id="usePassword" label="使用密码 (自动派生 128 位密钥)" value={usePassword} onChange={setUsePassword} />
      {usePassword ? (
        <Form.TextField id="password" title="密码" placeholder="输入密码..." value={password} onChange={setPassword} />
      ) : (
        <Form.TextField
          id="key"
          title="密钥 (Hex, 32字符)"
          placeholder="32 个十六进制字符..."
          value={keyHex}
          onChange={setKeyHex}
        />
      )}
    </Form>
  );
}

function Sm4Result({ result }: { result: ReturnType<typeof processSm4> }) {
  return (
    <Detail
      markdown={[
        `# SM4 ${result.direction === '加密' ? '加密结果' : '解密结果'}`,
        '',
        `**模式:** SM4-${result.mode} | **密钥:** 128 bit | **库:** ${result.lib}`,
        '',
        result.direction === '加密' && result.iv ? `**IV:** \`${result.iv}\`` : '',
        '',
        '## 输出',
        markdownCodeBlock(result.output),
      ]
        .filter(Boolean)
        .join('\n')}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label title="操作" text={result.direction} />
          <Detail.Metadata.Label title="模式" text={`SM4-${result.mode}`} />
          <Detail.Metadata.Label title="输入长度" text={String(result.inputLength)} />
          <Detail.Metadata.Label title="输出长度" text={String(result.output.length)} />
        </Detail.Metadata>
      }
      actions={
        <ActionPanel>
          <CopyAction content={result.output} title="复制结果" />
          <PasteAction content={result.output} />
          {result.iv && <CopyAction content={result.iv} title="复制 IV" />}
        </ActionPanel>
      }
    />
  );
}

function deriveSm4Key(password: string): string {
  return createHash('sm3').update(password).digest('hex').slice(0, 32);
}

function processSm4(
  input: string,
  direction: string,
  mode: string,
  keyInput: string,
  usePassword: boolean,
) {
  let keyHex: string;
  if (usePassword) {
    keyHex = deriveSm4Key(keyInput);
  } else {
    keyHex = keyInput.trim();
    if (!/^[0-9a-fA-F]{32}$/.test(keyHex)) throw new Error('SM4 密钥必须是 32 个十六进制字符 (16 字节)');
  }

  const isEncrypt = direction === 'encrypt';

  if (mode === 'ecb') {
    // Use sm-crypto for ECB mode
    if (isEncrypt) {
      return {
        direction: '加密',
        mode: 'ECB',
        iv: undefined,
        output: sm4.encrypt(input, keyHex),
        inputLength: input.length,
        lib: 'sm-crypto',
      };
    } else {
      return {
        direction: '解密',
        mode: 'ECB',
        iv: undefined,
        output: sm4.decrypt(input.trim(), keyHex),
        inputLength: input.length,
        lib: 'sm-crypto',
      };
    }
  }

  // Use Node.js crypto for CBC/CFB/OFB/CTR modes
  const algorithm = `sm4-${mode}`;
  const key = Buffer.from(keyHex, 'hex');

  if (isEncrypt) {
    const iv = randomBytes(16);
    const cipher = createCipheriv(algorithm, key as any, iv as any);
    const encrypted = Buffer.concat([cipher.update(input, 'utf8') as any, cipher.final() as any]);
    return {
      direction: '加密',
      mode: mode.toUpperCase(),
      iv: iv.toString('hex'),
      output: encrypted.toString('hex'),
      inputLength: input.length,
      lib: 'Node.js crypto',
    };
  } else {
    const lines = input.trim().split('\n').filter(Boolean);
    if (lines.length < 2) throw new Error('缺少 IV，请确认密文格式 (IV\\n密文)');
    const ivHex = lines[0].startsWith('IV:') ? lines[0].slice(3).trim() : lines[0];
    const cipherHex = lines.slice(1).join('');
    const iv = Buffer.from(ivHex, 'hex');
    const decipher = createDecipheriv(algorithm, key as any, iv as any);
    const decrypted = Buffer.concat([decipher.update(Buffer.from(cipherHex, 'hex') as any) as any, decipher.final() as any]);
    return {
      direction: '解密',
      mode: mode.toUpperCase(),
      iv: ivHex,
      output: decrypted.toString('utf8'),
      inputLength: input.length,
      lib: 'Node.js crypto',
    };
  }
}
