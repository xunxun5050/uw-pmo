import { useState } from 'react';
import { useStore } from '../store';
import { EPIC_STATUSES, type Epic, type Sprint } from '../types';
import { addDays, depWarnings, fmtMD, isOverdueIssue, predDelayed, scheduleFlag, successors, todayStr, uid } from '../utils';
import { Badge, ChipSelect, Field, Select, Sheet } from './ui';
import { useUI } from '../ui-context';

/** EPIC 상세 편집 — 변경 즉시 저장(간트·홈에 바로 반영) */
export function EpicEditor({ id, onClose }: { id: string; onClose: () => void }) {
  const { state, update } = useStore();
  const ui = useUI();
  const epic = state.epics.find((e) => e.id === id);
  const today = todayStr();
  if (!epic) return null;

  const patch = (p: Partial<Epic>) =>
    update((s) => ({ ...s, epics: s.epics.map((e) => (e.id === id ? { ...e, ...p } : e)) }));

  const warns = depWarnings(state.epics, epic);
  const succ = successors(state.epics, id);
  const flag = scheduleFlag(epic, today);
  const linked = state.issues.filter((i) => i.epicId === id);

  const remove = () => {
    if (!confirm(`${epic.id} ${epic.name}을(를) 삭제할까요? 후행 EPIC의 선행 연결도 제거됩니다.`)) return;
    update((s) => ({
      ...s,
      epics: s.epics.filter((e) => e.id !== id).map((e) => ({ ...e, preds: e.preds.filter((p) => p !== id) }))
    }));
    onClose();
  };

  return (
    <Sheet title={`${epic.id} 편집`} onClose={onClose} actions={<button className="btn ghost danger" onClick={remove}>삭제</button>}>
      <div className="badges-row">
        <Badge>{epic.status}</Badge>
        {flag && <Badge tone="b-orange">{flag}</Badge>}
        {predDelayed(state.epics, epic) && <Badge tone="b-red">선행 지연</Badge>}
        {warns.map((w) => (
          <Badge key={w.pred} tone={w.kind === 'error' ? 'b-red' : 'b-orange'}>
            ⚠ {w.pred} {w.kind === 'error' ? '보다 먼저 시작' : '종료 전 착수'}
          </Badge>
        ))}
      </div>

      <div className="grid2">
        <Field label="ID"><input value={epic.id} disabled /></Field>
        <Field label="상태">
          <Select value={epic.status} options={EPIC_STATUSES} onChange={(v) => patch({ status: v, progress: v === '완료' ? 100 : epic.progress })} />
        </Field>
      </div>
      <Field label="이름"><input value={epic.name} onChange={(e) => patch({ name: e.target.value })} /></Field>
      <Field label="수행 주체"><input value={epic.owner} onChange={(e) => patch({ owner: e.target.value })} /></Field>
      <div className="grid2">
        <Field label="시작">
          <input type="date" value={epic.start} onChange={(e) => e.target.value && patch({ start: e.target.value, end: e.target.value > epic.end ? e.target.value : epic.end })} />
        </Field>
        <Field label="종료">
          <input type="date" value={epic.end} min={epic.start} onChange={(e) => e.target.value && patch({ end: e.target.value })} />
        </Field>
      </div>
      <div className="row-btns">
        <span className="muted small">일정 이동</span>
        {[-7, -1, 1, 7].map((d) => (
          <button key={d} className="btn small" onClick={() => patch({ start: addDays(epic.start, d), end: addDays(epic.end, d) })}>
            {d > 0 ? '+' : ''}{d}일
          </button>
        ))}
      </div>
      <Field label={`진척률 ${epic.progress}%`}>
        <input type="range" min={0} max={100} step={5} value={epic.progress} onChange={(e) => patch({ progress: Number(e.target.value) })} />
      </Field>
      <Field label="현재 스프린트"><input value={epic.sprint} placeholder="예: S3" onChange={(e) => patch({ sprint: e.target.value })} /></Field>
      <Field label="완료 기준(DoD)"><textarea rows={2} value={epic.dod} onChange={(e) => patch({ dod: e.target.value })} /></Field>
      <Field label="리스크·비고"><textarea rows={3} value={epic.note} onChange={(e) => patch({ note: e.target.value })} /></Field>
      <Field label="선행 EPIC">
        <ChipSelect
          options={state.epics.filter((e) => e.id !== id && !successorsDeep(state.epics, id).includes(e.id)).map((e) => ({ value: e.id, label: e.id }))}
          value={epic.preds}
          onChange={(v) => patch({ preds: v.sort() })}
        />
      </Field>
      <div className="field">
        <span className="field-label">후행 EPIC (선행 설정에서 자동 계산)</span>
        <div className="muted">{succ.length ? succ.join(', ') : '-'}</div>
      </div>

      <SprintLog epic={epic} patch={patch} />

      <div className="section-title">연결된 이슈·질의 ({linked.length})</div>
      {linked.map((i) => (
        <button key={i.id} className="list-item" onClick={() => ui.openIssue(i.id)}>
          <span className="mono">{i.id}</span>
          <span className={'grow ellipsis' + (isOverdueIssue(i, today) ? ' text-red' : '')}>{i.title}</span>
          <Badge>{i.status}</Badge>
        </button>
      ))}
      <button className="btn small" onClick={() => ui.openIssue(undefined, { epicId: id })}>+ 이 EPIC에 이슈 등록</button>
    </Sheet>
  );
}

/** 순환 의존을 막기 위해 모든 후행(재귀) */
function successorsDeep(epics: Epic[], id: string, seen = new Set<string>()): string[] {
  for (const s of successors(epics, id)) {
    if (!seen.has(s)) {
      seen.add(s);
      successorsDeep(epics, s, seen);
    }
  }
  return [...seen];
}

function SprintLog({ epic, patch }: { epic: Epic; patch: (p: Partial<Epic>) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const setSprints = (sprints: Sprint[]) => patch({ sprints });
  const add = () => {
    const last = epic.sprints[epic.sprints.length - 1];
    const start = last ? addDays(last.end, 1) : epic.start;
    const s: Sprint = { id: uid(), no: (last?.no ?? 0) + 1, start, end: addDays(start, 13), goal: '', result: '', retro: '' };
    patch({ sprints: [...epic.sprints, s], sprint: `S${s.no}` });
    setOpen(s.id);
  };
  const edit = (sid: string, p: Partial<Sprint>) => setSprints(epic.sprints.map((s) => (s.id === sid ? { ...s, ...p } : s)));

  return (
    <>
      <div className="section-title">스프린트 기록 ({epic.sprints.length})</div>
      {epic.sprints.map((s) => (
        <div key={s.id} className="card sprint">
          <button className="sprint-head" onClick={() => setOpen(open === s.id ? null : s.id)}>
            <b>S{s.no}</b>
            <span className="muted small">{fmtMD(s.start)}~{fmtMD(s.end)}</span>
            <span className="grow ellipsis">{s.goal || '(목표 미입력)'}</span>
            <span>{open === s.id ? '▴' : '▾'}</span>
          </button>
          {open === s.id && (
            <div className="sprint-body">
              <div className="grid3">
                <Field label="번호"><input type="number" value={s.no} onChange={(e) => edit(s.id, { no: Number(e.target.value) })} /></Field>
                <Field label="시작"><input type="date" value={s.start} onChange={(e) => edit(s.id, { start: e.target.value })} /></Field>
                <Field label="종료"><input type="date" value={s.end} onChange={(e) => edit(s.id, { end: e.target.value })} /></Field>
              </div>
              <Field label="목표"><textarea rows={2} value={s.goal} onChange={(e) => edit(s.id, { goal: e.target.value })} /></Field>
              <Field label="결과"><textarea rows={2} value={s.result} onChange={(e) => edit(s.id, { result: e.target.value })} /></Field>
              <Field label="회고 메모"><textarea rows={2} value={s.retro} onChange={(e) => edit(s.id, { retro: e.target.value })} /></Field>
              <button className="btn small danger" onClick={() => confirm(`S${s.no} 기록을 삭제할까요?`) && setSprints(epic.sprints.filter((x) => x.id !== s.id))}>스프린트 삭제</button>
            </div>
          )}
        </div>
      ))}
      <button className="btn small" onClick={add}>+ 스프린트 추가</button>
    </>
  );
}
