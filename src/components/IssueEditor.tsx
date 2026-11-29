import { useState } from 'react';
import { useStore } from '../store';
import { COMPANIES, ISSUE_STATUSES, ISSUE_TYPES, PRIORITIES, type Issue, type IssueType } from '../types';
import { addDays, isOverdueIssue, nextIssueId, todayStr } from '../utils';
import { Badge, Field, Select, Sheet } from './ui';

const ASSIGNEES = [...COMPANIES, 'IT PM'];

export function IssueEditor({
  id, preset, onClose
}: { id?: string; preset?: { type?: IssueType; epicId?: string }; onClose: () => void }) {
  const { state, update } = useStore();
  const today = todayStr();
  const existing = id ? state.issues.find((i) => i.id === id) : undefined;
  const [draft, setDraft] = useState<Issue>(
    () =>
      existing ?? {
        id: '', type: preset?.type ?? '질의', title: '', status: '접수', priority: '보통',
        from: '', assignee: '', due: addDays(today, 7), body: '', impact: '', answer: '',
        created: today, closed: '', epicId: preset?.epicId ?? ''
      }
  );
  const set = (p: Partial<Issue>) => setDraft((d) => ({ ...d, ...p }));
  const isNew = !existing;

  const save = () => {
    if (!draft.title.trim()) return alert('제목을 입력하세요.');
    let d = { ...draft };
    if (d.status === '종결' && !d.closed) d.closed = today;
    if (d.status !== '종결') d.closed = '';
    update((s) => {
      if (isNew) {
        d = { ...d, id: nextIssueId(s.issues, d.type) };
        return { ...s, issues: [d, ...s.issues] };
      }
      return { ...s, issues: s.issues.map((i) => (i.id === existing!.id ? d : i)) };
    });
    onClose();
  };

  const remove = () => {
    if (!existing || !confirm(`${existing.id}을(를) 삭제할까요?`)) return;
    update((s) => ({ ...s, issues: s.issues.filter((i) => i.id !== existing.id) }));
    onClose();
  };

  const overdue = isOverdueIssue(draft, today);

  return (
    <Sheet
      title={isNew ? '새 항목 등록' : existing!.id}
      onClose={onClose}
      actions={<button className="btn primary" onClick={save}>저장</button>}
    >
      {overdue && <div className="alert">답변 기한({draft.due})이 지났습니다.</div>}
      <div className="grid2">
        <Field label="구분" hint={isNew ? `저장 시 ${nextIssueId(state.issues, draft.type)} 채번` : '구분 변경 시 ID는 유지'}>
          <Select value={draft.type} options={ISSUE_TYPES} onChange={(v) => set({ type: v })} />
        </Field>
        <Field label="상태"><Select value={draft.status} options={ISSUE_STATUSES} onChange={(v) => set({ status: v })} /></Field>
      </div>
      <Field label="제목"><input value={draft.title} onChange={(e) => set({ title: e.target.value })} autoFocus={isNew} /></Field>
      <div className="grid2">
        <Field label="우선순위"><Select value={draft.priority} options={PRIORITIES} onChange={(v) => set({ priority: v })} /></Field>
        <Field label="답변 기한"><input type="date" value={draft.due} onChange={(e) => set({ due: e.target.value })} /></Field>
      </div>
      <div className="grid2">
        <Field label="요청 업체"><Select value={draft.from} options={COMPANIES} onChange={(v) => set({ from: v })} placeholder="선택" /></Field>
        <Field label="답변 담당">
          <input list="assignees" value={draft.assignee} onChange={(e) => set({ assignee: e.target.value })} />
          <datalist id="assignees">{ASSIGNEES.map((a) => <option key={a} value={a} />)}</datalist>
        </Field>
      </div>
      <Field label="관련 EPIC (선택)">
        <select value={draft.epicId} onChange={(e) => set({ epicId: e.target.value })}>
          <option value="">없음</option>
          {state.epics.map((e) => <option key={e.id} value={e.id}>{e.id} {e.name}</option>)}
        </select>
      </Field>
      <Field label="내용"><textarea rows={3} value={draft.body} onChange={(e) => set({ body: e.target.value })} /></Field>
      <Field label="영향 범위"><textarea rows={2} value={draft.impact} onChange={(e) => set({ impact: e.target.value })} /></Field>
      <Field label="답변·결정 내용"><textarea rows={3} value={draft.answer} onChange={(e) => set({ answer: e.target.value })} /></Field>
      <div className="grid2">
        <Field label="등록일"><input type="date" value={draft.created} onChange={(e) => set({ created: e.target.value })} /></Field>
        <Field label="종결일" hint="종결로 저장 시 자동 입력"><input type="date" value={draft.closed} onChange={(e) => set({ closed: e.target.value })} /></Field>
      </div>
      {!isNew && (
        <div className="row-btns">
          <Badge>{draft.status}</Badge>
          <span className="grow" />
          <button className="btn ghost danger" onClick={remove}>삭제</button>
        </div>
      )}
    </Sheet>
  );
}
