import type { AppState, Epic, Issue, PartyKey, Raci, RaciRow } from './types';

const E = (
  id: string, name: string, owner: string, preds: string[], start: string, end: string, dod: string, note = ''
): Epic => ({ id, name, owner, status: '진행 전', preds, start, end, dod, sprint: '', progress: 0, note, sprints: [] });

const R = (
  i: number, area: string, task: string, r: [Raci, Raci, Raci, Raci, Raci], boundary: boolean, note = ''
): RaciRow => {
  const keys: PartyKey[] = ['biz', 'it', 'ke', 'si', 're'];
  const roles = Object.fromEntries(keys.map((k, j) => [k, r[j]])) as Record<PartyKey, Raci>;
  return { id: `R${String(i).padStart(2, '0')}`, area, task, roles, boundary, note };
};

const blankIssue = (): Omit<Issue, 'id' | 'type' | 'title' | 'status'> => ({
  priority: '보통', from: '', assignee: '', due: '', body: '', impact: '', answer: '',
  created: '2026-11-29', closed: '', epicId: ''
});

export function createSeed(): AppState {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    settings: { theme: 'system', projectStart: '2026-11-30', projectEnd: '2027-06-30' },
    epics: [
      E('E01', '현행 분석·요건 정의', '보험사(현업·IT)', [], '2026-11-30', '2026-12-31', '요건 정의서 현업 승인'),
      E('E02', '질병 심사 룰 정의', '재보험사 · 보험사 현업', ['E01'], '2027-01-04', '2027-03-12', '룰 정의서 언더라이팅 승인', '크리티컬 패스'),
      E('E03', '담보 매핑표 작성', '보험사 현업 · SI', ['E01'], '2027-01-04', '2027-02-05', '매핑표 계리 승인'),
      E('E04', '엔진 환경 구축', '코리아엑스퍼트', ['E01'], '2027-01-04', '2027-01-29', '개발·테스트 환경 배포 확인'),
      E('E05', '엔진 룰 구현', '코리아엑스퍼트', ['E02', 'E03', 'E04'], '2027-02-01', '2027-04-30', '룰 단위 테스트 전건 통과', 'E02 확정분부터 순차 구현'),
      E('E06', '기간계·가입설계 연계', 'SI', ['E03'], '2027-02-08', '2027-04-30', '연계 통합 테스트 통과', '코드 매핑 주체 확정 필요'),
      E('E07', '신정원 조회 연계', 'SI', ['E01'], '2027-02-01', '2027-04-02', '응답 3초 이내·폴백 동작 확인', '신정원 연계 신청 리드타임 확인'),
      E('E08', '판정 이력·감사 로그', '코리아엑스퍼트 · SI', ['E04'], '2027-02-15', '2027-04-30', '감사 리포트 출력 확인'),
      E('E09', '통합 테스트·검증셋 비교', '전체', ['E05', 'E06', 'E07', 'E08'], '2027-05-03', '2027-05-28', '일치율 95%↑, 위험측 불일치 0.5%↓', '최소 2회차'),
      E('E10', '병행 운영·오픈', '보험사 · 전체', ['E09'], '2027-05-31', '2027-06-18', '운영위원회 오픈 승인'),
      E('E11', '운영 이관·기술 이전', '코리아엑스퍼트', ['E10'], '2027-06-21', '2027-06-30', '이관 체크리스트 완료')
    ],
    milestones: [
      { id: 'MS1', name: '룰 정의서 확정', date: '2027-03-12' },
      { id: 'MS2', name: '검증 통과', date: '2027-05-28' },
      { id: 'MS3', name: '오픈', date: '2027-06-18' },
      { id: 'MS4', name: '프로젝트 종료', date: '2027-06-30' }
    ],
    issues: [
      {
        ...blankIssue(), id: 'Q-001', type: '질의', title: '(예시) 담보코드 원천 테이블 위치', status: '답변 완료',
        from: 'SI', assignee: '보험사 IT', due: '2026-12-04', epicId: 'E03',
        body: '(예시) 담보 매핑 작업을 위한 담보코드 원천 테이블 위치 확인 요청'
      },
      {
        ...blankIssue(), id: 'I-001', type: '이슈', title: '(예시) 엔진↔기간계 코드 매핑 작업 주체 미정', status: '진행 중',
        priority: '긴급', from: '코리아엑스퍼트', assignee: 'IT PM', due: '2026-12-14', epicId: 'E06',
        body: '(예시) 상품·담보 코드 매핑(엔진↔기간계) 작업 주체가 KE/SI 사이에서 미정',
        impact: 'E05 엔진 룰 구현, E06 기간계·가입설계 연계'
      },
      {
        ...blankIssue(), id: 'D-001', type: '결정', title: '(예시) 상품·담보 정보의 원천은 기간계', status: '종결',
        priority: '높음', from: '보험사 IT', assignee: '보험사 IT', closed: '2026-11-29',
        answer: '(예시) 상품·담보 정보의 원천은 기간계로 한다. 엔진은 코드만 참조하고, 동기화 배치로 대사한다.'
      }
    ],
    raci: [
      R(1, '요건·룰', '질병 심사 룰 정의', ['A/R', 'I', 'C', 'I', 'C'], false, '재보험사 룰과 기존 매뉴얼 충돌 시 현업 최종 결정'),
      R(2, '요건·룰', '담보 매핑표', ['A/R', 'C', 'C', 'C', 'I'], false, '계리 승인 필요'),
      R(3, '엔진', '엔진 설치·환경 구성', ['I', 'A', 'R', 'C', 'I'], false),
      R(4, '엔진', '엔진 내 룰 구현', ['A', 'C', 'R', 'I', 'C'], false),
      R(5, '연계', '상품·담보 코드 매핑(엔진↔기간계)', ['C', 'A', 'R', 'R', 'I'], true, '작업 주체 착수 2주 안에 확정'),
      R(6, '연계', '가입설계 화면 연계·결과 표시', ['C', 'A', 'C', 'R', 'I'], false),
      R(7, '연계', '신정원 조회 연계', ['C', 'A', 'C', 'R', 'I'], false),
      R(8, '연계', '판정 이력·감사 로그 저장', ['C', 'A', 'R', 'R', 'I'], true, '엔진 출력 형식·적재 테이블 경계 확정'),
      R(9, '연계', '검증셋 일괄 판정 배치', ['I', 'A', 'C', 'R', 'I'], false),
      R(10, '테스트', '단위 테스트', ['I', 'C', 'R', 'R', 'I'], false),
      R(11, '테스트', '통합 테스트', ['C', 'A', 'R', 'R', 'C'], false),
      R(12, '테스트', '검증셋 비교·불일치 분석', ['A', 'C', 'R', 'R', 'C'], true, '불일치 원인 판단 주체 필요'),
      R(13, '테스트', '현업 테스트(UAT)', ['A/R', 'C', 'C', 'C', 'I'], false),
      R(14, '관리', '일정·EPIC·스프린트 관리', ['I', 'A', 'R', 'R', 'R'], false, '통합은 보험사 IT'),
      R(15, '관리', '인프라·배포 승인', ['I', 'A/R', 'C', 'C', 'I'], false),
      R(16, '관리', '개인정보·보안 검토', ['C', 'A', 'C', 'C', 'I'], false, '준법·정보보호 협의'),
      R(17, '관리', '운영 이관·기술 이전', ['C', 'A', 'R', 'R', 'I'], false)
    ],
    meetings: []
  };
}
