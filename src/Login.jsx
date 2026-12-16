import { useState } from 'react';
import { useT } from './i18n';
import { usersStore, saveUser, login, lastPhoneStore } from './store';
import { Brand, LangPill, Btn, LinkBtn, Seg, TopBar } from './ui';
import { NightScene } from './art';

export const DEMO_USERS = {
  customer: { id: 'customer:demo', role: 'customer', phone: '+855 12 000 111', name: 'Vanna', car: { body: 'sedan', gear: 'auto' } },
  driver: { id: 'driver:demo', role: 'driver', phone: '+855 12 000 222', name: 'Sok Dara', canDrive: { auto: true, manual: true } },
};

export function loginDemo(role) {
  const u = DEMO_USERS[role];
  if (!usersStore.read()[u.id]) saveUser(u);
  login(u.id);
}

const fmtPhone = (d) => `+855 ${d.replace(/^(\d{2})(\d{3})(\d*)$/, '$1 $2 $3').trim()}`;

export default function Login() {
  const { t } = useT();
  const [role, setRole] = useState('customer');
  const [step, setStep] = useState('phone'); // phone | otp | profile
  const [digits, setDigits] = useState(lastPhoneStore.read().replace(/\D/g, '').replace(/^855/, ''));
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [body, setBody] = useState('sedan');
  const [gear, setGear] = useState('auto');
  const [auto, setAuto] = useState(true);
  const [manual, setManual] = useState(false);

  const clean = digits.replace(/^0+/, '');
  const phoneOk = clean.length >= 8 && clean.length <= 9;
  const id = `${role}:${clean}`;

  function verify() {
    const existing = usersStore.read()[id];
    lastPhoneStore.write(clean);
    if (existing) login(id);
    else setStep('profile');
  }

  function create() {
    const base = { id, role, phone: fmtPhone(clean), name: name.trim() || (role === 'driver' ? 'Driver' : 'Customer') };
    const u = role === 'customer' ? { ...base, car: { body, gear } } : { ...base, canDrive: { auto, manual: manual || !auto } };
    saveUser(u);
    login(id);
  }

  if (step === 'profile') {
    return (
      <div className="screen">
        <TopBar title="RokDriver" onBack={() => setStep('otp')} right={<LangPill />} />
        <h1 className="title">{t('login.profile.title')}</h1>
        <div className="form">
          <label className="lbl">{t('login.name')}</label>
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          {role === 'customer' ? (
            <>
              <label className="lbl">{t('login.body')}</label>
              <Seg
                value={body}
                onChange={setBody}
                options={['sedan', 'suv', 'hatch'].map((v) => ({ value: v, label: t(`body.${v}`) }))}
              />
              <label className="lbl">{t('login.gear')}</label>
              <Seg value={gear} onChange={setGear} options={['auto', 'manual'].map((v) => ({ value: v, label: t(`gear.${v}`) }))} />
            </>
          ) : (
            <>
              <label className="lbl">{t('login.candrive')}</label>
              <div className="seg multi">
                <button className={auto ? 'on' : ''} onClick={() => setAuto(!auto)}>
                  {t('gear.auto')}
                </button>
                <button className={manual ? 'on' : ''} onClick={() => setManual(!manual)}>
                  {t('gear.manual')}
                </button>
              </div>
            </>
          )}
        </div>
        <div className="grow" />
        <Btn onClick={create} disabled={!name.trim()}>
          {t('login.create')}
        </Btn>
      </div>
    );
  }

  if (step === 'otp') {
    return (
      <div className="screen">
        <TopBar title="RokDriver" onBack={() => setStep('phone')} right={<LangPill />} />
        <h1 className="title">{t('login.otp.title')}</h1>
        <p className="sub">{t('login.otp.sub', { phone: fmtPhone(clean) })}</p>
        <input
          className="field otp"
          inputMode="numeric"
          maxLength={4}
          value={code}
          placeholder="••••"
          autoFocus
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
        />
        <p className="muted small" style={{ marginTop: 10 }}>
          {t('login.otp.hint')}
        </p>
        <div className="grow" />
        <Btn onClick={verify} disabled={code.length < 4}>
          {t('login.verify')}
        </Btn>
        <LinkBtn onClick={() => setStep('phone')}>{t('login.change')}</LinkBtn>
      </div>
    );
  }

  return (
    <div className="screen">
      <Brand right={<LangPill />} />
      <h1 className="title">{t(`login.title.${role}`)}</h1>
      <NightScene vehicle={role === 'driver' ? 'scooter' : 'car'} style={{ width: '100%', margin: '6px 0 10px' }} />
      <Seg
        value={role}
        onChange={setRole}
        options={[
          { value: 'customer', label: t('login.role.customer') },
          { value: 'driver', label: t('login.role.driver') },
        ]}
      />
      <label className="lbl" style={{ marginTop: 16 }}>
        {t('login.phone')}
      </label>
      <div className="phone">
        <span>+855</span>
        <input
          inputMode="tel"
          value={digits}
          placeholder="12 345 678"
          onChange={(e) => setDigits(e.target.value.replace(/[^\d ]/g, ''))}
          onKeyDown={(e) => e.key === 'Enter' && phoneOk && setStep('otp')}
        />
      </div>
      <div className="grow" />
      <Btn onClick={() => setStep('otp')} disabled={!phoneOk}>
        {t('login.continue')}
      </Btn>
      <div className="demo">
        <span className="muted small">{t('login.demo.label')}</span>
        <div className="demo-links">
          <LinkBtn dim onClick={() => loginDemo('customer')}>
            {t('login.demo.customer')}
          </LinkBtn>
          <LinkBtn dim onClick={() => loginDemo('driver')}>
            {t('login.demo.driver')}
          </LinkBtn>
        </div>
      </div>
    </div>
  );
}
