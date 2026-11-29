import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { get, set } from 'idb-keyval';
import type { AppState } from './types';
import { createSeed } from './seed';

const KEY = 'uw-pmo-state';

interface Store {
  state: AppState;
  update: (fn: (s: AppState) => AppState) => void;
  replace: (s: AppState) => void;
}

const Ctx = createContext<Store | null>(null);

/** 이전 버전 데이터에 빠진 필드를 채운다 */
function normalize(s: AppState): AppState {
  const seed = createSeed();
  return {
    ...seed,
    ...s,
    settings: { ...seed.settings, ...s.settings },
    meetings: s.meetings ?? [],
    epics: s.epics.map((e) => ({ ...e, sprints: e.sprints ?? [], preds: e.preds ?? [] }))
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState | null>(null);
  const loaded = useRef(false);

  useEffect(() => {
    (async () => {
      let s: AppState | undefined;
      try {
        s = await get<AppState>(KEY);
      } catch {
        /* IndexedDB 불가 (사파리 사설 모드 등) → 시드로 시작 */
      }
      setState(s ? normalize(s) : createSeed());
      loaded.current = true;
      // 브라우저가 저장소를 임의로 비우지 않도록 요청
      navigator.storage?.persist?.().catch(() => {});
    })();
  }, []);

  useEffect(() => {
    if (state && loaded.current) set(KEY, state).catch(() => {});
  }, [state]);

  const update = useCallback((fn: (s: AppState) => AppState) => {
    setState((s) => (s ? { ...fn(s), updatedAt: new Date().toISOString() } : s));
  }, []);
  const replace = useCallback((s: AppState) => setState(normalize(s)), []);

  if (!state) return <div className="loading">불러오는 중…</div>;
  return <Ctx.Provider value={{ state, update, replace }}>{children}</Ctx.Provider>;
}

export function useStore() {
  const c = useContext(Ctx);
  if (!c) throw new Error('StoreProvider missing');
  return c;
}
