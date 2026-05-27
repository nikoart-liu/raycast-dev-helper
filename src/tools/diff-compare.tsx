import { Form, ActionPanel, Action, Detail, useNavigation, showToast, Toast } from "@raycast/api";
import { useState } from "react";
import { CopyAction, markdownCodeBlock } from "../shared/output-utils";

type DiffLine = { type: "same" | "added" | "removed"; text: string };

function computeDiff(oldLines: string[], newLines: string[]): DiffLine[] {
  const m = oldLines.length;
  const n = newLines.length;

  // LCS DP table
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (oldLines[i - 1] === newLines[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  // Backtrack to produce diff
  const result: DiffLine[] = [];
  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && oldLines[i - 1] === newLines[j - 1]) {
      result.unshift({ type: "same", text: oldLines[i - 1] });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      result.unshift({ type: "added", text: newLines[j - 1] });
      j--;
    } else {
      result.unshift({ type: "removed", text: oldLines[i - 1] });
      i--;
    }
  }

  return result;
}

interface DiffCompareProps {
  input?: string;
}

export default function DiffCompare({ input }: DiffCompareProps) {
  const { push } = useNavigation();
  const [original, setOriginal] = useState(input || "");
  const [modified, setModified] = useState("");

  function handleSubmit() {
    if (!original && !modified) {
      showToast({ style: Toast.Style.Failure, title: "至少填写一边文本" });
      return;
    }
    const oldLines = original.split("\n");
    const newLines = modified.split("\n");
    const diff = computeDiff(oldLines, newLines);
    push(<DiffResult diff={diff} oldLen={oldLines.length} newLen={newLines.length} />);
  }

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm title="比较差异" onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextArea
        id="original"
        title="原始文本"
        placeholder="粘贴原始文本..."
        value={original}
        onChange={setOriginal}
      />
      <Form.Separator />
      <Form.TextArea
        id="modified"
        title="对比文本"
        placeholder="粘贴对比文本..."
        value={modified}
        onChange={setModified}
      />
    </Form>
  );
}

function DiffResult({ diff, oldLen, newLen }: { diff: DiffLine[]; oldLen: number; newLen: number }) {
  const added = diff.filter((d) => d.type === "added").length;
  const removed = diff.filter((d) => d.type === "removed").length;

  const lines = diff.map((d) => {
    switch (d.type) {
      case "added":
        return `+ ${d.text}`;
      case "removed":
        return `- ${d.text}`;
      default:
        return `  ${d.text}`;
    }
  });

  const markdown = [
    "# Diff 对比结果",
    "",
    `原始 **${oldLen}** 行 → 修改 **${newLen}** 行 | +${added} −${removed}`,
    "",
    lines.length > 0 ? markdownCodeBlock(lines.join("\n"), "diff") : "(无差异)",
  ].join("\n");

  return (
    <Detail
      markdown={markdown}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label title="原始行数" text={String(oldLen)} />
          <Detail.Metadata.Label title="修改行数" text={String(newLen)} />
          <Detail.Metadata.Separator />
          <Detail.Metadata.Label title="新增" text={`+${added}`} />
          <Detail.Metadata.Label title="删除" text={`−${removed}`} />
        </Detail.Metadata>
      }
      actions={
        <ActionPanel>
          <CopyAction content={lines.join("\n")} title="复制 Diff 结果" />
        </ActionPanel>
      }
    />
  );
}
