import { useStore } from '../store';
import { Badge, Empty } from '../components/ui';
import { useUI } from '../ui-context';
import {
  addDays, diffDays, fmtFull, fmtMD, isAtRisk, isOverdueIssue, mondayOf, predDelayed, scheduleFlag, todayStr
} from '../utils';

export function Home() {
  const { state } = useStore();
  const ui = useUI();
  const today = todayStr();
  const { projectStart, projectEnd } = state.settings;
  const { epics, issues, milestones } = state;

  const totalWeeks = Math.ceil((diffDays(mondayOf(projectStart), projectEnd) + 1) / 7);
  const week = Math.floor(diffDays(mondayOf(projectStart), today) / 7) + 1;
  const weekLabel =
    today < projectStart ? `착수 D-${diffDays(today, projectStart)}`
      : today > projectEnd ? '종료'
        : `${week}주차`;

  const progress = epics.length ? Math.round(epics.reduce((s, e) => s + e.progress, 0) / epics.length) : 0;
  const elapsed = Math.min(100, Math.max(0, Math.round((diffDays(projectStart, today) / diffDays(projectStart, projectEnd)) * 100)));

  const nextMs = [...milestones].sort((a, b) => a.date.localeCompare(b.date)).find((m) => m.date >= today);
  const risky = epics.filter((e) => isAtRisk(epics, e, today));
  const overdue = issues.filter((i) => isOverdueIssue(i, today)).sort((a, b) => a.due.localeCompare(b.due));
  const openCnt = issues.filter((i) => i.status !== '종결' && i.status !== '답변 완료').length;

  const mon = mondayOf(today);
  const sun = addDays(mon, 6);
  const endingThisWeek = epics.filter((e) => e.status !== '완료' && e.end >= mon && e.end <= sun);
  // 7일 이내 착수 예정 (주말에도 다음 주 착수 건이 보이도록)
  const startingThisWeek = epics.filter((e) => e.status === '진행 전' && e.start >= today && e.start <= addDays(today, 7));

  return (
    <div className="page">
      <div className="today">{fmtFull(today)}</div>

      <div className="kpis">
        <div className="kpi">
          <div className="kpi-label">진행 주차</div>
          <div className="kpi-value">{weekLabel}</div>
          <div className="kpi-sub">전체 {totalWeeks}주 · 기간 경과 {elapsed}%</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">전체 진척률</div>
          <div className="kpi-value">{progress}%</div>
          <div className="meter"><div style={{ width: `${progress}%` }} /></div>
        </div>
        <div className="kpi">
          <div className="kpi-label">다음 마일스톤</div>
          {nextMs ? (
            <>
              <div className="kpi-value">D-{diffDays(today, nextMs.date)}</div>
              <div className="kpi-sub">◆ {nextMs.id} {nextMs.name} ({fmtMD(nextMs.date)})</div>
            </>
          ) : <div className="kpi-value">-</div>}
        </div>
        <button className="kpi clickable" onClick={() => { ui.issueFilter({ overdue: true }); ui.setTab('issues'); }}>
          <div className="kpi-label">기한 초과 미답변</div>
          <div className={'kpi-value' + (overdue.length ? ' text-red' : '')}>{overdue.length}건</div>
          <div className="kpi-sub">미종결 전체 {openCnt}건</div>
        </button>
      </div>

      <section>
        <h2>지연·지연 위험 EPIC <span className="count">{risky.length}</span></h2>
        {risky.length === 0 ? <Empty>지연 위험 EPIC이 없습니다.</Empty> : risky.map((e) => (
          <button key={e.id} className="list-item" onClick={() => ui.openEpic(e.id)}>
            <span className="mono">{e.id}</span>
            <span className="grow ellipsis">{e.name}</span>
            {scheduleFlag(e, today) && <Badge tone="b-orange">{scheduleFlag(e, today)}</Badge>}
            {predDelayed(epics, e) && <Badge tone="b-red">선행 지연</Badge>}
            {(e.status === '지연' || e.status === '지연 위험') && <Badge>{e.status}</Badge>}
          </button>
        ))}
      </section>

      <section>
        <h2>기한 지난 미답변 이슈·질의 <span className="count">{overdue.length}</span></h2>
        {overdue.length === 0 ? <Empty>기한 초과 건이 없습니다.</Empty> : overdue.map((i) => (
          <button key={i.id} className="list-item" onClick={() => ui.openIssue(i.id)}>
            <span className="mono text-red">{i.id}</span>
            <span className="grow ellipsis">{i.title}</span>
            <span className="small text-red">{diffDays(i.due, today)}일 초과</span>
          </button>
        ))}
      </section>

      <section>
        <h2>이번 주 종료 예정 EPIC <span className="muted small">{fmtMD(mon)}~{fmtMD(sun)}</span></h2>
        {endingThisWeek.length === 0 ? <Empty>이번 주 종료 예정 EPIC이 없습니다.</Empty> : endingThisWeek.map((e) => (
          <button key={e.id} className="list-item" onClick={() => ui.openEpic(e.id)}>
            <span className="mono">{e.id}</span>
            <span className="grow ellipsis">{e.name}</span>
            <span className="small">{fmtMD(e.end)} · {e.progress}%</span>
          </button>
        ))}
        {startingThisWeek.length > 0 && (
          <>
            <div className="sub-title">7일 내 착수 예정</div>
            {startingThisWeek.map((e) => (
              <button key={e.id} className="list-item" onClick={() => ui.openEpic(e.id)}>
                <span className="mono">{e.id}</span>
                <span className="grow ellipsis">{e.name}</span>
                <span className="small">{fmtMD(e.start)}</span>
              </button>
            ))}
          </>
        )}
      </section>
    </div>
  );
}
