import type { Plan } from "./model";
import { validCurrent, decode, snapshot } from "./archive";

const key = "ark-v1";
let baseline: string | null;
function read() {
  try {
    baseline = localStorage.getItem(key);
  } catch {
    return { denied: true };
  }
  if (baseline === null) return {};
  try {
    const { p, stock } = decode(JSON.parse(baseline));
    return { p, stock };
  } catch {
    // 保留无法解析的原文，直到用户明确恢复备份。
  }
  return { unreadable: true, raw: baseline };
}
export const saved = read();
export type SaveStatus = "saved" | "conflict" | "failed";

export function changedElsewhere() {
  try {
    return localStorage.getItem(key) !== baseline;
  } catch {
    return false;
  }
}

// 同一页连续编辑时只写最新快照，所有等待者共享实际写入结果。
let pending: { next: string; result: Promise<SaveStatus>; finish: () => void } | undefined;
export function flushPending() {
  // 退出时无法等锁回调，仍执行相同的快照检查。
  pending?.finish();
}

function write(next: string): SaveStatus {
  try {
    if (localStorage.getItem(key) !== baseline) return "conflict";
    if (next !== baseline) localStorage.setItem(key, next);
    baseline = next;
    return "saved";
  } catch {
    return "failed";
  }
}

export function persist(p: Plan, stock: Record<string, number>): Promise<SaveStatus> {
  const data = { p, stock };
  if (!validCurrent(data)) return Promise.resolve("failed");
  const next = JSON.stringify(snapshot(data));
  if (pending) {
    pending.next = next;
    return pending.result;
  }
  let resolve!: (status: SaveStatus) => void;
  const result = new Promise<SaveStatus>((done) => {
    resolve = done;
  });
  function finish() {
    if (pending?.result !== result) return;
    const status = write(pending.next);
    pending = undefined;
    resolve(status);
  }
  pending = { next, result, finish };
  try {
    if (navigator.locks) void navigator.locks.request(key, finish).catch(finish);
    else finish();
  } catch {
    finish();
  }
  return result;
}
