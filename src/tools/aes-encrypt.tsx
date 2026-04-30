import { Form, ActionPanel, Action, Detail, useNavigation, showToast, Toast } from '@raycast/api';
import { createCipheriv, createDecipheriv, randomBytes, pbkdf2Sync } from 'crypto';
import { useState } from 'react';
import { CopyAction, PasteAction, markdownCodeBlock } from '../shared/output-utils';

interface AesProps {
  input?: string;
}

export default function AesEncrypt({ input }: AesProps) {
  const { push } = useNavigation();
  const [value, setValue] = useState(input || '');
  const [direction, setDirection] = useState('encrypt');
  const [mode, setMode] = useState('gcm');
  const [keySize, setKeySize] = useState('256');
  const [keyText, setKeyText] = useState('');
  const [usePassword, setUsePassword] = useState(true);

  function handleSubmit() {
    if (!value.trim()) {
      showToast({ style: Toast.Style.Failure, title: '请输入文本' });
      return;
    }
    if (!keyText.trim()) {
      showToast({ style: Toast.Style.Failure, title: '请输入密钥或密码' });
      return;
    }

    try {
      const result = processAes(value, direction, mode, parseInt(keySize), keyText, usePassword);
      push(<AesResult result={result} />);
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
        placeholder={direction === 'encrypt' ? '输入要加密的文本...' : '输入要解密的密文 (hex)...'}
        value={value}
        onChange={setValue}
      />
      <Form.Dropdown id="direction" title="操作" value={direction} onChange={setDirection}>
        <Form.Dropdown.Item value="encrypt" title="加密 (Encrypt)" />
        <Form.Dropdown.Item value="decrypt" title="解密 (Decrypt)" />
      </Form.Dropdown>
      <Form.Dropdown id="mode" title="加密模式" value={mode} onChange={setMode}>
        <Form.Dropdown.Item value="gcm" title="GCM (推荐)" />
        <Form.Dropdown.Item value="cbc" title="CBC" />
      </Form.Dropdown>
      <Form.Dropdown id="keySize" title="密钥长度" value={keySize} onChange={setKeySize}>
        <Form.Dropdown.Item value="128" title="128 bit" />
        <Form.Dropdown.Item value="192" title="192 bit" />
        <Form.Dropdown.Item value="256" title="256 bit" />
      </Form.Dropdown>
      <Form.Checkbox id="usePassword" label="使用密码派生密钥 (PBKDF2)" value={usePassword} onChange={setUsePassword} />
      <Form.TextField
        id="key"
        title={usePassword ? '密码' : '密钥 (hex)'}
        placeholder={usePassword ? '输入密码...' : `输入 ${parseInt(keySize) / 4} 位十六进制密钥...`}
        value={keyText}
        onChange={setKeyText}
      />
    </Form>
  );
}

function AesResult({ result }: { result: ReturnType<typeof processAes> }) {
  const markdown = [
    `# AES ${result.direction === '加密' ? '加密结果' : '解密结果'}`,
    '',
    `**模式:** ${result.mode} | **密钥长度:** ${result.keySize} bit`,
    '',
    result.direction === '加密' ? `**IV:** \`${result.iv}\`` : '',
    result.authTag ? `**Auth Tag:** \`${result.authTag}\`` : '',
    '',
    '## 输出',
    markdownCodeBlock(result.output),
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <Detail
      markdown={markdown}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label title="操作" text={result.direction} />
          <Detail.Metadata.Label title="模式" text={result.mode} />
          <Detail.Metadata.Label title="输入长度" text={String(result.inputLength)} />
          <Detail.Metadata.Label title="输出长度" text={String(result.output.length)} />
        </Detail.Metadata>
      }
      actions={
        <ActionPanel>
          <CopyAction content={result.output} title="复制结果" />
          <PasteAction content={result.output} />
          {result.direction === '加密' && <CopyAction content={result.iv} title="复制 IV" />}
          {result.authTag && <CopyAction content={result.authTag} title="复制 Auth Tag" />}
        </ActionPanel>
      }
    />
  );
}

function deriveKey(password: string, keySize: number, salt?: Buffer): { key: Buffer; salt: Buffer } {
  const s = salt || randomBytes(16);
  return {
    key: pbkdf2Sync(password, s as any, 100000, keySize / 8, 'sha256') as Buffer,
    salt: s,
  };
}

function processAes(
  input: string,
  direction: string,
  mode: string,
  keySize: number,
  keyText: string,
  usePassword: boolean,
) {
  const algorithm = `aes-${keySize}-${mode}`;
  const isEncrypt = direction === 'encrypt';

  let key: Buffer;
  let saltStr = '';

  if (usePassword) {
    if (isEncrypt) {
      const derived = deriveKey(keyText, keySize);
      key = derived.key;
      saltStr = derived.salt.toString('hex');
    } else {
      showToast({ style: Toast.Style.Failure, title: '解密时密码派生暂不支持，请使用原始密钥 (hex)' });
      throw new Error('解密时请使用 hex 格式的原始密钥');
    }
  } else {
    key = Buffer.from(keyText, 'hex');
    if (key.length !== keySize / 8) {
      throw new Error(`密钥长度应为 ${keySize / 8} 字节 (${keySize / 4} 个十六进制字符)`);
    }
  }

  if (isEncrypt) {
    const iv = mode === 'gcm' ? randomBytes(12) : randomBytes(16);
    const cipher = createCipheriv(algorithm, key as any, iv as any);
    const encrypted = Buffer.concat([cipher.update(input, 'utf8') as any, cipher.final() as any]);
    const authTag = mode === 'gcm' ? (cipher as any).getAuthTag().toString('hex') : undefined;

    const output = [
      saltStr ? `Salt: ${saltStr}` : '',
      `IV: ${iv.toString('hex')}`,
      authTag ? `AuthTag: ${authTag}` : '',
      '',
      encrypted.toString('hex'),
    ]
      .filter(Boolean)
      .join('\n');

    return {
      direction: '加密',
      mode: mode.toUpperCase(),
      keySize,
      iv: iv.toString('hex'),
      authTag,
      output,
      inputLength: input.length,
    };
  } else {
    // Parse the ciphertext format: optional Salt, IV, optional AuthTag, then ciphertext
    const lines = input.trim().split('\n').filter(Boolean);
    let saltBuf: Buffer | undefined;
    let ivHex: string;
    let authTagHex: string | undefined;
    let ciphertextHex: string;

    let lineIdx = 0;
    const firstLine = lines[0];

    if (firstLine.startsWith('Salt:')) {
      saltBuf = Buffer.from(firstLine.replace('Salt:', '').trim(), 'hex');
      lineIdx++;
      if (usePassword && saltBuf) {
        const derived = deriveKey(keyText, keySize, saltBuf);
        key = derived.key;
      }
    }

    const ivLine = lines[lineIdx];
    if (ivLine.startsWith('IV:')) {
      ivHex = ivLine.replace('IV:', '').trim();
      lineIdx++;
    } else {
      throw new Error('缺少 IV，请确认输入格式（需要 IV 行）');
    }

    if (lines[lineIdx] && lines[lineIdx].startsWith('AuthTag:')) {
      authTagHex = lines[lineIdx].replace('AuthTag:', '').trim();
      lineIdx++;
    }

    ciphertextHex = lines.slice(lineIdx).join('');

    const iv = Buffer.from(ivHex, 'hex');
    const decipher = createDecipheriv(algorithm, key as any, iv as any);
    if (authTagHex && mode === 'gcm') {
      (decipher as any).setAuthTag(Buffer.from(authTagHex, 'hex'));
    }
    const decrypted = Buffer.concat([decipher.update(Buffer.from(ciphertextHex, 'hex') as any) as any, decipher.final() as any]);

    return {
      direction: '解密',
      mode: mode.toUpperCase(),
      keySize,
      iv: ivHex,
      authTag: authTagHex,
      output: decrypted.toString('utf8'),
      inputLength: input.length,
    };
  }
}
