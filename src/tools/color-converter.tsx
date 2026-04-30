import { Detail, ActionPanel, Action, showToast, Toast } from '@raycast/api';
import { useState, useEffect } from 'react';
import { CopyAction, markdownCodeBlock } from '../shared/output-utils';
import { getInput } from '../shared/input-utils';

interface ColorProps {
  input?: string;
}

export default function ColorConverter({ input }: ColorProps) {
  const [result, setResult] = useState<ReturnType<typeof convertColor> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function init() {
      const value = input || (await getInput());
      if (!value) {
        setError('请输入或选中颜色值（#ff0000、rgb(255,0,0)、hsl(0,100%,50%)）');
        return;
      }
      try {
        setResult(convertColor(value.trim()));
      } catch (e) {
        setError(e instanceof Error ? e.message : '无法识别颜色格式');
      }
    }
    init();
  }, []);

  if (error) {
    return (
      <Detail
        markdown={`# ❌ 颜色转换失败\n\n${error}\n\n**支持的格式：**\n- HEX: \`#ff0000\` 或 \`#f00\`\n- RGB: \`rgb(255, 0, 0)\`\n- HSL: \`hsl(0, 100%, 50%)\``}
        actions={<ActionPanel><Action.Paste content={error} /></ActionPanel>}
      />
    );
  }

  if (!result) return <Detail isLoading markdown="正在转换..." />;

  const colorBlock = `████████████████████████`;

  return (
    <Detail
      markdown={[
        `# 颜色转换结果`,
        '',
        `### ${colorBlock}`,
        '',
        '| 格式 | 值 |',
        '|------|-----|',
        `| **HEX** | \`${result.hex}\` |`,
        `| **RGB** | \`${result.rgb}\` |`,
        `| **HSL** | \`${result.hsl}\` |`,
      ].join('\n')}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label title="R" text={String(result.r)} />
          <Detail.Metadata.Label title="G" text={String(result.g)} />
          <Detail.Metadata.Label title="B" text={String(result.b)} />
          <Detail.Metadata.Label title="色相 (H)" text={`${result.h}°`} />
          <Detail.Metadata.Label title="饱和度 (S)" text={`${result.s}%`} />
          <Detail.Metadata.Label title="亮度 (L)" text={`${result.l}%`} />
        </Detail.Metadata>
      }
      actions={
        <ActionPanel>
          <CopyAction content={result.hex} title="复制 HEX" />
          <CopyAction content={result.rgb} title="复制 RGB" />
          <CopyAction content={result.hsl} title="复制 HSL" />
        </ActionPanel>
      }
    />
  );
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const num = parseInt(h, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function rgbToHsl(r: number, g: number, b: number) {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  let h = 0, s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn: h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6; break;
      case gn: h = ((bn - rn) / d + 2) / 6; break;
      case bn: h = ((rn - gn) / d + 4) / 6; break;
    }
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function hslToRgb(h: number, s: number, l: number) {
  const hn = h / 360, sn = s / 100, ln = l / 100;
  let r: number, g: number, b: number;

  if (sn === 0) {
    r = g = b = ln;
  } else {
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1/6) return p + (q - p) * 6 * t;
      if (t < 1/2) return q;
      if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
      return p;
    };
    const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
    const p = 2 * ln - q;
    r = hue2rgb(p, q, hn + 1/3);
    g = hue2rgb(p, q, hn);
    b = hue2rgb(p, q, hn - 1/3);
  }

  return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
}

function convertColor(input: string) {
  let r: number, g: number, b: number;

  if (input.startsWith('hsl')) {
    const m = input.match(/hsl\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%\s*\)/i);
    if (!m) throw new Error('无效的 HSL 格式');
    ({ r, g, b } = hslToRgb(parseInt(m[1]), parseInt(m[2]), parseInt(m[3])));
  } else if (input.startsWith('rgb')) {
    const m = input.match(/rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/i);
    if (!m) throw new Error('无效的 RGB 格式');
    r = parseInt(m[1]); g = parseInt(m[2]); b = parseInt(m[3]);
  } else if (input.startsWith('#')) {
    ({ r, g, b } = hexToRgb(input));
  } else {
    throw new Error('无法识别的颜色格式');
  }

  const hex = '#' + [r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('');
  const rgb = `rgb(${r}, ${g}, ${b})`;
  const { h, s: hsl_s, l } = rgbToHsl(r, g, b);
  const hsl = `hsl(${h}, ${hsl_s}%, ${l}%)`;

  return { hex, rgb, hsl, r, g, b, h, s: hsl_s, l };
}
