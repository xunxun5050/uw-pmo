import { useEffect, useMemo, useState } from 'react';
import { useStore } from './store';
import { UICtx, type Tab, type UI } from './ui-context';
import type { IssueType } from './types';
import { Home } from './screens/Home';
import { Gantt } from './screens/Gantt';
import { Epics } from './screens/Epics';
import { Issues, defaultIssueFilters, type IssueFilters } from './screens/Issues';
import { Raci } from './screens/Raci';
import { Meetings } from './screens/Meetings';
import { Settings } from './screens/Settings';
import { EpicEditor } from './components/EpicEditor';
import { IssueEditor } from './components/IssueEditor';

const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'home', label: '홈', icon: '⌂' },
  { key: 'gantt', label: '간트', icon: '▤' },
  { key: 'epics', label: 'EPIC', icon: '◧' },
  { key: 'issues', label: '이슈', icon: '?' },
  { key: 'raci', label: 'R&R', icon: '▦' }
];
const TITLES: Record<Tab, string> = { home: 'UW 엔진 PMO', gantt: '간트', epics: 'EPIC', issues: '이슈·질의 대장', raci: 'R&R (RACI)' };

type IssueOpen = { id?: string; preset?: { type?: IssueType; epicId?: string } };

export function App() {
  const { state } = useStore();
  const [tab, setTab] = useState<Tab>(() => { try { return (sessionStorage.getItem('tab') as Tab) || 'home'; } catch { return 'home'; } });
  const [epicId, setEpicId] = useState<string | null>(null);
  const [issue, setIssue] = useState<IssueOpen | null>(null);
  const [filters, setFilters] = useState<IssueFilters>(defaultIssueFilters);
  const [sheet, setSheet] = useState<'meetings' | 'settings' | null>(null);

  useEffect(() => {
    try { sessionStorage.setItem('tab', tab); } catch { /* ignore */ }
    window.scrollTo(0, 0);
  }, [tab]);

  // 테마
  useEffect(() => {
    const t = state.settings.theme;
    if (t === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = t;
  }, [state.settings.theme]);

  const ui: UI = useMemo(() => ({
    setTab,
    openEpic: (id) => setEpicId(id),
    openIssue: (id, preset) => setIssue({ id, preset }),
    issueFilter: (f) => setFilters({ ...defaultIssueFilters, ...f })
  }), []);

  return (
    <UICtx.Provider value={ui}>
      <header className="topbar">
        <h1>{TITLES[tab]}</h1>
        <button className="icon-btn" onClick={() => setSheet('meetings')} aria-label="회의 메모">회의</button>
        <button className="icon-btn" onClick={() => setSheet('settings')} aria-label="설정·백업">⚙︎</button>
      </header>

      <main>
        {tab === 'home' && <Home />}
        {tab === 'gantt' && <Gantt />}
        {tab === 'epics' && <Epics />}
        {tab === 'issues' && <Issues filters={filters} setFilters={setFilters} />}
        {tab === 'raci' && <Raci />}
      </main>

      <nav className="tabbar">
        {TABS.map((t) => (
          <button key={t.key} className={tab === t.key ? 'on' : ''} onClick={() => setTab(t.key)}>
            <span className="tab-icon">{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>

      {sheet === 'meetings' && <Meetings onClose={() => setSheet(null)} />}
      {sheet === 'settings' && <Settings onClose={() => setSheet(null)} />}
      {epicId && <EpicEditor id={epicId} onClose={() => setEpicId(null)} />}
      {issue && <IssueEditor key={issue.id ?? 'new'} id={issue.id} preset={issue.preset} onClose={() => setIssue(null)} />}
    </UICtx.Provider>
  );
}
