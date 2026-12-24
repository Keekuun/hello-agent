import { useCallback } from "react";
import { Transforms } from "slate";
import { ReactEditor, useSlateStatic } from "slate-react";
import type { BlockElement } from "@hello-agent/shared";

/** 返回一个函数，用来修改当前块的属性（勾选状态、表格内容等） */
export function useUpdateBlock(element: BlockElement) {
  const editor = useSlateStatic();
  return useCallback(
    (props: Partial<BlockElement>) => {
      Transforms.setNodes(editor, props, {
        at: ReactEditor.findPath(editor, element),
      });
    },
    [editor, element],
  );
}
