import { Detail, ActionPanel, Action, showToast, Toast } from '@raycast/api';
import { useState, useEffect } from 'react';
import { CopyAction, markdownCodeBlock } from '../shared/output-utils';
import { getInput } from '../shared/input-utils';

interface JwtProps {
  input?: string;
}

export default function JwtDecoder({ input }: JwtProps) {
  const [result, setResult] = useState<ReturnType<typeof decodeJwt> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function init() {
      const token = input || (await getInput());
      if (!token) {
        setError('请输入或选中 JWT Token');
        return;
      }
      try {
        setResult(decodeJwt(token.trim()));
      } catch (e) {
        setError(e instanceof Error ? e.message : '解码失败');
      }
    }
    init();
  }, []);

  if (error) {
    return (
      <Detail
        markdown={`# ❌ JWT 解码失败\n\n${error}`}
        actions={
          <ActionPanel>
            <Action.Paste content={error} />
          </ActionPanel>
        }
      />
    );
  }

  if (!result) {
    return <Detail isLoading markdown="正在解码..." />;
  }

  const isExpired = result.payload.exp ? result.payload.exp < Date.now() / 1000 : false;

  return (
    <Detail
      markdown={[
        `# JWT 解码结果`,
        '',
        `**状态:** ${isExpired ? '🔴 已过期' : '🟢 有效'}`,
        '',
        '## Header',
        markdownCodeBlock(JSON.stringify(result.header, null, 2), 'json'),
        '',
        '## Payload',
        markdownCodeBlock(JSON.stringify(result.payload, null, 2), 'json'),
        '',
        '## Signature',
        `\`${result.signatureHex.slice(0, 20)}...${result.signatureHex.slice(-20)}\``,
      ].join('\n')}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label title="状态" text={isExpired ? '已过期' : '有效'} />
          {result.payload.exp && (
            <Detail.Metadata.Label title="过期时间" text={new Date(result.payload.exp * 1000).toLocaleString('zh-CN')} />
          )}
          {result.payload.iat && (
            <Detail.Metadata.Label title="签发时间" text={new Date(result.payload.iat * 1000).toLocaleString('zh-CN')} />
          )}
          {result.payload.iss && <Detail.Metadata.Label title="签发者 (iss)" text={result.payload.iss} />}
          {result.payload.sub && <Detail.Metadata.Label title="主题 (sub)" text={result.payload.sub} />}
          {result.payload.aud && <Detail.Metadata.Label title="受众 (aud)" text={String(result.payload.aud)} />}
        </Detail.Metadata>
      }
      actions={
        <ActionPanel>
          <CopyAction content={JSON.stringify(result.header, null, 2)} title="复制 Header" />
          <CopyAction content={JSON.stringify(result.payload, null, 2)} title="复制 Payload" />
          <Action.CopyToClipboard title="复制完整 Token" content={result.raw} />
        </ActionPanel>
      }
    />
  );
}

function base64UrlDecode(str: string): string {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) base64 += '=';
  return Buffer.from(base64, 'base64').toString('utf8');
}

function decodeJwt(token: string) {
  const raw = token.startsWith('Bearer ') ? token.slice(7) : token;
  const parts = raw.split('.');
  if (parts.length < 2) throw new Error('无效的 JWT：缺少 Header 或 Payload');

  try {
    const header = JSON.parse(base64UrlDecode(parts[0]));
    const payload = JSON.parse(base64UrlDecode(parts[1]));
    const signatureHex = parts[2]
      ? Buffer.from(parts[2].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('hex')
      : '(无签名)';

    return { header, payload, signatureHex, raw };
  } catch {
    throw new Error('无法解析 JWT Header 或 Payload');
  }
}
