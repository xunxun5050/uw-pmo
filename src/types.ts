export const EPIC_STATUSES = ['진행 전', '진행 중', '지연 위험', '지연', '완료'] as const;
export const ISSUE_STATUSES = ['접수', '진행 중', '답변 완료', '종결', '보류'] as const;
export const PRIORITIES = ['긴급', '높음', '보통', '낮음'] as const;
export const COMPANIES = ['코리아엑스퍼트', 'SI', '재보험사', '보험사 현업', '보험사 IT'] as const;
export const ISSUE_TYPES = ['질의', '이슈', '결정', '변경요청'] as const;
export const ISSUE_PREFIX: Record<IssueType, string> = { 질의: 'Q', 이슈: 'I', 결정: 'D', 변경요청: 'C' };

/** RACI 표의 주체 열 */
export const PARTIES = [
  { key: 'biz', label: '현업', full: '보험사 현업' },
  { key: 'it', label: 'IT', full: '보험사 IT(통합)' },
  { key: 'ke', label: 'KE', full: '코리아엑스퍼트' },
  { key: 'si', label: 'SI', full: 'SI' },
  { key: 're', label: '재보험', full: '재보험사' }
] as const;
export const RACI_CYCLE = ['A/R', 'A', 'R', 'C', 'I', ''] as const;

export type EpicStatus = (typeof EPIC_STATUSES)[number];
export type IssueStatus = (typeof ISSUE_STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type IssueType = (typeof ISSUE_TYPES)[number];
export type PartyKey = (typeof PARTIES)[number]['key'];
export type Raci = (typeof RACI_CYCLE)[number];

export interface Sprint {
  id: string;
  no: number;
  start: string;
  end: string;
  goal: string;
  result: string;
  retro: string;
}

export interface Epic {
  id: string;
  name: string;
  owner: string;
  status: EpicStatus;
  /** 선행 EPIC ID 목록 (후행은 선행에서 역산) */
  preds: string[];
  start: string;
  end: string;
  dod: string;
  sprint: string;
  progress: number;
  note: string;
  sprints: Sprint[];
}

export interface Milestone {
  id: string;
  name: string;
  date: string;
}

export interface Issue {
  id: string;
  type: IssueType;
  title: string;
  status: IssueStatus;
  priority: Priority;
  from: string;
  assignee: string;
  due: string;
  body: string;
  impact: string;
  answer: string;
  created: string;
  closed: string;
  epicId: string;
}

export interface RaciRow {
  id: string;
  area: string;
  task: string;
  roles: Record<PartyKey, Raci>;
  boundary: boolean;
  note: string;
}

export interface Decision {
  text: string;
  issueId?: string;
}

export interface Meeting {
  id: string;
  date: string;
  title: string;
  attendees: string[];
  notes: string;
  decisions: Decision[];
}

export interface Settings {
  theme: 'system' | 'light' | 'dark';
  projectStart: string;
  projectEnd: string;
}

export interface AppState {
  version: number;
  updatedAt: string;
  settings: Settings;
  epics: Epic[];
  milestones: Milestone[];
  issues: Issue[];
  raci: RaciRow[];
  meetings: Meeting[];
}
