# Dev Helper

一个面向开发者的 Raycast 扩展，集成了 25+ 种常用开发工具。通过统一的搜索列表启动，配合快捷无界面命令，避免 Raycast 命令面板过于拥挤。

## 工具列表

### 编解码

| 工具 | 说明 |
|------|------|
| **Base64 编解码** | Base64 编码或解码字符串 |
| **URL 编解码** | URL 编码或解码（encodeURI / encodeURIComponent） |
| **HTML 实体编解码** | HTML 实体编码或解码（`&lt;` ↔ `<` 等） |
| **JWT 解码器** | 解码 JWT Token 的 Header 和 Payload，显示过期状态 |
| **Unicode 字符查询** | 查询 Unicode 码点、HTML 实体、UTF-8/16 编码、Block 浏览 |

### 加解密 & 哈希

| 工具 | 说明 |
|------|------|
| **哈希生成器** | MD5 / SHA1 / SHA256 / SHA512 |
| **AES 加解密** | 对称加密，支持 CBC / GCM，密码派生密钥 |
| **RSA 加解密** | 密钥对生成、公钥加密 / 私钥解密、签名 / 验签 |
| **SM3 哈希** | 国密 SM3 哈希（256 bit） |
| **SM4 加解密** | 国密对称加密，ECB / CBC / CFB / OFB / CTR |
| **SM2 加解密** | 国密非对称加密（GB/T 32918.4）+ 签名 / 验签 |

### 格式化 & 转换

| 工具 | 说明 |
|------|------|
| **JSON 格式化** | 美化、压缩、验证 JSON |
| **Timestamp 时间戳转换** | Unix 时间戳 ↔ 可读日期 |
| **进制转换器** | 二进制、八进制、十进制、十六进制互转 |
| **文本大小写转换** | 大写、小写、驼峰、蛇形、短横线等 7 种格式 |
| **颜色转换器** | HEX ↔ RGB ↔ HSL |
| **文本行处理** | 排序、去重、反转、随机打乱、清理空白、统计 |
| **Diff 文本对比** | 逐行比较两段文本差异，标注新增/删除行 |
| **Markdown 预览** | 输入 Markdown 实时渲染预览效果 |

### Web 工具

| 工具 | 说明 |
|------|------|
| **URL 解析器** | 解析 URL 的 scheme、host、path、query 参数及域名结构 |
| **正则表达式测试器** | 测试正则，显示匹配位置和捕获组 |

### 生成器 & 测试

| 工具 | 说明 |
|------|------|
| **UUID 生成器** | UUID v4 生成，支持批量 |
| **Lorem Ipsum 生成器** | 占位文本（单词、句子、段落） |
| **密码生成器** | 安全随机密码，支持长度/字符集/批量 |
| **Cron 表达式解析** | 解析 Cron 表达式，显示人性化描述 |

## 安装与使用

### 开发模式

```bash
git clone https://github.com/nikoart-liu/raycast-dev-helper.git
cd raycast-dev-helper
npm install --registry https://registry.npmjs.org
npm run dev
```

然后在 Raycast 中搜索 **Dev Tools** 即可打开工具列表。

### 快捷命令

以下命令可直接在 Raycast 中搜索使用，无需打开主界面：

| 命令 | 说明 |
|------|------|
| **Generate UUID** | 生成 UUID v4 并复制到剪贴板 |
| **Current Timestamp** | 复制当前 Unix 时间戳 |
| **Format Selected JSON** | 格式化选中的 JSON 并粘贴回 |
| **Base64 Encode Selection** | Base64 编码选中文本 |
| **Base64 Decode Selection** | Base64 解码选中文本 |

### 使用技巧

- 在任意应用中**选中文本**后打开工具，选中内容自动填入
- 无选中内容时自动回退到**剪贴板**内容
- 结果页统一支持：`⌘⏎` 复制、`⌘⇧⏎` 粘贴到当前应用

## 技术栈

- [Raycast API](https://developers.raycast.com/) — 扩展框架
- [sm-crypto](https://github.com/JuneAndGreen/sm-crypto) — 国密 SM2/SM3/SM4
- [cronstrue](https://github.com/bradymholt/cronstrue) — Cron 表达式解析
- TypeScript 严格模式 + esbuild 构建

所有非国密加解密（AES、RSA、MD5、SHA）均使用 Node.js 内建 `crypto` 模块，零额外依赖。

## 项目结构

```
src/
├── search-tools.tsx              # 主启动器（搜索列表）
├── uuid-gen.ts                   # 快捷命令 × 5
├── timestamp-now.ts
├── json-format-selection.ts
├── base64-encode-selection.ts
├── base64-decode-selection.ts
├── shared/
│   ├── types.ts                  # 共享类型
│   ├── constants.ts              # 常量（HTML 实体、颜色正则等）
│   ├── input-utils.tsx           # 输入管道（选中文本 → 剪贴板 → 空 Form）
│   ├── output-utils.tsx          # 输出管道（CopyAction / PasteAction）
│   ├── tool-definitions.ts       # 工具注册表
│   └── unicode-data.ts           # Unicode Block 定义
├── tools/                        # 25 个工具组件
│   ├── timestamp.tsx
│   ├── json-formatter.tsx
│   ├── hash-generator.tsx
│   ├── base64.tsx
│   ├── aes-encrypt.tsx
│   ├── rsa-encrypt.tsx
│   ├── sm2-encrypt.tsx
│   ├── sm3-hash.tsx
│   ├── sm4-encrypt.tsx
│   ├── uuid-generator.tsx
│   ├── url-encode.tsx
│   ├── url-parser.tsx
│   ├── jwt-decoder.tsx
│   ├── html-entities.tsx
│   ├── number-base.tsx
│   ├── text-case.tsx
│   ├── text-lines.tsx
│   ├── color-converter.tsx
│   ├── regex-tester.tsx
│   ├── lorem-generator.tsx
│   ├── cron-parser.tsx
│   ├── password-generator.tsx
│   ├── diff-compare.tsx
│   ├── markdown-preview.tsx
│   └── unicode-lookup.tsx
└── types/
    └── sm-crypto.d.ts            # sm-crypto 类型声明
```

## 开发命令

```bash
npm run dev          # Raycast 开发模式（热更新）
npm run build        # 编译到 dist/
npm run lint         # ESLint 检查
npm run fix-lint     # ESLint 自动修复
npx tsc --noEmit     # 仅类型检查
```

## 新增工具

1. 在 `src/shared/tool-definitions.ts` 添加 `ToolDefinition` 条目
2. 在 `src/tools/` 创建 `<tool-id>.tsx`，导出默认组件（接受 `{ input?: string }`）
3. 在 `src/search-tools.tsx` 添加静态 import 和 `ToolComponents` 映射
4. 工具内使用 `CopyAction` / `PasteAction` / `markdownCodeBlock` 保持 UI 一致
5. 如需快捷命令，在 `src/` 创建 `.ts` 文件并在 `package.json` 注册
