import type { AppState, Epic, Issue, IssueType } from './types';
import { ISSUE_PREFIX } from './types';

const DAY = 86400000;

/** 'YYYY-MM-DD' → UTC 자정 기준 ms (시간대 영향 없음) */
export const toMs = (d: string) => {
  const [y, m, dd] = d.split('-').map(Number);
  return Date.UTC(y, m - 1, dd);
};
export const fromMs = (ms: number) => new Date(ms).toISOString().slice(0, 10);
export const addDays = (d: string, n: number) => fromMs(toMs(d) + n * DAY);
export const diffDays = (a: string, b: string) => Math.round((toMs(b) - toMs(a)) / DAY);

export function todayStr() {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
}

/** 해당 날짜가 속한 주의 월요일 */
export const mondayOf = (d: string) => {
  const dow = new Date(toMs(d)).getUTCDay(); // 0=일
  return addDays(d, dow === 0 ? -6 : 1 - dow);
};

export const fmtMD = (d: string) => (d ? `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}` : '');
const DOW = ['일', '월', '화', '수', '목', '금', '토'];
export const fmtFull = (d: string) => `${d.replace(/-/g, '.')} (${DOW[new Date(toMs(d)).getUTCDay()]})`;

export const uid = () => Math.random().toString(36).slice(2, 10);

/* ---------- 도메인 계산 ---------- */

export const isOpenIssue = (i: Issue) => i.status !== '답변 완료' && i.status !== '종결';
export const isOverdueIssue = (i: Issue, today: string) =>
  isOpenIssue(i) && !!i.due && i.due < today;

export function nextIssueId(issues: Issue[], type: IssueType) {
  const p = ISSUE_PREFIX[type];
  const max = issues
    .filter((i) => i.id.startsWith(p + '-'))
    .reduce((m, i) => Math.max(m, Number(i.id.slice(p.length + 1)) || 0), 0);
  return `${p}-${String(max + 1).padStart(3, '0')}`;
}

export const successors = (epics: Epic[], id: string) =>
  epics.filter((e) => e.preds.includes(id)).map((e) => e.id);

export type DepWarn = { pred: string; kind: 'error' | 'overlap' };
/**
 * 의존관계 점검
 *  - error: 선행 EPIC보다 시작이 빠름 (start < 선행 start)
 *  - overlap: 선행 EPIC 종료 전에 시작 (선행 완료 전 착수 — 의도된 병행인지 확인용)
 */
export function depWarnings(epics: Epic[], e: Epic): DepWarn[] {
  const out: DepWarn[] = [];
  for (const pid of e.preds) {
    const p = epics.find((x) => x.id === pid);
    if (!p) continue;
    if (e.start < p.start) out.push({ pred: pid, kind: 'error' });
    else if (e.start <= p.end && p.status !== '완료') out.push({ pred: pid, kind: 'overlap' });
  }
  return out;
}

export const predDelayed = (epics: Epic[], e: Epic) =>
  e.preds.some((pid) => epics.find((x) => x.id === pid)?.status === '지연');

/** 일정상 자동 감지되는 지연 사유 (상태와 별개) */
export function scheduleFlag(e: Epic, today: string): string | null {
  if (e.status === '완료') return null;
  if (e.end < today) return '종료일 경과';
  if (e.status === '진행 전' && e.start < today) return '착수 지연';
  return null;
}

export const isAtRisk = (epics: Epic[], e: Epic, today: string) =>
  e.status === '지연' || e.status === '지연 위험' || !!scheduleFlag(e, today) || (e.status !== '완료' && predDelayed(epics, e));

/** 상태 → 색 토큰 */
export function epicColor(e: Epic, today: string) {
  if (e.status === '완료') return 'var(--green)';
  if (e.status === '지연' || (scheduleFlag(e, today) === '종료일 경과')) return 'var(--red)';
  if (e.status === '지연 위험' || scheduleFlag(e, today)) return 'var(--orange)';
  return 'var(--blue)';
}

/* ---------- 내보내기 ---------- */

export function download(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const csvCell = (v: unknown) => {
  const s = v == null ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
/** 엑셀에서 한글이 깨지지 않도록 BOM 포함 */
export const toCsv = (header: string[], rows: unknown[][]) =>
  '﻿' + [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');

export function issuesCsv(s: AppState) {
  return toCsv(
    ['ID', '구분', '제목', '상태', '우선순위', '요청 업체', '답변 담당', '답변 기한', '내용', '영향 범위', '답변·결정 내용', '등록일', '종결일', '관련 EPIC'],
    s.issues.map((i) => [i.id, i.type, i.title, i.status, i.priority, i.from, i.assignee, i.due, i.body, i.impact, i.answer, i.created, i.closed, i.epicId])
  );
}

export function epicsCsv(s: AppState) {
  return toCsv(
    ['ID', '이름', '수행 주체', '상태', '선행', '후행', '시작', '종료', '완료 기준', '현재 스프린트', '진척률(%)', '리스크·비고', '스프린트 수'],
    s.epics.map((e) => [
      e.id, e.name, e.owner, e.status, e.preds.join(' '), successors(s.epics, e.id).join(' '),
      e.start, e.end, e.dod, e.sprint, e.progress, e.note, e.sprints.length
    ])
  );
}

/** 가져오기 데이터 기본 검증 */
export function validateState(x: unknown): x is AppState {
  const s = x as AppState;
  return !!s && typeof s === 'object' && Array.isArray(s.epics) && Array.isArray(s.issues) &&
    Array.isArray(s.raci) && Array.isArray(s.milestones) && !!s.settings;
}
