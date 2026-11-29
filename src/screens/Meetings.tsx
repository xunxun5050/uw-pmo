import { useState } from 'react';
import { useStore } from '../store';
import { useUI } from '../ui-context';
import { ChipSelect, Empty, Field, Sheet } from '../components/ui';
import { COMPANIES, type Issue, type Meeting } from '../types';
import { fmtMD, nextIssueId, todayStr, uid } from '../utils';

export function Meetings({ onClose }: { onClose: () => void }) {
  const { state, update } = useStore();
  const [editing, setEditing] = useState<string | null>(null);

  const add = () => {
    const m: Meeting = { id: uid(), date: todayStr(), title: '', attendees: [], notes: '', decisions: [] };
    update((s) => ({ ...s, meetings: [m, ...s.meetings] }));
    setEditing(m.id);
  };
  const list = [...state.meetings].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <Sheet title="회의 메모" onClose={onClose} actions={<button className="btn primary" onClick={add}>+ 새 회의</button>}>
      {list.length === 0 && <Empty>회의 메모가 없습니다. 결정사항은 이슈 대장에 결정(D-)으로 바로 등록할 수 있습니다.</Empty>}
      {list.map((m) => (
        <button key={m.id} className="list-item" onClick={() => setEditing(m.id)}>
          <span className="mono">{fmtMD(m.date)}</span>
          <span className="grow ellipsis">{m.title || '(제목 없음)'}</span>
          <span className="small muted">결정 {m.decisions.length}</span>
        </button>
      ))}
      {editing && <MeetingEditor id={editing} onClose={() => setEditing(null)} />}
    </Sheet>
  );
}

function MeetingEditor({ id, onClose }: { id: string; onClose: () => void }) {
  const { state, update } = useStore();
  const ui = useUI();
  const [newDecision, setNewDecision] = useState('');
  const m = state.meetings.find((x) => x.id === id);
  if (!m) return null;
  const patch = (p: Partial<Meeting>) =>
    update((s) => ({ ...s, meetings: s.meetings.map((x) => (x.id === id ? { ...x, ...p } : x)) }));

  const addDecision = () => {
    if (!newDecision.trim()) return;
    patch({ decisions: [...m.decisions, { text: newDecision.trim() }] });
    setNewDecision('');
  };

  /** 결정사항 → 이슈 대장 D- 항목으로 등록 */
  const register = (idx: number) => {
    const d = m.decisions[idx];
    update((s) => {
      const issueId = nextIssueId(s.issues, '결정');
      const issue: Issue = {
        id: issueId, type: '결정', title: d.text.split('\n')[0].slice(0, 80), status: '종결', priority: '보통',
        from: m.attendees[0] ?? '', assignee: '보험사 IT', due: '', body: `회의: ${m.date} ${m.title}\n참석: ${m.attendees.join(', ')}`,
        impact: '', answer: d.text, created: m.date, closed: m.date, epicId: ''
      };
      return {
        ...s,
        issues: [issue, ...s.issues],
        meetings: s.meetings.map((x) => x.id === id
          ? { ...x, decisions: x.decisions.map((dd, j) => (j === idx ? { ...dd, issueId } : dd)) }
          : x)
      };
    });
  };

  return (
    <Sheet
      title="회의 편집"
      onClose={onClose}
      actions={<button className="btn ghost danger" onClick={() => {
        if (confirm('이 회의 메모를 삭제할까요? (등록된 결정 이슈는 유지)')) {
          update((s) => ({ ...s, meetings: s.meetings.filter((x) => x.id !== id) }));
          onClose();
        }
      }}>삭제</button>}
    >
      <div className="grid2">
        <Field label="날짜"><input type="date" value={m.date} onChange={(e) => patch({ date: e.target.value })} /></Field>
        <Field label="회의명"><input value={m.title} onChange={(e) => patch({ title: e.target.value })} placeholder="예: 주간 통합 회의" /></Field>
      </div>
      <Field label="참석 업체">
        <ChipSelect options={COMPANIES.map((c) => ({ value: c, label: c }))} value={m.attendees} onChange={(v) => patch({ attendees: v })} />
      </Field>
      <Field label="메모"><textarea rows={5} value={m.notes} onChange={(e) => patch({ notes: e.target.value })} /></Field>

      <div className="section-title">결정사항</div>
      {m.decisions.map((d, i) => (
        <div key={i} className="decision">
          <div className="grow">{d.text}</div>
          {d.issueId ? (
            <button className="btn small" onClick={() => ui.openIssue(d.issueId)}>{d.issueId} 보기</button>
          ) : (
            <>
              <button className="btn small primary" onClick={() => register(i)}>결정(D-) 등록</button>
              <button className="btn small ghost danger" onClick={() => patch({ decisions: m.decisions.filter((_, j) => j !== i) })}>✕</button>
            </>
          )}
        </div>
      ))}
      <div className="decision-add">
        <textarea rows={2} value={newDecision} placeholder="결정사항 입력" onChange={(e) => setNewDecision(e.target.value)} />
        <button className="btn" onClick={addDecision}>추가</button>
      </div>
    </Sheet>
  );
}
