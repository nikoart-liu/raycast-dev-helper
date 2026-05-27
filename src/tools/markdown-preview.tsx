import { Form, ActionPanel, Action, Detail, useNavigation, showToast, Toast } from "@raycast/api";
import { useState } from "react";
import { CopyAction } from "../shared/output-utils";

interface MarkdownPreviewProps {
  input?: string;
}

export default function MarkdownPreview({ input }: MarkdownPreviewProps) {
  const { push } = useNavigation();
  const [value, setValue] = useState(input || "");

  function handleSubmit() {
    if (!value.trim()) {
      showToast({ style: Toast.Style.Failure, title: "请输入 Markdown 内容" });
      return;
    }
    push(<MarkdownResult markdown={value} />);
  }

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm title="预览" onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextArea
        id="input"
        title="Markdown"
        placeholder="输入 Markdown 文本..."
        value={value}
        onChange={setValue}
        enableMarkdown={false}
      />
    </Form>
  );
}

function MarkdownResult({ markdown }: { markdown: string }) {
  const { pop } = useNavigation();

  return (
    <Detail
      markdown={markdown}
      actions={
        <ActionPanel>
          <Action title="返回编辑" shortcut={{ modifiers: ["cmd"], key: "e" }} onAction={pop} />
          <CopyAction content={markdown} title="复制 Markdown 源码" />
        </ActionPanel>
      }
    />
  );
}
