/** Internal exact alignment; zero dependencies and bounded table storage. */
export type LineEdit =
  | { op: "equal"; beforeIndex: number; afterIndex: number }
  | { op: "remove"; beforeIndex: number }
  | { op: "add"; afterIndex: number };

// This selects an algorithm, never rejects an input or changes its answer.
const DIRECTION_BYTES = 8 * 1024 * 1024;

/**
 * The shared file core's packed directions, with exact low-memory traceback
 * instead of its coarse fallback. The third argument is internal/test-only.
 */
export function alignLines(before: string[], after: string[], tableBytes = DIRECTION_BYTES): LineEdit[] {
  const n = before.length, m = after.length;
  let start = 0;
  while (start < n && start < m && before[start] === after[start]) start++;
  let endB = n, endA = m;
  while (endB > start && endA > start && before[endB - 1] === after[endA - 1]) { endB--; endA--; }
  const ops: LineEdit[] = [];
  for (let i = 0; i < start; i++) ops.push({op: "equal", beforeIndex: i, afterIndex: i});
  const remove = removalTable(before, after, start, endB, endA, tableBytes);
  let i = start, j = start;
  // Walk the full arrays, including the common tail: forcing that tail to pair
  // with the last occurrence would change the old deletion-first tie choices.
  while (i < n && j < m) {
    if (before[i] === after[j]) { ops.push({op: "equal", beforeIndex: i++, afterIndex: j++}); continue; }
    const takeBefore = i < endB && j < endA ? remove(i, j) : n - i >= m - j;
    if (takeBefore) ops.push({op: "remove", beforeIndex: i++});
    else ops.push({op: "add", afterIndex: j++});
  }
  while (i < n) ops.push({op: "remove", beforeIndex: i++});
  while (j < m) ops.push({op: "add", afterIndex: j++});
  return ops;
}

function removalTable(before: string[], after: string[], start: number, endB: number, endA: number, tableBytes: number): (i: number, j: number) => boolean {
  if (start === endB || start === endA) return () => true;
  const inAfter = new Set(after.slice(start, endA));
  const ids = new Map<string, number>();
  const rowOf = new Int32Array(endB - start).fill(-1), rowIds: number[] = [];
  for (let i = start; i < endB; i++) {
    const text = before[i]!;
    if (!inAfter.has(text)) continue;
    let id = ids.get(text);
    if (id === undefined) ids.set(text, id = ids.size);
    rowOf[i - start] = rowIds.length;
    rowIds.push(id);
  }
  const colOf = new Int32Array(endA - start), colIds: number[] = [];
  for (let j = start; j < endA; j++) {
    colOf[j - start] = colIds.length;
    const id = ids.get(after[j]!);
    if (id !== undefined) colIds.push(id);
  }
  const rows = rowIds.length, cols = colIds.length, stride = Math.ceil(cols / 8);
  if (rows * stride > tableBytes) {
    // Keep unshared tokens here: although they add no LCS length, they affect
    // deletion-first ties before the next equal token in the original arrays.
    const consumedAt = consumptionColumns(before.slice(start, endB), after.slice(start, endA));
    return (i, j) => j - start >= consumedAt[i - start]!;
  }
  const bits = new Uint8Array(rows * stride), colId = Int32Array.from(colIds);
  let below = new Uint32Array(cols + 1), row = new Uint32Array(cols + 1);
  for (let r = rows - 1; r >= 0; r--) {
    const id = rowIds[r]!, base = r * stride;
    for (let c = cols - 1; c >= 0; c--) {
      const length = id === colId[c] ? below[c + 1]! + 1 : Math.max(below[c]!, row[c + 1]!);
      row[c] = length;
      if (length === below[c]) bits[base + (c >> 3)]! |= 1 << (c & 7);
    }
    [below, row] = [row, below];
  }
  return (i, j) => {
    const r = rowOf[i - start]!, c = colOf[j - start]!;
    return r < 0 || c === cols || (bits[r * stride + (c >> 3)]! & (1 << (c & 7))) !== 0;
  };
}

/** Column at which each row is consumed on the exact old canonical path. */
function consumptionColumns(a: string[], b: string[]): Uint32Array {
  const consumed = new Uint32Array(a.length);
  function visit(as: number, ae: number, bs: number, be: number): void {
    while (as < ae && bs < be && a[as] === b[bs]) { consumed[as++] = bs++; }
    if (as === ae) return;
    if (bs === be) { for (let i = as; i < ae; i++) consumed[i] = be; return; }
    if (ae - as === 1) {
      let match = bs;
      while (match < be && a[as] !== b[match]) match++;
      consumed[as] = match === be ? bs : match;
      return;
    }
    const mid = as + Math.floor((ae - as) / 2);
    const split = crossingColumn(a, b, as, ae, bs, be, mid);
    visit(as, mid, bs, split);
    visit(mid, ae, split, be);
  }
  visit(0, a.length, 0, b.length);
  return consumed;
}

/**
 * Track the canonical path's first crossing of the middle row while computing
 * suffix lengths. A plain Hirschberg tie on lengths alone is insufficient:
 * equal-length paths can produce a different patch. These four linear rows
 * leave scope before recursing; depth is logarithmic in the number of rows.
 */
function crossingColumn(a: string[], b: string[], as: number, ae: number, bs: number, be: number, mid: number): number {
  const width = be - bs;
  let below = new Uint32Array(width + 1), row = new Uint32Array(width + 1);
  let belowCross = new Uint32Array(width + 1), rowCross = new Uint32Array(width + 1);
  for (let i = ae - 1; i >= as; i--) {
    row[width] = 0;
    rowCross[width] = width;
    for (let j = width - 1; j >= 0; j--) {
      const equal = a[i] === b[bs + j];
      row[j] = equal ? below[j + 1]! + 1 : Math.max(below[j]!, row[j + 1]!);
      if (i === mid) rowCross[j] = j;
      else if (i < mid) rowCross[j] = equal ? belowCross[j + 1]! : below[j]! >= row[j + 1]! ? belowCross[j]! : rowCross[j + 1]!;
    }
    [below, row] = [row, below];
    [belowCross, rowCross] = [rowCross, belowCross];
  }
  return bs + belowCross[0]!;
}
