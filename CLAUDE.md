# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

Raycast 开发者工具集合插件（Dev Helper），将时间戳转换、JSON 格式化、哈希生成、Base64 编解码等常用开发工具整合在一个扩展中。采用统一列表启动器 + 快捷无界面命令的架构，避免 Raycast 命令面板过于拥挤。

## 语言要求

所有对话使用中文，所有落地文档（CLAUDE.md、SPEC.md、注释等）同样使用中文。

## 常用命令

```bash
npm run dev          # 启动 Raycast 开发模式（热更新）
npm run build        # 编译到 dist/ 目录
npm run lint         # ESLint 检查
npm run fix-lint     # ESLint 自动修复
npx tsc --noEmit     # 仅类型检查，不输出文件
```

## 架构

### 命令注册

`package.json` 的 `commands` 数组定义了 6 个命令，每个 `name` 字段直接映射到 `src/` 下的同名文件：
- `search-tools`（view 模式）→ 主启动器，可搜索的工具列表
- 5 个 `no-view` 命令（`uuid-gen`、`timestamp-now`、`json-format-selection`、`base64-encode-selection`、`base64-decode-selection`）→ 快速操作，读入选中的文本/剪贴板 → 处理 → 复制结果 + 显示 HUD

### 工具注册表

`src/shared/tool-definitions.ts` 是核心注册表。每个工具定义包含 `id`、`name`、`category`、`keywords`、`actionType`。`search-tools.tsx` 的 List 视图从此读取，按分类筛选、按关键词搜索。**新增工具必须在此注册。**

### 输入管道（所有工具共用）

`src/shared/input-utils.tsx` — 三级回退：
1. `getSelectedText()` — 读取前最应用的选中文本
2. `Clipboard.readText()` — 回退到剪贴板
3. 返回 `null` — 由调用方显示空 Form

### 输出管道（所有工具共用）

`src/shared/output-utils.tsx` — 统一的结果展示规范：
- `CopyAction`：复制结果（⌘⏎）
- `PasteAction`：粘贴结果（⌘⇧⏎）
- `markdownCodeBlock`：将内容格式化为围栏代码块

### 工具组件模式

每个工具接受可选的 `input?: string` prop（由启动器预填），然后：

1. 如果有 `input` 且工具是 `actionType: "detail"` → 直接处理并显示 Detail
2. 如果有 `input` 且工具是 `actionType: "form"` → 预填 Form 字段，提交后 push Detail
3. 如果无 `input` → 显示空 Form 或手动输入界面

工具内部使用 `useNavigation().push()` 从 Form 导航到结果 Detail 视图。处理逻辑是纯函数，与 UI 组件分离。

### 导航流程

```
search-tools (List)
  └─ 选择工具 → getInput() 预检
       ├─ 有内容 → push <ToolComponent input={text} />
       └─ 无内容 → push <ToolComponent input={undefined} />
                     └─ Form 提交 → push <ResultComponent />
```

## 新增工具的标准步骤

1. 在 `src/shared/tool-definitions.ts` 添加 `ToolDefinition` 条目
2. 在 `src/tools/` 创建 `<tool-id>.tsx`，导出接受 `{ input?: string }` 的默认组件
3. 在 `src/search-tools.tsx` 的 `ToolComponents` 映射中注册
4. 工具内使用 `src/shared/output-utils.tsx` 的 `CopyAction`、`PasteAction`、`markdownCodeBlock` 保持 UI 一致
5. 如需快捷命令，在 `src/` 创建 no-view `.ts` 文件，并在 `package.json` 注册

## 编码约束

- **运行时依赖** — 除 `@raycast/api` 和 `@raycast/utils` 外，引入了 `sm-crypto`（国密 SM2/SM3/SM4）和 `cronstrue`（Cron 解析）。其他加密/哈希/编码仍使用 Node.js 内建模块（`crypto`、`Buffer`）
- **@raycast/api 1.104+** — `ActionPanel` 和 `Action.SubmitForm` 作为顶层导入使用（不是 `Form.ActionPanel`）。`Detail` 组件不接受 `children` prop，仅通过 `markdown` 和 `metadata` 渲染内容
- **TypeScript 严格模式** — `tsconfig.json` 启用 `strict: true`
- **图标枚举** — 使用 `Icon` 枚举（如 `Icon.Calendar`、`Icon.Code`）。无 `Icon.Wrench`，使用 `Icon.WrenchScrewdriver` 代替
- **esbuild 构建** — Raycast 使用 esbuild 打包，`search-tools.tsx` 的工具导入必须用静态 `import`，不能使用 `require()`
- **第三方库类型** — `sm-crypto` 无官方 TypeScript 类型，声明文件位于 `src/types/sm-crypto.d.ts`

## 故障排查

- npm install 报 403：指定官方源 `npm install --registry https://registry.npmjs.org`
- `npm run dev` 报 EPERM：需要关闭沙箱运行（Raycast CLI 需写入 PID 文件）
- 类型检查报 `Cannot find module './tools/xxx'`：确认该文件存在且 `search-tools.tsx` 中有对应静态 import
