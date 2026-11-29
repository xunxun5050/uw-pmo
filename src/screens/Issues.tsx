import { useStore } from '../store';
import { useUI } from '../ui-context';
import { Badge, Empty } from '../components/ui';
import { COMPANIES, ISSUE_STATUSES, ISSUE_TYPES } from '../types';
import { fmtMD, isOpenIssue, isOverdueIssue, todayStr } from '../utils';

export interface IssueFilters {
  type: string;
  status: string; // '' | '미종결' | 상태값
  company: string;
  overdue: boolean;
  q: string;
}
export const defaultIssueFilters: IssueFilters = { type: '', status: '', company: '', overdue: false, q: '' };

const PRI_ORDER = { 긴급: 0, 높음: 1, 보통: 2, 낮음: 3 } as const;

export function Issues({ filters, setFilters }: { filters: IssueFilters; setFilters: (f: IssueFilters) => void }) {
  const { state } = useStore();
  const ui = useUI();
  const today = todayStr();
  const f = filters;
  const set = (p: Partial<IssueFilters>) => setFilters({ ...f, ...p });

  const list = state.issues
    .filter((i) => !f.type || i.type === f.type)
    .filter((i) => !f.status || (f.status === '미종결' ? isOpenIssue(i) : i.status === f.status))
    .filter((i) => !f.company || i.from === f.company || i.assignee === f.company)
    .filter((i) => !f.overdue || isOverdueIssue(i, today))
    .filter((i) => !f.q || `${i.id} ${i.title} ${i.body} ${i.answer}`.toLowerCase().includes(f.q.toLowerCase()))
    .sort((a, b) => {
      const oa = isOverdueIssue(a, today) ? 0 : 1, ob = isOverdueIssue(b, today) ? 0 : 1;
      if (oa !== ob) return oa - ob;
      const ca = isOpenIssue(a) ? 0 : 1, cb = isOpenIssue(b) ? 0 : 1;
      if (ca !== cb) return ca - cb;
      return PRI_ORDER[a.priority] - PRI_ORDER[b.priority] || (a.due || '9').localeCompare(b.due || '9');
    });

  const active = f.type || f.status || f.company || f.overdue || f.q;

  return (
    <div className="page">
      <div className="filters">
        <input className="search" placeholder="검색 (ID·제목·내용)" value={f.q} onChange={(e) => set({ q: e.target.value })} />
        <div className="filter-row">
          <select value={f.type} onChange={(e) => set({ type: e.target.value })}>
            <option value="">구분 전체</option>
            {ISSUE_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
          <select value={f.status} onChange={(e) => set({ status: e.target.value })}>
            <option value="">상태 전체</option>
            <option value="미종결">미종결(답변 전)</option>
            {ISSUE_STATUSES.map((t) => <option key={t}>{t}</option>)}
          </select>
          <select value={f.company} onChange={(e) => set({ company: e.target.value })}>
            <option value="">업체 전체</option>
            {COMPANIES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-row">
          <button className={'chip' + (f.overdue ? ' on danger' : '')} onClick={() => set({ overdue: !f.overdue })}>기한 초과만</button>
          {active && <button className="chip" onClick={() => setFilters(defaultIssueFilters)}>필터 초기화</button>}
          <span className="grow" />
          <span className="muted small">{list.length}건</span>
        </div>
      </div>

      {list.length === 0 && <Empty>조건에 맞는 항목이 없습니다.</Empty>}
      {list.map((i) => {
        const od = isOverdueIssue(i, today);
        return (
          <button key={i.id} className={'card issue-card' + (od ? ' overdue' : '') + (isOpenIssue(i) ? '' : ' closed')} onClick={() => ui.openIssue(i.id)}>
            <div className="ec-top">
              <span className={'mono' + (od ? ' text-red' : '')}>{i.id}</span>
              <b className="grow ellipsis">{i.title}</b>
              <Badge>{i.status}</Badge>
            </div>
            <div className="ec-meta">
              <Badge>{i.priority}</Badge>
              <span>{i.from || '-'} → {i.assignee || '-'}</span>
              {i.due && <span className={od ? 'text-red' : ''}>기한 {fmtMD(i.due)}{od ? ' 초과' : ''}</span>}
              {i.epicId && <span>{i.epicId}</span>}
            </div>
          </button>
        );
      })}

      <button className="fab" onClick={() => ui.openIssue()} aria-label="새 항목 등록">＋</button>
    </div>
  );
}
