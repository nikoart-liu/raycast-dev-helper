import { Form, ActionPanel, Action, Detail, useNavigation, showToast, Toast } from "@raycast/api";
import { useState } from "react";
import { CopyAction } from "../shared/output-utils";
import { UNICODE_BLOCKS, findBlock } from "../shared/unicode-data";

function parseCodepoint(input: string): number | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // U+XXXX or u+XXXX
  const uMatch = trimmed.match(/^[Uu]\+([0-9A-Fa-f]{1,6})$/);
  if (uMatch) return parseInt(uMatch[1], 16);

  // 0xXXXX
  const hexMatch = trimmed.match(/^0[xX]([0-9A-Fa-f]{1,6})$/);
  if (hexMatch) return parseInt(hexMatch[1], 16);

  // &#xXXXX;
  const hexEntityMatch = trimmed.match(/^&#x([0-9A-Fa-f]{1,6});?$/);
  if (hexEntityMatch) return parseInt(hexEntityMatch[1], 16);

  // &#DDDD;
  const decEntityMatch = trimmed.match(/^&#(\d{1,7});?$/);
  if (decEntityMatch) return parseInt(decEntityMatch[1], 10);

  // Pure hex like "4E2D" (4-6 hex digits)
  const pureHexMatch = trimmed.match(/^[0-9A-Fa-f]{1,6}$/);
  if (pureHexMatch) return parseInt(trimmed, 16);

  // Pure decimal
  const decMatch = trimmed.match(/^\d{1,7}$/);
  if (decMatch) {
    const cp = parseInt(trimmed, 10);
    if (cp <= 0x10ffff) return cp;
  }

  // Single character
  if ([...trimmed].length === 1) {
    return trimmed.codePointAt(0) ?? null;
  }

  return null;
}

function formatCodepoint(cp: number): string {
  return `U+${cp.toString(16).toUpperCase().padStart(cp > 0xffff ? 6 : 4, "0")}`;
}

function formatEntity(cp: number): { hex: string; dec: string } {
  const hex = cp.toString(16).toUpperCase();
  return {
    hex: `&#x${hex};`,
    dec: `&#${cp};`,
  };
}

function formatUtf(cp: number): { utf8: string; utf16: string } {
  let utf16: string;
  if (cp > 0xffff) {
    const hi = ((cp - 0x10000) >> 10) + 0xd800;
    const lo = ((cp - 0x10000) & 0x3ff) + 0xdc00;
    utf16 = `U+${hi.toString(16).toUpperCase()} U+${lo.toString(16).toUpperCase()}`;
  } else {
    utf16 = `U+${cp.toString(16).toUpperCase().padStart(4, "0")}`;
  }

  // UTF-8 encoding
  const bytes: number[] = [];
  if (cp < 0x80) {
    bytes.push(cp);
  } else if (cp < 0x800) {
    bytes.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
  } else if (cp < 0x10000) {
    bytes.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
  } else {
    bytes.push(
      0xf0 | (cp >> 18),
      0x80 | ((cp >> 12) & 0x3f),
      0x80 | ((cp >> 6) & 0x3f),
      0x80 | (cp & 0x3f),
    );
  }
  const utf8 = bytes.map((b) => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");

  return { utf8, utf16 };
}

interface UnicodeLookupProps {
  input?: string;
}

export default function UnicodeLookup({ input }: UnicodeLookupProps) {
  const { push } = useNavigation();
  const [value, setValue] = useState(input || "");
  const [block, setBlock] = useState("");

  function handleSubmit() {
    // Block browsing mode: no codepoint entered, block selected
    if (!value.trim() && block) {
      const selected = UNICODE_BLOCKS.find((b) => b.name === block);
      if (selected) {
        push(<BlockInfo block={selected} />);
        return;
      }
    }

    const cp = parseCodepoint(value);
    if (cp === null) {
      showToast({
        style: Toast.Style.Failure,
        title: "无法识别输入",
        message: "支持格式: U+4E2D、0x4E2D、&#x4E2D;、直接输入字符",
      });
      return;
    }

    const char = String.fromCodePoint(cp);
    const blockInfo = findBlock(cp);
    const entities = formatEntity(cp);
    const utf = formatUtf(cp);

    push(
      <UnicodeResult
        char={char}
        codepoint={cp}
        blockName={blockInfo?.name || "Unknown"}
        entities={entities}
        utf={utf}
      />,
    );
  }

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm title="查询" onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextField
        id="input"
        title="码点 / 字符"
        placeholder="U+4E2D、&#x4E2D;、或直接粘贴字符"
        value={value}
        onChange={setValue}
      />
      <Form.Separator />
      <Form.Dropdown id="block" title="或浏览 Unicode Block (留空码点以使用)" value={block} onChange={setBlock}>
        <Form.Dropdown.Item value="" title="— 不使用 —" />
        {UNICODE_BLOCKS.map((b) => (
          <Form.Dropdown.Item
            key={b.name}
            value={b.name}
            title={`${b.name} (${formatCodepoint(b.start)}–${formatCodepoint(b.end)})`}
          />
        ))}
      </Form.Dropdown>
    </Form>
  );
}

function UnicodeResult({
  char,
  codepoint,
  blockName,
  entities,
  utf,
}: {
  char: string;
  codepoint: number;
  blockName: string;
  entities: { hex: string; dec: string };
  utf: { utf8: string; utf16: string };
}) {
  const cpFormatted = formatCodepoint(codepoint);

  const markdown = [
    `# ${char}`,
    "",
    `| 属性 | 值 |`,
    `|------|----|`,
    `| 码点 | \`${cpFormatted}\` |`,
    `| 十进制 | ${codepoint} |`,
    `| Block | ${blockName} |`,
    `| HTML 实体 (hex) | \`${entities.hex}\` |`,
    `| HTML 实体 (dec) | \`${entities.dec}\` |`,
    `| UTF-8 | \`${utf.utf8}\` |`,
    `| UTF-16 | \`${utf.utf16}\` |`,
  ].join("\n");

  return (
    <Detail
      markdown={markdown}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label title="字符" text={char} />
          <Detail.Metadata.Label title="码点" text={cpFormatted} />
          <Detail.Metadata.Label title="十进制" text={String(codepoint)} />
          <Detail.Metadata.Label title="Block" text={blockName} />
          <Detail.Metadata.Separator />
          <Detail.Metadata.Label title="HTML Hex" text={entities.hex} />
          <Detail.Metadata.Label title="HTML Dec" text={entities.dec} />
          <Detail.Metadata.Label title="UTF-8" text={utf.utf8} />
          <Detail.Metadata.Label title="UTF-16" text={utf.utf16} />
        </Detail.Metadata>
      }
      actions={
        <ActionPanel>
          <CopyAction content={char} title="复制字符" />
          <CopyAction content={cpFormatted} title="复制码点" />
          <CopyAction content={entities.hex} title="复制 HTML 实体" />
        </ActionPanel>
      }
    />
  );
}

function BlockInfo({ block }: { block: { name: string; start: number; end: number } }) {
  const sampleCount = Math.min(20, block.end - block.start + 1);
  const samples: string[] = [];
  const step = Math.max(1, Math.floor((block.end - block.start + 1) / sampleCount));
  for (let cp = block.start; cp <= block.end && samples.length < sampleCount; cp += step) {
    samples.push(String.fromCodePoint(cp));
  }

  return (
    <Detail
      markdown={[
        `# ${block.name}`,
        "",
        `范围: \`${formatCodepoint(block.start)}\` – \`${formatCodepoint(block.end)}\``,
        `字符数: ${block.end - block.start + 1}`,
        "",
        "## 字符采样",
        "",
        samples.join("  "),
      ].join("\n")}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label title="Block" text={block.name} />
          <Detail.Metadata.Label title="码点范围" text={`${formatCodepoint(block.start)} – ${formatCodepoint(block.end)}`} />
          <Detail.Metadata.Label title="字符总数" text={String(block.end - block.start + 1)} />
        </Detail.Metadata>
      }
      actions={
        <ActionPanel>
          <CopyAction content={block.name} title="复制 Block 名称" />
        </ActionPanel>
      }
    />
  );
}
