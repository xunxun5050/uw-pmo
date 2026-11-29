import { createContext, useContext } from 'react';
import type { IssueType } from './types';

export type Tab = 'home' | 'gantt' | 'epics' | 'issues' | 'raci';

export interface UI {
  setTab: (t: Tab) => void;
  openEpic: (id: string) => void;
  /** id 없으면 새 항목. type/epicId는 새 항목 기본값 */
  openIssue: (id?: string, preset?: { type?: IssueType; epicId?: string }) => void;
  issueFilter: (f: { overdue?: boolean }) => void;
}

export const UICtx = createContext<UI | null>(null);
export const useUI = () => {
  const c = useContext(UICtx);
  if (!c) throw new Error('UI missing');
  return c;
};
