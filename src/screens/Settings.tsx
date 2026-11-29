import { useRef } from 'react';
import { useStore } from '../store';
import { Field, Segmented, Sheet } from '../components/ui';
import { createSeed } from '../seed';
import { download, epicsCsv, issuesCsv, todayStr, validateState } from '../utils';
import type { Milestone, Settings as S } from '../types';

export function Settings({ onClose }: { onClose: () => void }) {
  const { state, update, replace } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const stamp = todayStr().replace(/-/g, '');

  const exportJson = () =>
    download(`uw-pmo-backup-${stamp}.json`, JSON.stringify(state, null, 2), 'application/json');

  const importJson = async (f: File) => {
    try {
      const data = JSON.parse(await f.text());
      if (!validateState(data)) throw new Error('형식 오류');
      const n = `EPIC ${data.epics.length} · 이슈 ${data.issues.length} · R&R ${data.raci.length} · 회의 ${data.meetings?.length ?? 0}`;
      if (!confirm(`현재 데이터를 백업 파일 내용으로 교체할까요?\n${n}\n(백업 시각 ${data.updatedAt ?? '알 수 없음'})`)) return;
      replace(data);
      alert('가져오기 완료');
    } catch (e) {
      alert('가져오기 실패: 이 앱에서 내보낸 JSON 파일인지 확인하세요.');
    }
  };

  const setSettings = (p: Partial<S>) => update((s) => ({ ...s, settings: { ...s.settings, ...p } }));
  const setMs = (id: string, p: Partial<Milestone>) =>
    update((s) => ({ ...s, milestones: s.milestones.map((m) => (m.id === id ? { ...m, ...p } : m)) }));

  return (
    <Sheet title="설정·백업" onClose={onClose}>
      <div className="section-title">백업 (기기 이전)</div>
      <p className="muted small">데이터는 이 브라우저(IndexedDB)에만 저장되며 서버로 전송되지 않습니다. 주기적으로 JSON을 내보내 두세요.</p>
      <div className="row-btns">
        <button className="btn primary" onClick={exportJson}>JSON 내보내기</button>
        <button className="btn" onClick={() => fileRef.current?.click()}>JSON 가져오기</button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden
          onChange={(e) => { const f = e.target.files?.[0]; if (f) importJson(f); e.target.value = ''; }} />
      </div>
      <div className="row-btns">
        <button className="btn" onClick={() => download(`uw-pmo-issues-${stamp}.csv`, issuesCsv(state), 'text/csv;charset=utf-8')}>이슈 대장 CSV</button>
        <button className="btn" onClick={() => download(`uw-pmo-epics-${stamp}.csv`, epicsCsv(state), 'text/csv;charset=utf-8')}>EPIC 목록 CSV</button>
      </div>
      <p className="muted small">마지막 변경: {new Date(state.updatedAt).toLocaleString('ko-KR')}</p>

      <div className="section-title">화면</div>
      <Segmented
        value={state.settings.theme}
        onChange={(v) => setSettings({ theme: v })}
        options={[{ value: 'system', label: '시스템' }, { value: 'light', label: '라이트' }, { value: 'dark', label: '다크' }]}
      />

      <div className="section-title">프로젝트 기간</div>
      <div className="grid2">
        <Field label="시작"><input type="date" value={state.settings.projectStart} onChange={(e) => e.target.value && setSettings({ projectStart: e.target.value })} /></Field>
        <Field label="종료"><input type="date" value={state.settings.projectEnd} onChange={(e) => e.target.value && setSettings({ projectEnd: e.target.value })} /></Field>
      </div>

      <div className="section-title">마일스톤</div>
      {state.milestones.map((m) => (
        <div key={m.id} className="grid-ms">
          <span className="mono">◆ {m.id}</span>
          <input value={m.name} onChange={(e) => setMs(m.id, { name: e.target.value })} />
          <input type="date" value={m.date} onChange={(e) => e.target.value && setMs(m.id, { date: e.target.value })} />
        </div>
      ))}

      <div className="section-title">초기화</div>
      <button className="btn danger" onClick={() => {
        if (confirm('모든 데이터를 지우고 시드 데이터로 되돌릴까요? 먼저 JSON 내보내기를 권장합니다.')) replace(createSeed());
      }}>시드 데이터로 초기화</button>
      <p className="muted small">민감정보(실제 고객 정보, 병력, 내부 시스템 계정·주소)는 입력하지 마세요.</p>
    </Sheet>
  );
}
