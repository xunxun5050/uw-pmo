import { useEffect, useRef } from 'react';
import { useStore } from '../store';
import { useUI } from '../ui-context';
import { addDays, depWarnings, diffDays, epicColor, fmtMD, mondayOf, predDelayed, todayStr } from '../utils';

const WEEK_W = 44; // 주당 px
const ROW_H = 40;
const LABEL_W = 92;

export function Gantt() {
  const { state } = useStore();
  const ui = useUI();
  const today = todayStr();
  const scroller = useRef<HTMLDivElement>(null);

  const start = mondayOf(state.settings.projectStart);
  const endAll = [state.settings.projectEnd, ...state.epics.map((e) => e.end)].sort().pop()!;
  const weeks = Math.ceil((diffDays(start, endAll) + 1) / 7);
  const pxPerDay = WEEK_W / 7;
  const x = (d: string) => diffDays(start, d) * pxPerDay;
  const width = weeks * WEEK_W;

  const months: { label: string; left: number }[] = [];
  for (let i = 0; i < weeks; i++) {
    const wd = addDays(start, i * 7);
    // 해당 주에 1일이 포함되거나 첫 주이면 월 라벨
    const has1st = Array.from({ length: 7 }, (_, k) => addDays(wd, k)).find((d) => d.endsWith('-01'));
    if (i === 0 || has1st) {
      const d = i === 0 ? wd : has1st!;
      months.push({ label: `${d.slice(2, 4)}.${Number(d.slice(5, 7))}월`, left: i === 0 ? 0 : x(d) });
    }
  }

  const todayX = x(today);
  const showToday = todayX >= 0 && todayX <= width;

  // 첫 진입 시 오늘 위치로 스크롤
  useEffect(() => {
    const el = scroller.current;
    if (el && showToday) el.scrollLeft = Math.max(0, todayX - 80);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const epics = state.epics;
  const bodyH = epics.length * ROW_H;

  return (
    <div className="page gantt-page">
      <div className="legend">
        <span><i style={{ background: 'var(--blue)' }} />진행 전·중</span>
        <span><i style={{ background: 'var(--orange)' }} />지연 위험</span>
        <span><i style={{ background: 'var(--red)' }} />지연</span>
        <span><i style={{ background: 'var(--green)' }} />완료</span>
        <span><b className="ms">◆</b>마일스톤</span>
        <span><b className="text-red">⚠</b>의존 위반</span>
      </div>
      <div className="gantt">
        <div className="gantt-labels" style={{ width: LABEL_W }}>
          <div className="gantt-head" />
          {epics.map((e) => {
            const w = depWarnings(epics, e);
            return (
              <button key={e.id} className="gantt-label" style={{ height: ROW_H }} onClick={() => ui.openEpic(e.id)}>
                <span className="mono">{e.id}</span>
                {w.some((x) => x.kind === 'error') && <span className="text-red">⚠</span>}
                {!w.some((x) => x.kind === 'error') && w.length > 0 && <span className="text-orange" title="선행 종료 전 착수">△</span>}
                <span className="gl-name">{e.name}</span>
              </button>
            );
          })}
          <div className="gantt-label ms-label" style={{ height: ROW_H }}>마일스톤</div>
        </div>

        <div className="gantt-scroll" ref={scroller}>
          <div style={{ width, position: 'relative' }}>
            <div className="gantt-head" style={{ width }}>
              <div className="gh-months">
                {months.map((m) => <span key={m.left} style={{ left: m.left }}>{m.label}</span>)}
              </div>
              <div className="gh-weeks">
                {Array.from({ length: weeks }, (_, i) => (
                  <span key={i} style={{ width: WEEK_W }}>{fmtMD(addDays(start, i * 7))}</span>
                ))}
              </div>
            </div>
            <div className="gantt-body" style={{ height: bodyH + ROW_H, backgroundSize: `${WEEK_W}px ${ROW_H}px` }}>
              {epics.map((e, idx) => {
                const left = x(e.start);
                const w = Math.max(6, (diffDays(e.start, e.end) + 1) * pxPerDay);
                const warn = depWarnings(epics, e);
                const err = warn.some((x) => x.kind === 'error');
                return (
                  <button
                    key={e.id}
                    className={'bar' + (err ? ' bar-warn' : '')}
                    style={{ top: idx * ROW_H + 8, left, width: w, height: ROW_H - 16, background: epicColor(e, today) }}
                    onClick={() => ui.openEpic(e.id)}
                    title={`${e.id} ${e.name} ${e.start}~${e.end}`}
                  >
                    <span className="bar-fill" style={{ width: `${e.progress}%` }} />
                    <span className="bar-text">{e.progress > 0 ? `${e.progress}%` : ''}{predDelayed(epics, e) ? ' 선행지연' : ''}</span>
                  </button>
                );
              })}
              {/* 의존관계 위반 연결선 */}
              <svg className="dep-lines" width={width} height={bodyH}>
                {epics.flatMap((e, idx) =>
                  depWarnings(epics, e).filter((w) => w.kind === 'error').map((w) => {
                    const pi = epics.findIndex((p) => p.id === w.pred);
                    const p = epics[pi];
                    return (
                      <line key={e.id + w.pred} x1={x(p.start)} y1={pi * ROW_H + ROW_H / 2} x2={x(e.start)} y2={idx * ROW_H + ROW_H / 2}
                        stroke="var(--red)" strokeDasharray="3 3" strokeWidth={1.5} />
                    );
                  })
                )}
              </svg>
              {state.milestones.map((m) => (
                <div key={m.id} className="ms-mark" style={{ left: x(m.date), height: bodyH + ROW_H }}>
                  <span className="ms-line" />
                  <span className="ms-diamond" style={{ top: bodyH + ROW_H / 2 - 9 }} title={`${m.id} ${m.name} ${m.date}`}>◆</span>
                  <span className="ms-text" style={{ top: bodyH + ROW_H / 2 + 8 }}>{m.id}</span>
                </div>
              ))}
              {showToday && (
                <div className="today-line" style={{ left: todayX, height: bodyH + ROW_H }}>
                  <span>오늘</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="ms-list">
        {state.milestones.map((m) => (
          <div key={m.id}><b className="ms">◆</b> {m.id} {m.name} <span className="muted">{m.date}</span></div>
        ))}
      </div>
      <p className="muted small">
        막대를 탭하면 EPIC 편집. ⚠ 선행 EPIC보다 먼저 시작(오류), △ 선행 EPIC 종료 전에 착수(병행 — 의도 여부 확인).
      </p>
    </div>
  );
}
