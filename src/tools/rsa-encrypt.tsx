import { Form, ActionPanel, Action, Detail, useNavigation, showToast, Toast } from '@raycast/api';
import { generateKeyPairSync, publicEncrypt, privateDecrypt, sign, verify, createSign, createVerify, constants } from 'crypto';
import { useState } from 'react';
import { CopyAction, PasteAction, markdownCodeBlock } from '../shared/output-utils';

interface RsaProps {
  input?: string;
}

type RsaTab = 'keygen' | 'encrypt' | 'decrypt' | 'sign' | 'verify';

export default function RsaEncrypt({ input }: RsaProps) {
  const { push } = useNavigation();
  const [tab, setTab] = useState<RsaTab>('encrypt');

  const [inputText, setInputText] = useState(input || '');
  const [keySize, setKeySize] = useState('2048');
  const [publicKey, setPublicKey] = useState('');
  const [privateKey, setPrivateKey] = useState('');
  const [signature, setSignature] = useState('');

  function handleSubmit() {
    try {
      let result: { title: string; output: string; details: string[] };
      switch (tab) {
        case 'keygen':
          result = generateKeys(parseInt(keySize));
          break;
        case 'encrypt':
          if (!inputText || !publicKey) {
            showToast({ style: Toast.Style.Failure, title: '请输入文本和公钥' });
            return;
          }
          result = rsaEncrypt(inputText, publicKey);
          break;
        case 'decrypt':
          if (!inputText || !privateKey) {
            showToast({ style: Toast.Style.Failure, title: '请输入密文和私钥' });
            return;
          }
          result = rsaDecrypt(inputText, privateKey);
          break;
        case 'sign':
          if (!inputText || !privateKey) {
            showToast({ style: Toast.Style.Failure, title: '请输入文本和私钥' });
            return;
          }
          result = rsaSign(inputText, privateKey);
          break;
        case 'verify':
          if (!inputText || !signature || !publicKey) {
            showToast({ style: Toast.Style.Failure, title: '请输入文本、签名和公钥' });
            return;
          }
          result = rsaVerify(inputText, signature, publicKey);
          break;
        default:
          return;
      }
      push(<RsaResult result={result} />);
    } catch (error) {
      showToast({
        style: Toast.Style.Failure,
        title: '操作失败',
        message: error instanceof Error ? error.message : '未知错误',
      });
    }
  }

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title={
              tab === 'keygen'
                ? '生成密钥对'
                : tab === 'encrypt'
                  ? '加密'
                  : tab === 'decrypt'
                    ? '解密'
                    : tab === 'sign'
                      ? '签名'
                      : '验签'
            }
            onSubmit={handleSubmit}
          />
        </ActionPanel>
      }
    >
      <Form.Dropdown id="tab" title="操作" value={tab} onChange={(v) => setTab(v as RsaTab)}>
        <Form.Dropdown.Item value="keygen" title="生成密钥对" />
        <Form.Dropdown.Item value="encrypt" title="公钥加密" />
        <Form.Dropdown.Item value="decrypt" title="私钥解密" />
        <Form.Dropdown.Item value="sign" title="私钥签名" />
        <Form.Dropdown.Item value="verify" title="公钥验签" />
      </Form.Dropdown>

      {tab === 'keygen' && (
        <Form.Dropdown id="keySize" title="密钥长度" value={keySize} onChange={setKeySize}>
          <Form.Dropdown.Item value="2048" title="2048 bit" />
          <Form.Dropdown.Item value="4096" title="4096 bit" />
        </Form.Dropdown>
      )}

      {tab !== 'keygen' && (
        <Form.TextArea
          id="input"
          title={tab === 'decrypt' ? '密文 (base64)' : '输入文本'}
          placeholder={tab === 'decrypt' ? '粘贴 base64 密文...' : '输入文本...'}
          value={inputText}
          onChange={setInputText}
        />
      )}

      {(tab === 'encrypt' || tab === 'verify') && (
        <Form.TextArea
          id="pubkey"
          title="公钥 (PEM)"
          placeholder="-----BEGIN PUBLIC KEY-----&#10;...&#10;-----END PUBLIC KEY-----"
          value={publicKey}
          onChange={setPublicKey}
        />
      )}

      {(tab === 'decrypt' || tab === 'sign') && (
        <Form.TextArea
          id="privkey"
          title="私钥 (PEM)"
          placeholder="-----BEGIN PRIVATE KEY-----&#10;...&#10;-----END PRIVATE KEY-----"
          value={privateKey}
          onChange={setPrivateKey}
        />
      )}

      {tab === 'verify' && (
        <Form.TextArea
          id="signature"
          title="签名 (base64)"
          placeholder="粘贴 base64 签名..."
          value={signature}
          onChange={setSignature}
        />
      )}
    </Form>
  );
}

function RsaResult({ result }: { result: { title: string; output: string; details: string[] } }) {
  const markdown = [`# ${result.title}`, '', ...result.details.map((d) => `- ${d}`), '', markdownCodeBlock(result.output)].join('\n');

  return (
    <Detail
      markdown={markdown}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label title="操作" text={result.title} />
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

function generateKeys(keySize: number) {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', {
    modulusLength: keySize,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });

  return {
    title: 'RSA 密钥对',
    output: publicKey + '\n\n' + privateKey,
    details: [`密钥长度: ${keySize} bit`, '请妥善保管私钥'],
  };
}

function rsaEncrypt(input: string, publicKeyPem: string) {
  const encrypted = publicEncrypt({ key: publicKeyPem, padding: constants.RSA_PKCS1_OAEP_PADDING }, Buffer.from(input, 'utf8') as any);
  return {
    title: 'RSA 加密结果',
    output: encrypted.toString('base64'),
    details: ['使用 OAEP 填充', `原文长度: ${input.length}`],
  };
}

function rsaDecrypt(ciphertext: string, privateKeyPem: string) {
  const decrypted = privateDecrypt({ key: privateKeyPem, padding: constants.RSA_PKCS1_OAEP_PADDING }, Buffer.from(ciphertext, 'base64') as any);
  return {
    title: 'RSA 解密结果',
    output: decrypted.toString('utf8'),
    details: ['使用 OAEP 填充'],
  };
}

function rsaSign(input: string, privateKeyPem: string) {
  const s = createSign('SHA256');
  s.update(input);
  const signature = s.sign({ key: privateKeyPem, padding: constants.RSA_PKCS1_PSS_PADDING }, 'base64');
  return {
    title: 'RSA 签名结果',
    output: signature,
    details: ['算法: SHA256 + RSA-PSS', `原文长度: ${input.length}`],
  };
}

function rsaVerify(input: string, signature: string, publicKeyPem: string) {
  const v = createVerify('SHA256');
  v.update(input);
  const valid = v.verify({ key: publicKeyPem, padding: constants.RSA_PKCS1_PSS_PADDING }, signature, 'base64');
  return {
    title: 'RSA 验签结果',
    output: valid ? '✅ 签名有效' : '❌ 签名无效',
    details: ['算法: SHA256 + RSA-PSS', valid ? '签名与原文匹配' : '签名与原文不匹配或公钥不正确'],
  };
}
