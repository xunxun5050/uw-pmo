import { Fragment, useState } from 'react';
import { useStore } from '../store';
import { Field, Segmented, Sheet } from '../components/ui';
import { PARTIES, RACI_CYCLE, type PartyKey, type Raci as RaciVal, type RaciRow } from '../types';
import { uid } from '../utils';

const next = (v: RaciVal): RaciVal => RACI_CYCLE[(RACI_CYCLE.indexOf(v) + 1) % RACI_CYCLE.length];
const tone = (v: RaciVal) => (v ? 'raci-' + v.replace('/', '') : '');

export function Raci() {
  const { state, update } = useStore();
  const [view, setView] = useState<'card' | 'table'>(() => (window.innerWidth < 600 ? 'card' : 'table'));
  const [onlyBoundary, setOnlyBoundary] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);

  const patchRow = (id: string, p: Partial<RaciRow>) =>
    update((s) => ({ ...s, raci: s.raci.map((r) => (r.id === id ? { ...r, ...p } : r)) }));
  const cycle = (r: RaciRow, k: PartyKey) => patchRow(r.id, { roles: { ...r.roles, [k]: next(r.roles[k]) } });

  const rows = state.raci.filter((r) => !onlyBoundary || r.boundary);
  const addRow = () => {
    const id = 'R' + uid();
    const roles = Object.fromEntries(PARTIES.map((p) => [p.key, ''])) as Record<PartyKey, RaciVal>;
    update((s) => ({ ...s, raci: [...s.raci, { id, area: '기타', task: '새 업무', roles, boundary: false, note: '' }] }));
    setEditing(id);
  };

  // 업무별 A 개수 점검 (A는 하나여야 함)
  const aCount = (r: RaciRow) => PARTIES.filter((p) => r.roles[p.key].startsWith('A')).length;

  return (
    <div className="page">
      <div className="filter-row">
        <Segmented value={view} onChange={setView} options={[{ value: 'card', label: '카드' }, { value: 'table', label: '표' }]} />
        <button className={'chip' + (onlyBoundary ? ' on' : '')} onClick={() => setOnlyBoundary(!onlyBoundary)}>경계 업무만</button>
      </div>
      <p className="muted small">역할 탭: A/R → A → R → C → I → 빈칸 순환. 업무명 탭: 편집. A가 없거나 둘 이상이면 ⚠.</p>

      {view === 'table' ? (
        <div className="raci-table-wrap">
          <table className="raci-table">
            <thead>
              <tr>
                <th className="sticky-col">업무</th>
                {PARTIES.map((p) => <th key={p.key}>{p.label}</th>)}
                <th>경계</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <Fragment key={r.id}>
                  {(i === 0 || rows[i - 1].area !== r.area) && (
                    <tr className="area-row"><td colSpan={PARTIES.length + 2}>{r.area}</td></tr>
                  )}
                  <tr className={r.boundary ? 'boundary' : ''}>
                    <td className="sticky-col task-cell" onClick={() => setEditing(r.id)}>
                      {r.task}{aCount(r) !== 1 && <span className="text-orange"> ⚠</span>}
                    </td>
                    {PARTIES.map((p) => (
                      <td key={p.key} className={'raci-cell ' + tone(r.roles[p.key])} onClick={() => cycle(r, p.key)}>
                        {r.roles[p.key]}
                      </td>
                    ))}
                    <td className="raci-cell" onClick={() => patchRow(r.id, { boundary: !r.boundary })}>{r.boundary ? '✓' : ''}</td>
                  </tr>
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        rows.map((r, i) => (
          <div key={r.id}>
            {(i === 0 || rows[i - 1].area !== r.area) && <div className="sub-title">{r.area}</div>}
            <div className={'card raci-card' + (r.boundary ? ' boundary' : '')}>
              <div className="ec-top" onClick={() => setEditing(r.id)}>
                <b className="grow">{r.task}{aCount(r) !== 1 && <span className="text-orange"> ⚠</span>}</b>
                {r.boundary && <span className="badge b-orange">경계</span>}
              </div>
              <div className="role-chips">
                {PARTIES.map((p) => (
                  <button key={p.key} className={'role-chip ' + tone(r.roles[p.key])} onClick={() => cycle(r, p.key)}>
                    <span className="rc-party">{p.label}</span>
                    <span className="rc-val">{r.roles[p.key] || '·'}</span>
                  </button>
                ))}
              </div>
              {r.note && <div className="muted small">{r.note}</div>}
            </div>
          </div>
        ))
      )}
      <button className="btn block" onClick={addRow}>+ 업무 추가</button>

      {editing && (() => {
        const r = state.raci.find((x) => x.id === editing);
        if (!r) return null;
        return (
          <Sheet
            title="업무 편집"
            onClose={() => setEditing(null)}
            actions={<button className="btn ghost danger" onClick={() => {
              if (confirm('이 업무를 삭제할까요?')) {
                update((s) => ({ ...s, raci: s.raci.filter((x) => x.id !== r.id) }));
                setEditing(null);
              }
            }}>삭제</button>}
          >
            <Field label="영역"><input value={r.area} onChange={(e) => patchRow(r.id, { area: e.target.value })} /></Field>
            <Field label="업무"><input value={r.task} onChange={(e) => patchRow(r.id, { task: e.target.value })} /></Field>
            <label className="check"><input type="checkbox" checked={r.boundary} onChange={(e) => patchRow(r.id, { boundary: e.target.checked })} /> 경계 업무</label>
            <Field label="비고"><textarea rows={3} value={r.note} onChange={(e) => patchRow(r.id, { note: e.target.value })} /></Field>
            {PARTIES.map((p) => (
              <Field key={p.key} label={p.full}>
                <div className="chips">
                  {RACI_CYCLE.map((v) => (
                    <button key={v || 'none'} type="button" className={'chip' + (r.roles[p.key] === v ? ' on' : '')}
                      onClick={() => patchRow(r.id, { roles: { ...r.roles, [p.key]: v } })}>{v || '없음'}</button>
                  ))}
                </div>
              </Field>
            ))}
          </Sheet>
        );
      })()}
    </div>
  );
}
