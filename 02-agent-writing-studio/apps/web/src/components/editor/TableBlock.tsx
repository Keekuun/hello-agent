"use client";

import { useReadOnly } from "slate-react";
import type { BlockElement } from "@hello-agent/shared";
import {
  addTableColumn,
  addTableRow,
  canRemoveTableColumn,
  canRemoveTableRow,
  createTableRows,
  MAX_TABLE_COLUMNS,
  MAX_TABLE_ROWS,
  removeTableColumn,
  removeTableRow,
  setTableCell,
} from "@/lib/slate/table";
import { BlockTextInput } from "./BlockTextInput";
import { useUpdateBlock } from "./useUpdateBlock";

export function TableBlock({ element }: { element: BlockElement }) {
  const readOnly = useReadOnly();
  const updateBlock = useUpdateBlock(element);
  const rows = element.rows?.length ? element.rows : createTableRows();

  const actions = [
    {
      label: "+ 行",
      disabled: rows.length >= MAX_TABLE_ROWS,
      apply: addTableRow,
    },
    {
      label: "+ 列",
      disabled: rows[0].length >= MAX_TABLE_COLUMNS,
      apply: addTableColumn,
    },
    {
      label: "− 行",
      title: "删除最后一行（需先清空）",
      disabled: !canRemoveTableRow(rows),
      apply: removeTableRow,
    },
    {
      label: "− 列",
      title: "删除最后一列（需先清空）",
      disabled: !canRemoveTableColumn(rows),
      apply: removeTableColumn,
    },
  ];

  return (
    <div contentEditable={false} className="relative">
      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="w-full border-collapse text-sm">
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex} className={rowIndex === 0 ? "bg-zinc-50" : ""}>
                {row.map((cell, columnIndex) => (
                  <td
                    key={columnIndex}
                    className="min-w-24 border border-zinc-200 p-0"
                  >
                    <BlockTextInput
                      value={cell}
                      aria-label={`第 ${rowIndex + 1} 行第 ${columnIndex + 1} 列`}
                      placeholder={rowIndex === 0 ? "表头" : ""}
                      onValueChange={(value) =>
                        updateBlock({
                          rows: setTableCell(rows, rowIndex, columnIndex, value),
                        })
                      }
                      className={`w-full bg-transparent px-3 py-1.5 outline-none placeholder:text-zinc-300 focus:bg-blue-50 ${
                        rowIndex === 0 ? "font-semibold" : ""
                      }`}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!readOnly && (
        <div className="mt-1 flex select-none gap-1">
          {actions.map((action) => (
            <button
              key={action.label}
              type="button"
              title={action.title}
              disabled={action.disabled}
              onClick={() => updateBlock({ rows: action.apply(rows) })}
              className="rounded px-2 py-0.5 text-xs text-zinc-500 hover:bg-zinc-100 disabled:opacity-40"
            >
              {action.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
