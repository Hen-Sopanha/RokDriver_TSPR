import { useEffect, useState } from 'react';
import { useT } from './i18n';
import { langStore } from './store';
import { SideCar, IconBack, IconMenu, IconCheck, IconStar } from './art';

export function useNow(ms = 500) {
  const [n, setN] = useState(Date.now());
  useEffect(() => {
    const i = setInterval(() => setN(Date.now()), ms);
    return () => clearInterval(i);
  }, [ms]);
  return n;
}

/** 0..1 progress of a {start, dur} timer. */
export function prog(timer, now) {
  if (!timer) return 0;
  return Math.min(1, Math.max(0, (now - timer.start) / timer.dur));
}

export function Btn({ kind = 'primary', children, ...rest }) {
  return (
    <button className={`btn ${kind}`} {...rest}>
      {children}
    </button>
  );
}

export function LinkBtn({ dim, children, ...rest }) {
  return (
    <button className={`link${dim ? ' dim' : ''}`} {...rest}>
      {children}
    </button>
  );
}

export function TopBar({ title, onBack, right }) {
  return (
    <div className="topbar">
      {onBack ? (
        <button className="iconbtn" onClick={onBack} aria-label="Back">
          <IconBack size={18} />
        </button>
      ) : null}
      <span className="topbar-title">{title}</span>
      <span className="grow" />
      {right}
    </div>
  );
}

export function LangPill() {
  const { lang } = useT();
  return (
    <button className="pill" onClick={() => langStore.write(lang === 'km' ? 'en' : 'km')}>
      {lang === 'km' ? 'English' : 'ខ្មែរ'}
    </button>
  );
}

export function Brand({ right, onMenu }) {
  return (
    <div className="brandbar">
      <span className="brand">RokDriver</span>
      <span className="grow" />
      {right}
      {onMenu ? (
        <button className="iconbtn" onClick={onMenu} aria-label="Menu">
          <IconMenu size={18} />
        </button>
      ) : null}
    </div>
  );
}

export function Row({ icon, label, value, tag, onClick }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag className={`row${onClick ? ' tap' : ''}`} onClick={onClick}>
      <span className="ic">{icon}</span>
      <span className="rowtxt">
        <small>{label}</small>
        <b>{value}</b>
      </span>
      {tag ? <span className="rowtag">{tag}</span> : null}
    </Tag>
  );
}

export function Check({ done = true, title, sub, pending }) {
  return (
    <div className={`chk${done ? '' : ' pend'}`}>
      <span className="chkic">{done ? <IconCheck size={16} /> : pending ? <span className="spin" /> : null}</span>
      <span className="rowtxt">
        <b>{title}</b>
        {sub ? <small>{sub}</small> : null}
      </span>
    </div>
  );
}

export function TickBox({ checked, onChange, children, disabled }) {
  return (
    <button className={`tickbox${checked ? ' on' : ''}`} onClick={() => onChange(!checked)} disabled={disabled}>
      <span className="cbx">{checked ? <IconCheck size={14} color="#101640" /> : null}</span>
      {children}
    </button>
  );
}

export function Overlay({ onClose, children }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

export function Seg({ value, options, onChange }) {
  return (
    <div className="seg">
      {options.map((o) => (
        <button key={o.value} className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Stars({ value, onChange }) {
  return (
    <div className="stars">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} onClick={() => onChange(n)} aria-label={`${n} stars`}>
          <IconStar filled={n <= (value || 0)} />
        </button>
      ))}
    </div>
  );
}

/** A photo (real or sample illustration) for one side of the car. */
export function PhotoTile({ photo, side, label, onClick, children, className = '' }) {
  const body = (
    <>
      {photo && photo.src ? <img src={photo.src} alt={side} className="ph-img" /> : <SideCar side={side} style={{ width: '62%' }} />}
      {label ? <span className="ptile-label">{label}</span> : null}
      {children}
    </>
  );
  return onClick ? (
    <button className={`ptile ${className}`} onClick={onClick}>
      {body}
    </button>
  ) : (
    <div className={`ptile ${className}`}>{body}</div>
  );
}

export function Toast({ text }) {
  if (!text) return null;
  return <div className="toast">{text}</div>;
}

export function carLabel(t, car) {
  if (!car) return '';
  return `${t(`body.${car.body}`)}, ${t(`gear.${car.gear}`).toLowerCase()}`;
}

export const sideLabel = (t, side) => t(`p.${side === 'left' ? 'left' : side === 'right' ? 'right' : side}`);
export const sideShort = (t, side) => t(side === 'left' ? 'p.lefts' : side === 'right' ? 'p.rights' : `p.${side}`);

/** Language switch + sign out. Shared by both roles. */
export function MenuSheet({ user, onClose, onSignOut }) {
  const { t, lang } = useT();
  return (
    <Overlay onClose={onClose}>
      <h3 className="sheet-h">{user.name}</h3>
      <p className="muted" style={{ marginBottom: 16 }}>
        {user.phone}
      </p>
      <div className="muted small" style={{ marginBottom: 6 }}>
        {t('menu.language')}
      </div>
      <Seg
        value={lang}
        options={[
          { value: 'en', label: 'English' },
          { value: 'km', label: 'ខ្មែរ' },
        ]}
        onChange={(v) => langStore.write(v)}
      />
      <div style={{ height: 16 }} />
      <Btn kind="ghost" onClick={onSignOut}>
        {t('menu.signout')}
      </Btn>
      <LinkBtn onClick={onClose}>{t('menu.close')}</LinkBtn>
    </Overlay>
  );
}
