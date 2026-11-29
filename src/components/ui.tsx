import { useEffect, type ReactNode } from 'react';

export function Sheet({
  title, onClose, children, actions
}: { title: ReactNode; onClose: () => void; children: ReactNode; actions?: ReactNode }) {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <button className="btn ghost" onClick={onClose}>닫기</button>
          <div className="sheet-title">{title}</div>
          <div className="sheet-actions">{actions}</div>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

export function Select<T extends string>({
  value, options, onChange, placeholder
}: { value: T; options: readonly T[]; onChange: (v: T) => void; placeholder?: string }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value as T)}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}

/** 다중 선택 칩 */
export function ChipSelect({
  options, value, onChange
}: { options: { value: string; label: string }[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="chips">
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <button
            type="button" key={o.value} className={'chip' + (on ? ' on' : '')}
            onClick={() => onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])}
          >{o.label}</button>
        );
      })}
    </div>
  );
}

export function Segmented<T extends string>({
  value, options, onChange
}: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="seg">
      {options.map((o) => (
        <button key={o.value} className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

const STATUS_CLASS: Record<string, string> = {
  '진행 전': 'b-gray', '진행 중': 'b-blue', '지연 위험': 'b-orange', '지연': 'b-red', '완료': 'b-green',
  '접수': 'b-gray', '답변 완료': 'b-green', '종결': 'b-muted', '보류': 'b-orange',
  '긴급': 'b-red', '높음': 'b-orange', '보통': 'b-gray', '낮음': 'b-muted'
};
export function Badge({ children, tone }: { children: ReactNode; tone?: string }) {
  const cls = tone ?? (typeof children === 'string' ? STATUS_CLASS[children] : undefined) ?? 'b-gray';
  return <span className={'badge ' + cls}>{children}</span>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}
