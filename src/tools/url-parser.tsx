import { Detail, ActionPanel, Action } from '@raycast/api';
import { useState, useEffect } from 'react';
import { CopyAction, markdownCodeBlock } from '../shared/output-utils';
import { getInput } from '../shared/input-utils';

interface ParsedURL {
  raw: string;
  components: { key: string; value: string }[];
  queryParams: { key: string; value: string }[];
  domainParts: { subdomain: string; main: string; tld: string };
}

function parseURL(input: string): ParsedURL {
  const trimmed = input.trim();
  const url = new URL(trimmed);

  const components = [
    { key: 'scheme', value: url.protocol.replace(':', '') },
    { key: 'hostname', value: url.hostname },
    { key: 'port', value: url.port || '(default)' },
    { key: 'pathname', value: url.pathname || '/' },
    { key: 'search', value: url.search || '(none)' },
    { key: 'hash', value: url.hash || '(none)' },
    { key: 'href', value: url.href },
    { key: 'origin', value: url.origin },
  ];

  const queryParams: { key: string; value: string }[] = [];
  url.searchParams.forEach((value, key) => {
    queryParams.push({ key, value });
  });

  const domainParts = parseDomain(url.hostname);

  return { raw: trimmed, components, queryParams, domainParts };
}

function parseDomain(hostname: string): { subdomain: string; main: string; tld: string } {
  if (!hostname || hostname === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(hostname)) {
    return { subdomain: '-', main: hostname, tld: '-' };
  }

  const parts = hostname.split('.');
  if (parts.length <= 1) return { subdomain: '-', main: hostname, tld: '-' };

  const tld = parts[parts.length - 1];
  const main = parts[parts.length - 2];
  const subdomain = parts.slice(0, parts.length - 2).join('.') || '-';

  return { subdomain, main, tld };
}

interface UrlParserProps {
  input?: string;
}

export default function UrlParser({ input }: UrlParserProps) {
  const [result, setResult] = useState<ParsedURL | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function init() {
      const text = input || (await getInput());
      if (!text) {
        setError('请输入或选中一个 URL');
        return;
      }
      try {
        setResult(parseURL(text));
      } catch (e) {
        setError(e instanceof Error ? e.message : '解析失败');
      }
    }
    init();
  }, []);

  if (error) {
    return (
      <Detail
        markdown={`# URL 解析失败\n\n${error}`}
        actions={
          <ActionPanel>
            <Action.Paste content={error ?? ''} />
          </ActionPanel>
        }
      />
    );
  }

  if (!result) {
    return <Detail isLoading markdown="解析中..." />;
  }

  const qpSection =
    result.queryParams.length > 0
      ? [
          '## Query 参数',
          '',
          '| Key | Value |',
          '|-----|-------|',
          ...result.queryParams.map((p) => `| \`${p.key}\` | \`${p.value}\` |`),
          '',
        ]
      : ['## Query 参数', '', '(无)', ''];

  const markdown = [
    '# URL 解析结果',
    '',
    '## 标准组件',
    '',
    '| 字段 | 值 |',
    '|------|----|',
    ...result.components.map((c) => `| **${c.key}** | \`${c.value}\` |`),
    '',
    ...qpSection,
    '## 域名分解',
    '',
    markdownCodeBlock(
      [
        `子域名:  ${result.domainParts.subdomain}`,
        `主域名:  ${result.domainParts.main}`,
        `顶级域名: ${result.domainParts.tld}`,
      ].join('\n'),
      'plaintext',
    ),
  ].join('\n');

  return (
    <Detail
      markdown={markdown}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label
            title="Scheme"
            text={result.components.find((c) => c.key === 'scheme')?.value}
          />
          <Detail.Metadata.Label
            title="Hostname"
            text={result.components.find((c) => c.key === 'hostname')?.value}
          />
          <Detail.Metadata.Label
            title="Port"
            text={result.components.find((c) => c.key === 'port')?.value}
          />
          <Detail.Metadata.Label title="Query Params" text={String(result.queryParams.length)} />
          <Detail.Metadata.Separator />
          <Detail.Metadata.Label title="主域名" text={result.domainParts.main} />
          <Detail.Metadata.Label title="顶级域名" text={result.domainParts.tld} />
        </Detail.Metadata>
      }
      actions={
        <ActionPanel>
          <CopyAction content={result.raw} title="复制完整 URL" />
          {result.queryParams.length > 0 && (
            <CopyAction
              content={JSON.stringify(
                Object.fromEntries(result.queryParams.map((p) => [p.key, p.value])),
                null,
                2,
              )}
              title="复制 Query 参数 (JSON)"
            />
          )}
        </ActionPanel>
      }
    />
  );
}
