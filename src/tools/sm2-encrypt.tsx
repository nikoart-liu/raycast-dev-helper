import { Form, ActionPanel, Action, Detail, useNavigation, showToast, Toast } from '@raycast/api';
import { sm2 } from 'sm-crypto';
import { useState } from 'react';
import { CopyAction, PasteAction, markdownCodeBlock } from '../shared/output-utils';

type Sm2Tab = 'keygen' | 'encrypt' | 'decrypt' | 'sign' | 'verify';

interface Sm2Props {
  input?: string;
}

export default function Sm2Tool({ input }: Sm2Props) {
  const { push } = useNavigation();
  const [tab, setTab] = useState<Sm2Tab>('encrypt');
  const [inputText, setInputText] = useState(input || '');
  const [publicKey, setPublicKey] = useState('');
  const [privateKey, setPrivateKey] = useState('');
  const [signature, setSignature] = useState('');

  function handleSubmit() {
    try {
      let result: Sm2ResultData;
      switch (tab) {
        case 'keygen':
          result = generateSm2Keys();
          break;
        case 'encrypt':
          if (!inputText || !publicKey) {
            showToast({ style: Toast.Style.Failure, title: '请输入明文和公钥' });
            return;
          }
          result = doEncrypt(inputText, publicKey);
          break;
        case 'decrypt':
          if (!inputText || !privateKey) {
            showToast({ style: Toast.Style.Failure, title: '请输入密文和私钥' });
            return;
          }
          result = doDecrypt(inputText, privateKey);
          break;
        case 'sign':
          if (!inputText || !privateKey) {
            showToast({ style: Toast.Style.Failure, title: '请输入文本和私钥' });
            return;
          }
          result = doSign(inputText, privateKey);
          break;
        case 'verify':
          if (!inputText || !signature || !publicKey) {
            showToast({ style: Toast.Style.Failure, title: '请输入文本、签名和公钥' });
            return;
          }
          result = doVerify(inputText, signature, publicKey);
          break;
        default:
          return;
      }
      push(<Sm2Result result={result} />);
    } catch (error) {
      showToast({
        style: Toast.Style.Failure,
        title: '操作失败',
        message: error instanceof Error ? error.message : '未知错误',
      });
    }
  }

  const tabLabels: Record<Sm2Tab, string> = {
    keygen: '生成 SM2 密钥对',
    encrypt: 'SM2 加密',
    decrypt: 'SM2 解密',
    sign: 'SM2 签名',
    verify: 'SM2 验签',
  };

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm title={tabLabels[tab]} onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.Dropdown id="tab" title="操作" value={tab} onChange={(v) => setTab(v as Sm2Tab)}>
        <Form.Dropdown.Item value="keygen" title="生成 SM2 密钥对" />
        <Form.Dropdown.Item value="encrypt" title="SM2 加密 (C1C3C2, GB/T 32918.4)" />
        <Form.Dropdown.Item value="decrypt" title="SM2 解密 (C1C3C2, GB/T 32918.4)" />
        <Form.Dropdown.Item value="sign" title="SM2 签名" />
        <Form.Dropdown.Item value="verify" title="SM2 验签" />
      </Form.Dropdown>

      {tab !== 'keygen' && (
        <Form.TextArea
          id="input"
          title={tab === 'decrypt' ? '密文' : '原文'}
          value={inputText}
          onChange={setInputText}
          placeholder={tab === 'decrypt' ? '粘贴密文 (hex)...' : tab === 'encrypt' ? '输入要加密的文本...' : '输入文本...'}
        />
      )}

      {(tab === 'encrypt' || tab === 'verify') && (
        <Form.TextArea
          id="pubkey"
          title="SM2 公钥 (HEX, 130 位)"
          placeholder="04...(130 位十六进制)"
          value={publicKey}
          onChange={setPublicKey}
        />
      )}

      {(tab === 'decrypt' || tab === 'sign') && (
        <Form.TextArea
          id="privkey"
          title="SM2 私钥 (HEX, 64 位)"
          placeholder="64 位十六进制"
          value={privateKey}
          onChange={setPrivateKey}
        />
      )}

      {tab === 'verify' && (
        <Form.TextArea
          id="signature"
          title="签名 (hex)"
          placeholder="粘贴十六进制签名..."
          value={signature}
          onChange={setSignature}
        />
      )}
    </Form>
  );
}

type ResultType = 'key' | 'hex' | 'plaintext';
type Sm2ResultData = { type: ResultType; title: string; output: string; details: string[] };

function Sm2Result({ result }: { result: Sm2ResultData }) {
  let body: string;
  switch (result.type) {
    case 'key':
      body = result.output;
      break;
    case 'hex':
      body = markdownCodeBlock(result.output);
      break;
    case 'plaintext':
      body = result.output;
      break;
    default:
      body = markdownCodeBlock(result.output);
      break;
  }

  return (
    <Detail
      markdown={[
        `# ${result.title}`,
        '',
        ...result.details.map((d) => `- ${d}`),
        '',
        '---',
        '',
        body,
      ].join('\n')}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label title="操作" text={result.title} />
          <Detail.Metadata.Label title="算法" text="SM2 / SM3" />
          <Detail.Metadata.Label title="库" text="sm-crypto" />
          <Detail.Metadata.Label title="标准" text="GB/T 32918.4-2016" />
        </Detail.Metadata>
      }
      actions={
        <ActionPanel>
          <CopyAction content={result.output} title="复制结果" />
          <PasteAction content={result.output} />
        </ActionPanel>
      }
    />
  );
}

function generateSm2Keys(): Sm2ResultData {
  const keypair = sm2.generateKeyPairHex();

  const output = [
    '## 公钥 (HEX, 130 位)',
    '`' + keypair.publicKey + '`',
    '',
    '## 私钥 (HEX, 64 位)',
    '`' + keypair.privateKey + '`',
  ].join('\n');

  return {
    type: 'key',
    title: 'SM2 密钥对',
    output,
    details: ['曲线: SM2', '格式: HEX 字符串', '标准: GB/T 32918.4-2016', '请妥善保管私钥'],
  };
}

function doEncrypt(plaintext: string, publicKey: string): Sm2ResultData {
  const pk = publicKey.trim();
  if (!/^04[0-9a-fA-F]{128}$/.test(pk)) throw new Error('公钥格式错误，需要 130 位 hex (04||x||y)');

  // cipherMode: 1 = C1C3C2 (GB/T 32918.4-2016)
  const cipher = sm2.doEncrypt(plaintext, pk, 1);
  return {
    type: 'hex',
    title: 'SM2 加密结果',
    output: cipher,
    details: [
      '格式: C1C3C2 (GB/T 32918.4-2016)',
      'cipherMode: 1',
      `明文长度: ${plaintext.length} 字符`,
      `密文长度: ${cipher.length} hex 字符`,
    ],
  };
}

function doDecrypt(cipherHex: string, privateKey: string): Sm2ResultData {
  const sk = privateKey.trim();
  if (!/^[0-9a-fA-F]{64}$/.test(sk)) throw new Error('私钥格式错误，需要 64 位 hex');

  const plain = sm2.doDecrypt(cipherHex.trim(), sk, 1);
  return {
    type: 'plaintext',
    title: 'SM2 解密结果',
    output: plain,
    details: ['格式: C1C3C2 (GB/T 32918.4-2016)', 'cipherMode: 1', `密文长度: ${cipherHex.length} hex 字符`],
  };
}

function doSign(message: string, privateKey: string): Sm2ResultData {
  const sk = privateKey.trim();
  if (!/^[0-9a-fA-F]{64}$/.test(sk)) throw new Error('私钥格式错误，需要 64 位 hex');

  const sig = sm2.doSignature(message, sk);
  return {
    type: 'hex',
    title: 'SM2 签名结果',
    output: sig,
    details: ['算法: SM3 with SM2', '编码: hex', `原文长度: ${message.length} 字符`],
  };
}

function doVerify(message: string, signature: string, publicKey: string): Sm2ResultData {
  const pk = publicKey.trim();
  if (!/^04[0-9a-fA-F]{128}$/.test(pk)) throw new Error('公钥格式错误，需要 130 位 hex (04||x||y)');

  const valid = sm2.doVerifySignature(message, signature.trim(), pk);
  return {
    type: 'plaintext',
    title: 'SM2 验签结果',
    output: valid
      ? '✅ 签名有效\n\n原文与签名匹配，公钥正确'
      : '❌ 签名无效\n\n原文与签名不匹配，或公钥不正确',
    details: ['算法: SM3 with SM2', valid ? '签名验证通过' : '签名验证失败'],
  };
}
