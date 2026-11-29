import { useStore } from '../store';
import { useUI } from '../ui-context';
import { Badge } from '../components/ui';
import { depWarnings, fmtMD, predDelayed, scheduleFlag, successors, todayStr } from '../utils';
import type { Epic } from '../types';

export function Epics() {
  const { state, update } = useStore();
  const ui = useUI();
  const today = todayStr();

  const add = () => {
    const max = state.epics.reduce((m, e) => Math.max(m, Number(e.id.slice(1)) || 0), 0);
    const id = `E${String(max + 1).padStart(2, '0')}`;
    const last = state.epics[state.epics.length - 1];
    const e: Epic = {
      id, name: '새 EPIC', owner: '', status: '진행 전', preds: [], start: last?.start ?? today, end: last?.end ?? today,
      dod: '', sprint: '', progress: 0, note: '', sprints: []
    };
    update((s) => ({ ...s, epics: [...s.epics, e] }));
    ui.openEpic(id);
  };

  return (
    <div className="page">
      {state.epics.map((e) => {
        const flag = scheduleFlag(e, today);
        const warns = depWarnings(state.epics, e);
        const succ = successors(state.epics, e.id);
        const issues = state.issues.filter((i) => i.epicId === e.id && i.status !== '종결').length;
        return (
          <button key={e.id} className="card epic-card" onClick={() => ui.openEpic(e.id)}>
            <div className="ec-top">
              <span className="mono">{e.id}</span>
              <b className="grow ellipsis">{e.name}</b>
              <Badge>{e.status}</Badge>
            </div>
            <div className="ec-meta">
              <span>{e.owner || '주체 미정'}</span>
              <span>{fmtMD(e.start)}~{fmtMD(e.end)}</span>
              {e.sprint && <span>현재 {e.sprint}</span>}
            </div>
            <div className="meter"><div style={{ width: `${e.progress}%` }} /></div>
            <div className="ec-meta">
              <span>{e.progress}%</span>
              <span>선행 {e.preds.join(',') || '-'}</span>
              <span>후행 {succ.join(',') || '-'}</span>
              {issues > 0 && <span>이슈 {issues}</span>}
            </div>
            {(flag || predDelayed(state.epics, e) || warns.length > 0 || e.note) && (
              <div className="badges-row">
                {predDelayed(state.epics, e) && <Badge tone="b-red">선행 지연</Badge>}
                {flag && <Badge tone="b-orange">{flag}</Badge>}
                {warns.filter((w) => w.kind === 'error').map((w) => <Badge key={w.pred} tone="b-red">⚠ {w.pred}보다 먼저 시작</Badge>)}
                {e.note && <span className="muted small ellipsis">{e.note}</span>}
              </div>
            )}
          </button>
        );
      })}
      <button className="btn block" onClick={add}>+ EPIC 추가</button>
    </div>
  );
}
