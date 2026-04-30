import { Form, ActionPanel, Action, Detail, useNavigation, showToast, Toast } from '@raycast/api';
import { useState } from 'react';
import { CopyAction, markdownCodeBlock } from '../shared/output-utils';
import cronstrue from 'cronstrue';

interface CronProps {
  input?: string;
}

const PRESETS: { value: string; title: string }[] = [
  { value: '* * * * *', title: '每分钟' },
  { value: '*/5 * * * *', title: '每 5 分钟' },
  { value: '0 * * * *', title: '每小时' },
  { value: '0 9 * * *', title: '每天 9:00' },
  { value: '0 9 * * 1-5', title: '工作日 9:00' },
  { value: '0 0 1 * *', title: '每月 1 号' },
  { value: '0 0 * * 0', title: '每周日' },
  { value: '0 0 1 1 *', title: '每年 1 月 1 日' },
];

export default function CronParser({ input }: CronProps) {
  const { push } = useNavigation();
  const [expression, setExpression] = useState(input || '0 9 * * 1-5');
  const [locale, setLocale] = useState('zh_CN');

  function handleSubmit() {
    if (!expression.trim()) {
      showToast({ style: Toast.Style.Failure, title: '请输入 Cron 表达式' });
      return;
    }

    try {
      const result = parseCron(expression.trim(), locale);
      push(<CronResult result={result} />);
    } catch (error) {
      showToast({
        style: Toast.Style.Failure,
        title: 'Cron 解析失败',
        message: error instanceof Error ? error.message : '无效表达式',
      });
    }
  }

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm title="解析" onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextField
        id="expression"
        title="Cron 表达式"
        placeholder="0 9 * * 1-5"
        value={expression}
        onChange={setExpression}
      />
      <Form.Dropdown id="preset" title="预设" onChange={(v) => { if (v) setExpression(v); }}>
        <Form.Dropdown.Item value="" title="-- 选择预设 --" />
        {PRESETS.map((p) => (
          <Form.Dropdown.Item key={p.value} value={p.value} title={`${p.title} (${p.value})`} />
        ))}
      </Form.Dropdown>
      <Form.Dropdown id="locale" title="语言" value={locale} onChange={setLocale}>
        <Form.Dropdown.Item value="en" title="English" />
        <Form.Dropdown.Item value="zh_CN" title="中文" />
      </Form.Dropdown>
    </Form>
  );
}

function CronResult({ result }: { result: ReturnType<typeof parseCron> }) {
  return (
    <Detail
      markdown={[
        `# Cron 表达式解析`,
        '',
        `**表达式:** \`${result.expression}\``,
        '',
        '## 含义',
        `> ${result.description}`,
        '',
        '## 字段解析',
        '',
        '| 字段 | 值 | 说明 |',
        '|------|-----|------|',
        `| 分钟 | \`${result.fields.minute}\` | ${result.fieldDescriptions.minute} |`,
        `| 小时 | \`${result.fields.hour}\` | ${result.fieldDescriptions.hour} |`,
        `| 日 | \`${result.fields.dayOfMonth}\` | ${result.fieldDescriptions.dayOfMonth} |`,
        `| 月 | \`${result.fields.month}\` | ${result.fieldDescriptions.month} |`,
        `| 星期 | \`${result.fields.dayOfWeek}\` | ${result.fieldDescriptions.dayOfWeek} |`,
      ].join('\n')}
      actions={
        <ActionPanel>
          <CopyAction content={result.description} title="复制描述" />
          <CopyAction content={result.expression} title="复制表达式" />
        </ActionPanel>
      }
    />
  );
}

function describeField(field: string, type: string): string {
  if (field === '*') return '每个值';
  if (field.includes('/')) {
    const [base, interval] = field.split('/');
    return base === '*' ? `每 ${interval}` : `从 ${base} 开始，每 ${interval}`;
  }
  if (field.includes('-')) return `范围 ${field.replace('-', ' 到 ')}`;
  if (field.includes(',')) return `在 ${field.replace(/,/g, ', ').replace(/, ([^,]*)$/, ' 和 $1')}`;
  if (type === 'month') {
    const months = ['', '一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
    const n = parseInt(field);
    return n >= 1 && n <= 12 ? months[n] : `第 ${field}`;
  }
  if (type === 'dayOfWeek') {
    const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const n = parseInt(field);
    return n >= 0 && n <= 6 ? days[n] : `第 ${field}`;
  }
  return `在 ${field}`;
}

function parseCron(expression: string, locale: string) {
  const fields = expression.trim().split(/\s+/);
  if (fields.length !== 5) throw new Error('Cron 表达式必须包含 5 个字段：分 时 日 月 周');

  const [minute, hour, dayOfMonth, month, dayOfWeek] = fields;

  let description: string;
  try {
    const loc = locale === 'zh_CN' ? 'zh_CN' : 'en';
    description = cronstrue.toString(expression, { locale: loc });
  } catch {
    description = `${minute}分 ${hour}时 ${dayOfMonth}日 ${month}月 周${dayOfWeek}`;
  }

  return {
    expression,
    description,
    fields: { minute, hour, dayOfMonth, month, dayOfWeek },
    fieldDescriptions: {
      minute: describeField(minute, 'minute'),
      hour: describeField(hour, 'hour'),
      dayOfMonth: describeField(dayOfMonth, 'dayOfMonth'),
      month: describeField(month, 'month'),
      dayOfWeek: describeField(dayOfWeek, 'dayOfWeek'),
    },
  };
}
