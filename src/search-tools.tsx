import { List, ActionPanel, Action, Icon, useNavigation, showToast, Toast } from '@raycast/api';
import { TOOL_DEFINITIONS } from './shared/tool-definitions';
import { getInput } from './shared/input-utils';
import { ToolCategory } from './shared/types';

import Timestamp from './tools/timestamp';
import JsonFormatter from './tools/json-formatter';
import HashGenerator from './tools/hash-generator';
import Base64Tool from './tools/base64';
import AesEncrypt from './tools/aes-encrypt';
import RsaEncrypt from './tools/rsa-encrypt';
import UuidGenerator from './tools/uuid-generator';
import UrlEncode from './tools/url-encode';
import JwtDecoder from './tools/jwt-decoder';
import HtmlEntities from './tools/html-entities';
import NumberBase from './tools/number-base';
import TextCase from './tools/text-case';
import ColorConverter from './tools/color-converter';
import RegexTester from './tools/regex-tester';
import LoremGenerator from './tools/lorem-generator';
import CronParser from './tools/cron-parser';
import Sm3Hash from './tools/sm3-hash';
import Sm4Encrypt from './tools/sm4-encrypt';
import Sm2Encrypt from './tools/sm2-encrypt';
import PasswordGenerator from './tools/password-generator';
import UrlParser from './tools/url-parser';
import TextLines from './tools/text-lines';
import DiffCompare from './tools/diff-compare';
import MarkdownPreview from './tools/markdown-preview';
import UnicodeLookup from './tools/unicode-lookup';

type ToolComponent = React.ComponentType<{ input?: string }>;

const ToolComponents: Record<string, ToolComponent> = {
  timestamp: Timestamp,
  'json-formatter': JsonFormatter,
  'hash-generator': HashGenerator,
  base64: Base64Tool,
  'aes-encrypt': AesEncrypt,
  'rsa-encrypt': RsaEncrypt,
  'uuid-generator': UuidGenerator,
  'url-encode': UrlEncode,
  'jwt-decoder': JwtDecoder,
  'html-entities': HtmlEntities,
  'number-base': NumberBase,
  'text-case': TextCase,
  'color-converter': ColorConverter,
  'regex-tester': RegexTester,
  'lorem-generator': LoremGenerator,
  'cron-parser': CronParser,
  'sm3-hash': Sm3Hash,
  'sm4-encrypt': Sm4Encrypt,
  'sm2-encrypt': Sm2Encrypt,
  'password-generator': PasswordGenerator,
  'url-parser': UrlParser,
  'text-lines': TextLines,
  'diff-compare': DiffCompare,
  'markdown-preview': MarkdownPreview,
  'unicode-lookup': UnicodeLookup,
};

export default function Command() {
  const { push } = useNavigation();

  async function openTool(toolId: string, forceEmptyInput = false) {
    const input = forceEmptyInput ? '' : await getInput();

    const ToolComponent = ToolComponents[toolId];
    if (ToolComponent) {
      push(<ToolComponent input={input ?? undefined} />);
    } else {
      await showToast({ style: Toast.Style.Failure, title: '工具未找到' });
    }
  }

  return (
    <List
      searchBarPlaceholder="搜索开发者工具..."
      searchBarAccessory={
        <List.Dropdown tooltip="分类筛选" storeValue>
          <List.Dropdown.Item title="全部分类" value="all" />
          {Object.values(ToolCategory).map((cat) => (
            <List.Dropdown.Item key={cat} title={cat} value={cat} />
          ))}
        </List.Dropdown>
      }
    >
      {TOOL_DEFINITIONS.map((tool) => (
        <List.Item
          key={tool.id}
          icon={getToolIcon(tool.category)}
          title={tool.name}
          subtitle={tool.description}
          keywords={tool.keywords}
          accessories={[{ text: tool.category }]}
          actions={
            <ActionPanel>
              <Action title={`打开 ${tool.name}`} onAction={() => openTool(tool.id)} />
              <Action
                title="使用剪贴板内容"
                shortcut={{ modifiers: ['cmd'], key: 'c' }}
                onAction={() => openTool(tool.id)}
              />
              <Action
                title="手动输入"
                shortcut={{ modifiers: ['cmd'], key: 'm' }}
                onAction={() => openTool(tool.id, true)}
              />
            </ActionPanel>
          }
        />
      ))}
    </List>
  );
}

function getToolIcon(category: ToolCategory): Icon {
  switch (category) {
    case ToolCategory.ENCODING:
      return Icon.Code;
    case ToolCategory.FORMAT:
      return Icon.Paragraph;
    case ToolCategory.GENERATE:
      return Icon.PlusSquare;
    case ToolCategory.TIME:
      return Icon.Calendar;
    case ToolCategory.CRYPTO:
      return Icon.Lock;
    case ToolCategory.WEB:
      return Icon.Globe;
    default:
      return Icon.WrenchScrewdriver;
  }
}
