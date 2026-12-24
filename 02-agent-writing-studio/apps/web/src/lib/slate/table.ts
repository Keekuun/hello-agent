export type TableRows = string[][];

export const MAX_TABLE_ROWS = 50;
export const MAX_TABLE_COLUMNS = 10;
const MIN_TABLE_ROWS = 2;
const MIN_TABLE_COLUMNS = 1;
const DEFAULT_ROWS = 3;
const DEFAULT_COLUMNS = 3;

const DIVIDER_CELL = /^:?-+:?$/;

/** 第一行是表头 */
export function createTableRows(firstCell = ""): TableRows {
  const rows = Array.from({ length: DEFAULT_ROWS }, () =>
    Array<string>(DEFAULT_COLUMNS).fill(""),
  );
  rows[0][0] = firstCell;
  return rows;
}

export function setTableCell(
  rows: TableRows,
  rowIndex: number,
  columnIndex: number,
  value: string,
): TableRows {
  return rows.map((row, r) =>
    r === rowIndex ? row.map((cell, c) => (c === columnIndex ? value : cell)) : row,
  );
}

export function addTableRow(rows: TableRows): TableRows {
  if (rows.length >= MAX_TABLE_ROWS) return rows;
  return [...rows, Array<string>(rows[0].length).fill("")];
}

export function addTableColumn(rows: TableRows): TableRows {
  if (rows[0].length >= MAX_TABLE_COLUMNS) return rows;
  return rows.map((row) => [...row, ""]);
}

/** 只允许删除空的最后一行，避免误删内容 */
export function canRemoveTableRow(rows: TableRows): boolean {
  return (
    rows.length > MIN_TABLE_ROWS && rows[rows.length - 1].every((cell) => !cell)
  );
}

/** 只允许删除空的最后一列，避免误删内容 */
export function canRemoveTableColumn(rows: TableRows): boolean {
  return (
    rows[0].length > MIN_TABLE_COLUMNS &&
    rows.every((row) => !row[row.length - 1])
  );
}

export function removeTableRow(rows: TableRows): TableRows {
  return canRemoveTableRow(rows) ? rows.slice(0, -1) : rows;
}

export function removeTableColumn(rows: TableRows): TableRows {
  return canRemoveTableColumn(rows) ? rows.map((row) => row.slice(0, -1)) : rows;
}

function rowToMarkdown(cells: string[]): string {
  const escaped = cells.map((cell) =>
    cell.replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/\r?\n/g, " "),
  );
  return `| ${escaped.join(" | ")} |`;
}

export function tableToMarkdown(rows: TableRows): string {
  const [header, ...body] = rows;
  return [
    rowToMarkdown(header),
    rowToMarkdown(header.map(() => "---")),
    ...body.map(rowToMarkdown),
  ].join("\n");
}

function parseRow(line: string | undefined): string[] | null {
  const trimmed = line?.trim();
  if (!trimmed || !/^\|.*\|$/.test(trimmed)) return null;
  // 单元格里的 \| 和 \\ 是转义字符，不能当成分隔符
  const cells: string[] = [];
  let cell = "";
  for (let index = 1; index < trimmed.length; index++) {
    const char = trimmed[index];
    if (char === "\\" && /[|\\]/.test(trimmed[index + 1] ?? "")) {
      cell += trimmed[++index];
    } else if (char === "|") {
      cells.push(cell.trim());
      cell = "";
    } else {
      cell += char;
    }
  }
  return cells;
}

/** 从 startIndex 开始读取 markdown 表格；不是表格，或超出行列上限时返回 null */
export function parseMarkdownTable(
  lines: string[],
  startIndex: number,
): { rows: TableRows; nextIndex: number } | null {
  const header = parseRow(lines[startIndex]);
  const divider = parseRow(lines[startIndex + 1]);
  if (
    !header?.length ||
    header.length > MAX_TABLE_COLUMNS ||
    divider?.length !== header.length ||
    !divider.every((cell) => DIVIDER_CELL.test(cell))
  ) {
    return null;
  }

  const rows: TableRows = [header];
  let nextIndex = startIndex + 2;
  for (;;) {
    const cells = parseRow(lines[nextIndex]);
    if (!cells) break;
    rows.push(header.map((_, column) => cells[column] ?? ""));
    nextIndex += 1;
  }
  if (rows.length > MAX_TABLE_ROWS) return null;
  return { rows, nextIndex };
}
