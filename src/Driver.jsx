import { useMemo, useRef, useState } from 'react';
import { useT } from './i18n';
import { tripStore, onlineStore, earningsStore, setOnline } from './store';
import MapView from './MapView';
import {
  placeById,
  placeShort,
  DRIVER_START,
  ll,
  cumulative,
  locate,
  nextTurn,
  fmtMeters,
  money,
  clock,
  givenName,
} from './geo';
import {
  acceptTrip,
  declineTrip,
  driverArrived,
  addPhoto,
  setScooterIn,
  setScooterOut,
  startDriving,
  arriveDropoff,
  sendAfter,
  completeTrip,
  closeSide,
  skipApproach,
  skipDrive,
  offerMinutes,
  SIDES,
} from './trips';
import { Brand, Btn, LinkBtn, TopBar, Row, Check, TickBox, Overlay, PhotoTile, MenuSheet, carLabel, sideLabel, sideShort, useNow, prog } from './ui';
import { NightScene, ScooterBoot, SideCar, IconPin, IconHome, IconCar, IconShield, IconCamera, IconCheck, IconLeft, IconRight, IconStraight, IconFlag } from './art';

export default function DriverApp({ user, onSignOut }) {
  const trip = tripStore.use();
  const online = !!onlineStore.use()[user.id];
  earningsStore.use();

  const mine = trip && !trip.driverClosed && trip.driver && trip.driver.id === user.id ? trip : null;
  if (mine) return <ActiveTrip trip={mine} user={user} />;

  const gear = trip && trip.customer && trip.customer.car ? trip.customer.car.gear : null;
  const canDrive = !gear || (user.canDrive && user.canDrive[gear]);
  const offer = online && trip && trip.status === 'searching' && canDrive && !(trip.declined || []).includes(user.id) ? trip : null;

  if (offer) return <Offer trip={offer} user={user} />;
  if (online) return <WaitingForTrip user={user} onSignOut={onSignOut} />;
  return <Offline user={user} onSignOut={onSignOut} />;
}

/* ------------------------------------------------------------------ */

function carsText(t, user) {
  const c = user.canDrive || { auto: true, manual: false };
  if (c.auto && c.manual) return t('dr.cars.both');
  return c.manual ? t('dr.cars.manual') : t('dr.cars.auto');
}

function TonightRow({ user }) {
  const { t } = useT();
  const e = earningsStore.read()[user.id];
  const today = e && e.day === new Date().toDateString() ? e : null;
  if (!today) return null;
  return <Row icon={<IconCheck size={16} color="#5be3a0" />} label={t('dr.tonight')} value={t('dr.tonight.val', { amount: money(today.total), n: today.trips })} />;
}

function Offline({ user, onSignOut }) {
  const { t } = useT();
  const [menu, setMenu] = useState(false);
  return (
    <div className="screen">
      <Brand right={<span className="muted small">{t('dr.tag')}</span>} onMenu={() => setMenu(true)} />
      <h1 className="title">{t('dr.offline')}</h1>
      <p className="sub">{t('dr.offline.sub')}</p>
      <NightScene vehicle="scooter" style={{ width: '100%', margin: '20px 0 8px' }} />
      <div className="rows">
        <Row icon={<IconShield size={18} />} label={t('dr.idlic')} value={t('d.checked')} />
        <Row icon={<IconCar size={18} />} label={t('dr.cars')} value={carsText(t, user)} />
        <Row icon={<IconPin size={18} />} label={t('dr.where')} value={t('dr.where.val')} />
        <TonightRow user={user} />
      </div>
      <div className="grow" />
      <Btn onClick={() => setOnline(user.id, true)}>{t('dr.goonline')}</Btn>
      {menu ? <MenuSheet user={user} onClose={() => setMenu(false)} onSignOut={onSignOut} /> : null}
    </div>
  );
}

function WaitingForTrip({ user, onSignOut }) {
  const { t } = useT();
  const [menu, setMenu] = useState(false);
  const center = useMemo(() => ll(DRIVER_START), []);
  return (
    <div className="mapscreen">
      <MapView center={center} zoom={15} markerAt={center} pulse />
      <div className="chipbar left">
        <span className="dot" /> {t('dr.online')}
      </div>
      <button className="iconbtn floating right" onClick={() => setMenu(true)} aria-label="Menu">
        ⋮
      </button>
      <div className="sheet">
        <h2 className="sheet-h">{t('dr.waiting')}</h2>
        <p className="muted small" style={{ margin: '6px 0 16px' }}>
          {t('dr.waiting.sub')}
        </p>
        <Btn kind="ghost" onClick={() => setOnline(user.id, false)}>
          {t('dr.gooffline')}
        </Btn>
      </div>
      {menu ? <MenuSheet user={user} onClose={() => setMenu(false)} onSignOut={onSignOut} /> : null}
    </div>
  );
}

function Offer({ trip, user }) {
  const { t, lang } = useT();
  const pickup = placeById(trip.pickupId);
  const drop = placeById(trip.dropoffId);
  const [busy, setBusy] = useState(false);
  return (
    <div className="mapscreen">
      <MapView path={trip.route} startMarker="ring" endMarker="home" bottomPad={330} />
      <div className="chipbar left">
        <span className="dot" /> {t('dr.online')}
      </div>
      <div className="sheet">
        <small className="muted">{t('dr.offer.earn')}</small>
        <div className="bigprice tight">
          <span className="big">{money(trip.fare.driverEarn)}</span>
          <span className="rightnote">
            {trip.fare.km} km
            <br />
            {t('dr.samplepay')}
          </span>
        </div>
        <div className="rows">
          <Row icon={<IconPin size={16} />} label={t('dr.pickup', { min: offerMinutes(pickup) })} value={placeShort(pickup, lang)} />
          <Row icon={<IconHome size={16} />} label={t('dr.dropoff')} value={placeShort(drop, lang)} />
          <Row icon={<IconCar size={16} />} label={t('dr.youdrive')} value={carLabel(t, trip.customer.car)} tag={t('c.scooterfits')} />
        </div>
        <div style={{ height: 14 }} />
        <Btn
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await acceptTrip(user);
            setBusy(false);
          }}
        >
          {t('dr.accept')}
        </Btn>
        <LinkBtn onClick={() => declineTrip(user.id)}>{t('dr.decline')}</LinkBtn>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function ActiveTrip({ trip, user }) {
  const s = trip.status;
  if (s === 'accepted') return <NavToPickup trip={trip} />;
  if (s === 'arrived') return <WaitMeet trip={trip} user={user} />;
  if (s === 'photos_before') return <Capture trip={trip} phase="before" />;
  if (s === 'review_before' || s === 'approved_before') return <Boot trip={trip} kind="in" />;
  if (s === 'driving') return <NavDrive trip={trip} />;
  if (s === 'photos_after') return <Capture trip={trip} phase="after" />;
  if (s === 'review_after' || s === 'approved_after') return <Boot trip={trip} kind="out" />;
  if (s === 'cancelled') return <CancelledByCustomer />;
  return <Finished trip={trip} user={user} />;
}

function NavBanner({ turn }) {
  const { t } = useT();
  const Icon = turn.dir === 'left' ? IconLeft : turn.dir === 'right' ? IconRight : turn.dir === 'arrive' ? IconFlag : IconStraight;
  return (
    <div className="navbanner">
      <Icon size={26} color="#ffd43b" />
      <div className="rowtxt">
        <b>{t(`nav.${turn.dir}`)}</b>
        {turn.dir !== 'arrive' ? <small>{t('nav.in', { dist: fmtMeters(turn.meters) })}</small> : null}
      </div>
    </div>
  );
}

function SosSheet({ onClose }) {
  const { t } = useT();
  return (
    <Overlay onClose={onClose}>
      <h3 className="sheet-h">{t('sos.title')}</h3>
      <p className="muted small" style={{ marginBottom: 12 }}>
        {t('sos.body')}
      </p>
      {[
        ['117', 'sos.police'],
        ['119', 'sos.ambulance'],
        ['118', 'sos.fire'],
      ].map(([n, k]) => (
        <a key={n} className="btn ghost callbtn" href={`tel:${n}`}>
          {t(k)} · {n}
        </a>
      ))}
      <LinkBtn onClick={onClose}>{t('sos.close')}</LinkBtn>
    </Overlay>
  );
}

function NavToPickup({ trip }) {
  const { t, lang } = useT();
  const now = useNow(300);
  const path = trip.approachRoute;
  const cum = useMemo(() => cumulative(path), [trip.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const p = prog(trip.approach, now);
  const loc = locate(path, cum, p);
  const turn = nextTurn(path, cum, loc);
  const min = Math.max(1, Math.ceil(trip.approach.mins * (1 - p)));
  const pickup = placeById(trip.pickupId);
  return (
    <div className="mapscreen">
      <MapView path={path} markerAt={loc.pos} heading={loc.heading} startMarker="none" endMarker="ring" bottomPad={290} topPad={70} />
      <NavBanner turn={turn} />
      <div className="sheet">
        <div className="whoami">
          <span className="scoot-ic">
            <svg width="34" height="20" viewBox="0 0 90 36" fill="none" stroke="#ffd43b" strokeWidth="4" strokeLinecap="round">
              <circle cx="12" cy="22" r="8" />
              <path d="M20 22 H72 L80 6 M74 6 H86" />
            </svg>
          </span>
          <div className="rowtxt">
            <b className="bigline">{t('dr.pickup.title', { min })}</b>
            <small>{t('dr.ride')}</small>
          </div>
        </div>
        <div className="rows">
          <Row icon={<IconPin size={16} />} label={t('dr.meet')} value={placeShort(pickup, lang)} />
          <Row icon={<IconCar size={16} />} label={t('dr.lookfor')} value={carLabel(t, trip.customer.car)} />
        </div>
        <div style={{ height: 12 }} />
        <Btn onClick={driverArrived} disabled={p < 0.95}>
          {t('dr.arrived')}
        </Btn>
        {p < 0.95 ? (
          <LinkBtn dim onClick={skipApproach}>
            {t('dr.skippick')}
          </LinkBtn>
        ) : null}
      </div>
    </div>
  );
}

function WaitMeet({ trip, user }) {
  const { t } = useT();
  const cust = givenName(trip.customer.name);
  const me = givenName(user.name);
  return (
    <div className="screen">
      <TopBar title="RokDriver" />
      <div className="center">
        <div className="radar small">
          <i />
          <i />
          <span>
            <IconPin size={26} color="#101640" />
          </span>
        </div>
        <h1 className="title" style={{ textAlign: 'center' }}>
          {t('dr.waitmeet', { name: cust })}
        </h1>
        <p className="sub" style={{ textAlign: 'center' }}>
          {t('dr.waitmeet.sub', { me })}
        </p>
      </div>
    </div>
  );
}

/* ---------- photos ---------- */

async function fileToDataUrl(file, max = 360) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((res, rej) => {
      img.onload = res;
      img.onerror = rej;
      img.src = url;
    });
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.6);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function Capture({ trip, phase }) {
  const { t } = useT();
  const [sel, setSel] = useState(null);
  const fileRef = useRef(null);
  const photos = phase === 'before' ? trip.photosBefore : trip.photosAfter;
  const has = (s) => photos.some((p) => p.side === s);
  const done = SIDES.filter(has).length;
  const missing = SIDES.find((s) => !has(s));

  if (phase === 'after' && done === 4 && !sel) return <AfterSummary trip={trip} onRetake={setSel} />;

  const current = sel || missing;

  async function onFile(e) {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      const src = await fileToDataUrl(f);
      addPhoto(phase, current, src);
      setSel(null);
    } catch {
      /* unreadable image */
    }
    e.target.value = '';
  }

  const sample = () => {
    addPhoto(phase, current, null);
    setSel(null);
  };

  return (
    <div className="screen">
      <TopBar title={t(phase === 'before' ? 'ph.before' : 'ph.after')} />
      <h1 className="title">{t('ph.now', { side: sideLabel(t, current).toLowerCase() })}</h1>
      <p className="sub">{t('ph.fit')}</p>
      {trip.retake && phase === 'before' ? <p className="warn small">{t('ph.retakeNote')}</p> : null}
      <div className="viewfinder">
        <SideCar side={current} style={{ width: '70%' }} />
        <i className="c tl" />
        <i className="c tr" />
        <i className="c bl" />
        <i className="c br" />
      </div>
      <div className="sidestrip">
        {SIDES.map((side) => {
          const on = side === current;
          return (
            <button key={side} className={`sidebtn${on ? ' cur' : ''}`} onClick={() => setSel(side)}>
              <span className="sb-img">
                {on ? <IconCamera size={22} color="#ffd43b" /> : <PhotoTile photo={photos.find((p) => p.side === side)} side={side} className="mini" />}
              </span>
              <em>{sideShort(t, side)}</em>
            </button>
          );
        })}
      </div>
      <p className="muted small" style={{ textAlign: 'center', margin: '12px 0 4px' }}>
        {t(phase === 'before' ? 'ph.progress.before' : 'ph.progress.after', { n: done })}
      </p>
      <div className="grow" />
      <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
      <Btn onClick={() => fileRef.current && fileRef.current.click()}>{has(current) ? t('ph.retake') : t('ph.take')}</Btn>
      <LinkBtn dim onClick={sample}>
        {t('ph.sample')}
      </LinkBtn>
    </div>
  );
}

function AfterSummary({ trip, onRetake }) {
  const { t } = useT();
  const last = Math.max(...trip.photosAfter.map((p) => p.ts));
  return (
    <div className="screen">
      <TopBar title={t('af.step')} />
      <h1 className="title">{t('af.title')}</h1>
      <p className="sub">{t('af.sub', { time: clock(last) })}</p>
      <div className="pgrid" style={{ marginTop: 14 }}>
        {SIDES.map((side) => (
          <PhotoTile key={side} side={side} photo={trip.photosAfter.find((p) => p.side === side)} label={sideLabel(t, side)} onClick={() => onRetake(side)}>
            <span className="badge">
              <IconCheck size={12} color="#101640" />
            </span>
          </PhotoTile>
        ))}
      </div>
      <p className="muted small" style={{ marginTop: 14 }}>
        📷 {t('af.tap')}
      </p>
      <div className="grow" />
      <Btn onClick={sendAfter}>{t('af.send')}</Btn>
    </div>
  );
}

/* ---------- scooter in / out ---------- */

function Boot({ trip, kind }) {
  const { t } = useT();
  const isIn = kind === 'in';
  const approved = isIn ? trip.status === 'approved_before' : trip.status === 'approved_after';
  const approvedAt = isIn ? trip.approvedBeforeAt : trip.approvedAfterAt;
  const checked = isIn ? !!trip.scooterIn : !!trip.scooterOut;
  const damage = !isIn && trip.afterDecision === 'damage';
  const ready = approved && checked;
  return (
    <div className="screen">
      <TopBar title={t(isIn ? 'boot.before' : 'out.before')} />
      <h1 className="title">{t(isIn ? 'boot.title' : 'out.title')}</h1>
      <ScooterBoot out={!isIn} style={{ width: '100%', margin: '6px 0 4px' }} />
      <div className="checks">
        <Check title={t(isIn ? 'boot.photos' : 'out.photos')} sub={isIn ? t('boot.photos.sub') : null} />
        {approved ? (
          <Check title={damage ? t('fin.reported') : t('boot.approved')} sub={clock(approvedAt)} />
        ) : (
          <Check done={false} pending title={t('boot.waitapprove')} />
        )}
      </div>
      {damage ? <p className="warn small">{t('out.damage')}</p> : null}
      <div className="grow" />
      <TickBox checked={checked} onChange={isIn ? setScooterIn : setScooterOut}>
        {t(isIn ? 'boot.check' : 'out.check')}
      </TickBox>
      <div style={{ height: 12 }} />
      <Btn onClick={isIn ? startDriving : completeTrip} disabled={!ready}>
        {ready ? t(isIn ? 'boot.go' : 'out.go') : checked && !approved ? t('boot.waiting') : t(isIn ? 'boot.start' : 'out.end')}
      </Btn>
    </div>
  );
}

/* ---------- drive ---------- */

function NavDrive({ trip }) {
  const { t, lang } = useT();
  const now = useNow(300);
  const [sos, setSos] = useState(false);
  const cum = useMemo(() => cumulative(trip.route), [trip.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const p = prog(trip.drive, now);
  const loc = locate(trip.route, cum, p);
  const turn = nextTurn(trip.route, cum, loc);
  const min = Math.max(1, Math.ceil(trip.drive.mins * (1 - p)));
  const drop = placeById(trip.dropoffId);
  return (
    <div className="mapscreen">
      <MapView path={trip.route} markerAt={loc.pos} heading={loc.heading} startMarker="none" endMarker="home" bottomPad={250} topPad={70} />
      <NavBanner turn={turn} />
      <div className="sheet">
        <b className="bigline">{t('dv.title', { min, place: placeShort(drop, lang) })}</b>
        <p className="muted small" style={{ margin: '4px 0 14px' }}>
          {t('dv.sub', { time: clock(Date.now() + min * 60000) })}
        </p>
        <Btn onClick={arriveDropoff} disabled={p < 0.95}>
          {t('dv.arrived')}
        </Btn>
        <div style={{ height: 10 }} />
        <Btn kind="sos" onClick={() => setSos(true)}>
          {t('t.sos')}
        </Btn>
        {p < 0.95 ? (
          <LinkBtn dim onClick={skipDrive}>
            {t('t.skip')}
          </LinkBtn>
        ) : null}
      </div>
      {sos ? <SosSheet onClose={() => setSos(false)} /> : null}
    </div>
  );
}

/* ---------- end ---------- */

function CancelledByCustomer() {
  const { t } = useT();
  return (
    <div className="screen">
      <TopBar title="RokDriver" />
      <div className="center">
        <h1 className="title" style={{ textAlign: 'center' }}>
          {t('x.title')}
        </h1>
        <p className="sub" style={{ textAlign: 'center' }}>
          {t('x.sub.driver')}
        </p>
      </div>
      <Btn onClick={() => closeSide('driver')}>{t('x.ok')}</Btn>
    </div>
  );
}

function Finished({ trip, user }) {
  const { t, lang } = useT();
  const pickup = placeById(trip.pickupId);
  const drop = placeById(trip.dropoffId);
  const method = trip.paid ? (trip.paid.method === 'khqr' ? t('pay.khqr') : t('pay.cash').toLowerCase()) : '';
  return (
    <div className="screen">
      <TopBar title={t('fd.title', { time: clock(trip.completedAt) })} />
      <small className="muted" style={{ marginTop: 16 }}>
        {t('fd.earned')}
      </small>
      <div className="huge">{money(trip.fare.driverEarn)}</div>
      <p className="sub">{t('fd.same')}</p>
      <NightScene vehicle="scooter" style={{ width: '100%', margin: '8px 0' }} />
      <div className="rows">
        <Row icon={<IconPin size={16} />} label={t('fd.from')} value={placeShort(pickup, lang)} />
        <Row icon={<IconHome size={16} />} label={t('fd.to')} value={`${placeShort(drop, lang)}, ${trip.fare.km} km`} />
        {trip.paid ? (
          <Row icon={<IconCheck size={16} color="#5be3a0" />} label={t('fd.paidby', { method })} value={money(trip.fare.total)} />
        ) : (
          <Check done={false} pending title={t('fd.waitpay')} />
        )}
      </div>
      <div className="grow" />
      <Btn onClick={() => closeSide('driver')}>{t('fd.next')}</Btn>
      <LinkBtn
        onClick={() => {
          setOnline(user.id, false);
          closeSide('driver');
        }}
      >
        {t('fd.stop')}
      </LinkBtn>
    </div>
  );
}
