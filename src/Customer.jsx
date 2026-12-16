import { useEffect, useMemo, useRef, useState } from 'react';
import { useT } from './i18n';
import { tripStore } from './store';
import MapView from './MapView';
import { useDemoBot } from './demo';
import {
  PLACES,
  placeById,
  placeName,
  placeShort,
  getRoute,
  calcFare,
  money,
  clock,
  givenName,
  cumulative,
  locate,
  ll,
} from './geo';
import {
  requestTrip,
  enableDemoDriver,
  cancelTrip,
  customerMet,
  approveBefore,
  rejectBefore,
  approveAfter,
  reportDamage,
  payTrip,
  rateTrip,
  setPayMethod,
  skipApproach,
  skipDrive,
  closeSide,
  SIDES,
} from './trips';
import {
  Brand,
  LangPill,
  Btn,
  LinkBtn,
  TopBar,
  Row,
  Check,
  Overlay,
  Seg,
  Stars,
  PhotoTile,
  Toast,
  MenuSheet,
  carLabel,
  sideLabel,
  useNow,
  prog,
} from './ui';
import { NightScene, Avatar, FoldedScooter, FakeQR, IconPin, IconHome, IconCar, IconShield, IconShare, IconCheck } from './art';

export default function CustomerApp({ user, onSignOut }) {
  const trip = tripStore.use();
  const my = trip && trip.customer.id === user.id && !trip.customerClosed ? trip : null;
  useDemoBot(my);
  if (!my) return <Booking user={user} onSignOut={onSignOut} />;
  return <TripFlow trip={my} user={user} onSignOut={onSignOut} />;
}

/* ------------------------------------------------------------------ */
/* Booking: home -> fare                                              */
/* ------------------------------------------------------------------ */

function Booking({ user, onSignOut }) {
  const { t, lang } = useT();
  const [pickupId, setPickup] = useState('bkk1');
  const [dropId, setDrop] = useState('tk');
  const [pay, setPay] = useState('khqr');
  const [step, setStep] = useState('home');
  const [route, setRoute] = useState(null);
  const [picker, setPicker] = useState(null);
  const [menu, setMenu] = useState(false);
  const reqId = useRef(0);

  async function goFare() {
    const id = ++reqId.current;
    setRoute(null);
    setStep('fare');
    const r = await getRoute(placeById(pickupId), placeById(dropId));
    if (id === reqId.current) setRoute(r);
  }

  function find() {
    if (!route) return;
    requestTrip({ customer: user, pickupId, dropoffId: dropId, route, payMethod: pay });
  }

  const fare = route ? calcFare(route.km) : null;
  const car = carLabel(t, user.car);

  if (step === 'fare') {
    return (
      <div className="screen nopad">
        <div className="minimap">
          {route ? <MapView path={route.path} startMarker="ring" endMarker="home" /> : <div className="maploading">{t('f.route.loading')}</div>}
          <button className="iconbtn floating" onClick={() => setStep('home')} aria-label="Back">
            ‹
          </button>
        </div>
        <div className="padded">
          <div className="bigprice">
            <span className="big">{fare ? money(fare.total) : '—'}</span>
            <span className="rightnote">
              {t('f.fixed')}
              <br />
              {t('f.sample')}
            </span>
          </div>
          <div className="mini-rows">
            <div>
              <span>{t('f.base')}</span>
              <b>{fare ? money(fare.base) : ''}</b>
            </div>
            <div>
              <span>{fare ? t('f.dist', { km: fare.km }) : ''}</span>
              <b>{fare ? money(fare.dist) : ''}</b>
            </div>
            <div>
              <span>{t('f.night')}</span>
              <b>{fare ? money(fare.night) : ''}</b>
            </div>
          </div>
          <div className="cover">
            <IconShield size={22} color="#5be3a0" />
            <div>
              <b>{t('f.cover.title')}</b>
              <small>{t('f.cover.body')}</small>
            </div>
          </div>
          <Seg
            value={pay}
            onChange={setPay}
            options={[
              { value: 'khqr', label: t('pay.khqr') },
              { value: 'cash', label: t('pay.cash') },
            ]}
          />
        </div>
        <div className="grow" />
        <div className="padded">
          <Btn onClick={find} disabled={!route}>
            {t('f.find')}
          </Btn>
        </div>
      </div>
    );
  }

  return (
    <div className="screen">
      <Brand right={<LangPill />} onMenu={() => setMenu(true)} />
      <h1 className="title">{t('c.home.title')}</h1>
      <NightScene vehicle="car" style={{ width: '100%', margin: '4px 0 8px' }} />
      <div className="rows">
        <Row icon={<IconPin size={18} />} label={t('c.pickup')} value={placeName(placeById(pickupId), lang)} onClick={() => setPicker('pickup')} />
        <Row icon={<IconHome size={18} />} label={t('c.dropoff')} value={placeName(placeById(dropId), lang)} onClick={() => setPicker('drop')} />
        <Row icon={<IconCar size={18} />} label={t('c.mycar')} value={car} tag={t('c.scooterfits')} />
      </div>
      <div className="grow" />
      <Btn onClick={goFare} disabled={pickupId === dropId}>
        {t('c.takehome')}
      </Btn>

      {picker ? (
        <Overlay onClose={() => setPicker(null)}>
          <h3 className="sheet-h">{t('c.pickplace')}</h3>
          <div className="picklist">
            {PLACES.filter((p) => p.id !== (picker === 'pickup' ? dropId : pickupId)).map((p) => (
              <button
                key={p.id}
                className={(picker === 'pickup' ? pickupId : dropId) === p.id ? 'on' : ''}
                onClick={() => {
                  (picker === 'pickup' ? setPickup : setDrop)(p.id);
                  setPicker(null);
                }}
              >
                {placeName(p, lang)}
              </button>
            ))}
          </div>
        </Overlay>
      ) : null}
      {menu ? <MenuSheet user={user} onClose={() => setMenu(false)} onSignOut={onSignOut} /> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Active trip                                                        */
/* ------------------------------------------------------------------ */

function TripFlow({ trip, user, onSignOut }) {
  const s = trip.status;
  if (s === 'searching') return <Searching trip={trip} />;
  if (s === 'accepted' || s === 'arrived') return <DriverFound trip={trip} />;
  if (s === 'photos_before') return <Waiting trip={trip} kind="photos" />;
  if (s === 'review_before') return <ReviewBefore trip={trip} />;
  if (s === 'approved_before') return <Waiting trip={trip} kind="boot" />;
  if (s === 'driving') return <Driving trip={trip} />;
  if (s === 'photos_after') return <Waiting trip={trip} kind="after" />;
  if (s === 'cancelled') return <Cancelled />;
  // review_after, approved_after, completed
  if (trip.paid) return <Paid trip={trip} />;
  return <Finish trip={trip} />;
}

function Cancelled() {
  const { t } = useT();
  useEffect(() => {
    closeSide('customer');
  }, []);
  return <div className="screen">{t('x.title')}</div>;
}

function Searching({ trip }) {
  const { t, lang } = useT();
  const pickup = placeById(trip.pickupId);
  return (
    <div className="screen">
      <TopBar title="RokDriver" right={<LangPill />} />
      <div className="center">
        <div className="radar">
          <i />
          <i />
          <i />
          <span>
            <IconCar size={30} color="#101640" />
          </span>
        </div>
        <h1 className="title" style={{ textAlign: 'center' }}>
          {t('s.title')}
        </h1>
        <p className="sub" style={{ textAlign: 'center' }}>
          {t('s.sub', { place: placeShort(pickup, lang) })}
        </p>
      </div>
      <div className="card tip">
        <p className="muted small">{t('s.tab')}</p>
        <LinkBtn dim onClick={() => window.open('?demo=driver', '_blank')}>
          {t('s.tablink')}
        </LinkBtn>
        <LinkBtn dim onClick={enableDemoDriver} disabled={trip.demoDriver}>
          {t('s.demo')}
        </LinkBtn>
      </div>
      <LinkBtn onClick={cancelTrip}>{t('c.cancel')}</LinkBtn>
    </div>
  );
}

function DriverFound({ trip }) {
  const { t } = useT();
  const now = useNow(500);
  const p = prog(trip.approach, now);
  const arrived = trip.status === 'arrived';
  const name = givenName(trip.driver.name);
  const gear = t(`gear.${trip.customer.car.gear}`).toLowerCase();
  const min = Math.max(1, Math.ceil(trip.approach.mins * (1 - p)));
  const d = trip.driver;
  return (
    <div className="screen">
      <TopBar title={t('d.sample')} />
      <h1 className="title">{arrived ? t('d.here', { name }) : t('d.arrives', { name, min })}</h1>
      <div className="driver-head">
        <Avatar size={112} />
        <div className="dinfo">
          <div className="dname">{d.name}</div>
          <small>★ {t('d.rating', { r: d.rating })}</small>
          <small>{t('d.trips', { n: d.trips })}</small>
          <small className="muted">{t('d.sample')}</small>
        </div>
      </div>
      <div className="rows">
        <Row icon={<IconCheck size={16} color="#5be3a0" />} label={t('d.checked')} value={t('d.id')} />
        <Row icon={<IconCheck size={16} color="#5be3a0" />} label={t('d.checked')} value={t('d.licence')} />
        <Row icon={<IconCheck size={16} color="#5be3a0" />} label={t('d.yourcar')} value={t('d.drives', { gear })} />
      </div>
      <div className="card scooter-note">
        <FoldedScooter style={{ width: 64, flex: 'none' }} />
        <span>{t('d.scooter', { name })}</span>
      </div>
      <div className="grow" />
      <Btn onClick={customerMet} disabled={!arrived}>
        {arrived ? t('d.met', { name }) : t('d.onway', { name })}
      </Btn>
      {!arrived ? (
        <LinkBtn dim onClick={skipApproach}>
          {t('d.skip')}
        </LinkBtn>
      ) : null}
      <LinkBtn onClick={cancelTrip}>{t('c.cancel')}</LinkBtn>
    </div>
  );
}

function Waiting({ trip, kind }) {
  const { t } = useT();
  const name = givenName(trip.driver.name);
  const list = kind === 'after' ? trip.photosAfter : trip.photosBefore;
  const n = list.length;
  return (
    <div className="screen">
      <TopBar title={name} />
      <div className="center">
        {kind === 'boot' ? (
          <FoldedScooter style={{ width: 150, marginBottom: 12 }} />
        ) : (
          <div className="pgrid small">
            {SIDES.map((side) => (
              <PhotoTile key={side} side={side} photo={list.find((p) => p.side === side)} className={list.some((p) => p.side === side) ? 'done' : 'todo'} />
            ))}
          </div>
        )}
        <h1 className="title" style={{ textAlign: 'center', marginTop: 18 }}>
          {kind === 'boot' ? t('p.boot.wait', { name }) : kind === 'after' ? t('fin.waiting', { name }) : t('p.taking', { name })}
        </h1>
        <p className="sub" style={{ textAlign: 'center' }}>
          {kind === 'boot' ? t('p.boot.wait2') : t('p.count', { n })}
        </p>
        {trip.retake && kind === 'photos' ? <p className="muted small">{t('p.retake')}</p> : null}
      </div>
    </div>
  );
}

function Lightbox({ photo, side, onClose }) {
  return (
    <Overlay onClose={onClose}>
      <PhotoTile photo={photo} side={side} className="big" />
      <p className="muted small" style={{ textAlign: 'center', marginTop: 10 }}>
        {clock(photo && photo.ts)}
      </p>
    </Overlay>
  );
}

function ReviewBefore({ trip }) {
  const { t } = useT();
  const [open, setOpen] = useState(null);
  const name = givenName(trip.driver.name);
  const time = clock(trip.beforeSentAt);
  return (
    <div className="screen">
      <TopBar title={t('p.step')} />
      <h1 className="title">{t('p.review.title')}</h1>
      <p className="sub">{t('p.review.sub', { name, time })}</p>
      <div className="pgrid" style={{ marginTop: 14 }}>
        {SIDES.map((side) => {
          const photo = trip.photosBefore.find((p) => p.side === side);
          return <PhotoTile key={side} side={side} photo={photo} label={sideLabel(t, side)} onClick={() => setOpen(side)} />;
        })}
      </div>
      <p className="muted small" style={{ marginTop: 14 }}>
        📷 {t('p.approvelater')}
      </p>
      <div className="grow" />
      <Btn onClick={approveBefore}>{t('p.yes')}</Btn>
      <LinkBtn onClick={rejectBefore}>{t('p.wrong')}</LinkBtn>
      {open ? <Lightbox side={open} photo={trip.photosBefore.find((p) => p.side === open)} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}

function Driving({ trip }) {
  const { t } = useT();
  const now = useNow(300);
  const [toast, setToast] = useState('');
  const [sos, setSos] = useState(false);
  const cum = useMemo(() => cumulative(trip.route), [trip.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const p = prog(trip.drive, now);
  const loc = locate(trip.route, cum, p);
  const min = Math.max(1, Math.ceil(trip.drive.mins * (1 - p)));
  const arriving = clock(Date.now() + min * 60000);
  const name = givenName(trip.driver.name);

  async function share() {
    const url = window.location.href.split('?')[0];
    try {
      if (navigator.share) {
        await navigator.share({ title: 'RokDriver', text: t('t.home.in', { min }), url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setToast(t('t.copied'));
      setTimeout(() => setToast(''), 1800);
    } catch {
      /* user cancelled */
    }
  }

  return (
    <div className="mapscreen">
      <MapView path={trip.route} markerAt={loc.pos} heading={loc.heading} startMarker="ring" endMarker="home" bottomPad={250} topPad={60} />
      <div className="chipbar">
        <b>{t('t.home.in', { min })}</b>
        <small>{t('t.arriving', { time: arriving })}</small>
      </div>
      <div className="sheet">
        <div className="whoami">
          <Avatar size={44} style={{ borderRadius: 12 }} />
          <div className="rowtxt">
            <b>{t('t.driving', { name })}</b>
            <small>{t('t.carinfo', { car: carLabel(t, trip.customer.car) })}</small>
          </div>
        </div>
        <Btn onClick={share}>
          <IconShare size={16} style={{ marginRight: 8, verticalAlign: -2 }} />
          {t('t.share')}
        </Btn>
        <div style={{ height: 10 }} />
        <Btn kind="sos" onClick={() => setSos(true)}>
          {t('t.sos')}
        </Btn>
        <LinkBtn dim onClick={skipDrive}>
          {t('t.skip')}
        </LinkBtn>
      </div>
      <Toast text={toast} />
      {sos ? (
        <Overlay onClose={() => setSos(false)}>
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
          <LinkBtn onClick={() => setSos(false)}>{t('sos.close')}</LinkBtn>
        </Overlay>
      ) : null}
    </div>
  );
}

function Finish({ trip }) {
  const { t } = useT();
  const [open, setOpen] = useState(null);
  const [dmg, setDmg] = useState(false);
  const [note, setNote] = useState('');
  const [payOpen, setPayOpen] = useState(false);
  const name = givenName(trip.driver.name);
  const ready = trip.status !== 'review_after';
  const decided = trip.afterDecision;
  const method = trip.payMethod || 'khqr';
  const other = method === 'khqr' ? 'cash' : 'khqr';

  if (!ready) {
    return (
      <div className="screen">
        <TopBar title={name} />
        <h1 className="title">{t('fin.title')}</h1>
        <p className="sub">{t('fin.photos')}</p>
        <div className="pgrid" style={{ marginTop: 12 }}>
          {SIDES.map((side) => {
            const photo = trip.photosAfter.find((p) => p.side === side);
            return <PhotoTile key={side} side={side} photo={photo} label={sideLabel(t, side)} onClick={() => setOpen(side)} />;
          })}
        </div>
        <div className="grow" />
        <div className="actions2">
          <Btn kind="good" onClick={approveAfter}>
            <IconCheck size={16} style={{ marginRight: 6, verticalAlign: -3 }} />
            {t('fin.approve')}
          </Btn>
          <Btn kind="ghost" onClick={() => setDmg(true)}>
            {t('fin.report')}
          </Btn>
        </div>
        <p className="muted small" style={{ textAlign: 'center', marginTop: 12 }}>
          {t('fin.approvefirst')}
        </p>
        {open ? <Lightbox side={open} photo={trip.photosAfter.find((p) => p.side === open)} onClose={() => setOpen(null)} /> : null}
        {dmg ? (
          <Overlay onClose={() => setDmg(false)}>
            <h3 className="sheet-h">{t('damage.title')}</h3>
            <textarea className="field area" placeholder={t('damage.ph')} value={note} onChange={(e) => setNote(e.target.value)} />
            <p className="muted small" style={{ margin: '8px 0 14px' }}>
              {t('damage.note')}
            </p>
            <Btn
              onClick={() => {
                reportDamage(note.trim());
                setDmg(false);
              }}
              disabled={!note.trim()}
            >
              {t('damage.send')}
            </Btn>
          </Overlay>
        ) : null}
      </div>
    );
  }

  return (
    <div className="screen">
      <TopBar title={name} />
      <h1 className="title">{t('fin.title')}</h1>
      <p className="sub" style={{ marginTop: 14 }}>
        {t('fin.photos')}
      </p>
      <div className="thumbs">
        {SIDES.map((side) => (
          <PhotoTile key={side} side={side} photo={trip.photosAfter.find((p) => p.side === side)} onClick={() => setOpen(side)} className="thumb" />
        ))}
      </div>
      <div className="actions2">
        <div className={`status-pill ${decided === 'damage' ? 'bad' : 'ok'}`}>
          {decided === 'damage' ? t('fin.reported') : t('fin.approved')}
        </div>
      </div>
      <div className="rate">
        <p>{t('fin.rate', { name })}</p>
        <Stars value={trip.rating} onChange={rateTrip} />
      </div>
      <div className="grow" />
      <div className="totalrow">
        <span>{t('fin.total')}</span>
        <b>{money(trip.fare.total)}</b>
      </div>
      <Btn onClick={() => setPayOpen(true)}>{method === 'khqr' ? t('fin.paykhqr') : t('fin.paycashbtn')}</Btn>
      <LinkBtn
        onClick={() => {
          setPayMethod(other);
        }}
      >
        {other === 'cash' ? t('fin.paycash') : t('fin.paykhqrinstead')}
      </LinkBtn>
      {open ? <Lightbox side={open} photo={trip.photosAfter.find((p) => p.side === open)} onClose={() => setOpen(null)} /> : null}
      {payOpen ? (
        <Overlay onClose={() => setPayOpen(false)}>
          {method === 'khqr' ? (
            <div style={{ textAlign: 'center' }}>
              <h3 className="sheet-h">{t('qr.title')}</h3>
              <div style={{ margin: '12px 0' }}>
                <FakeQR seed={trip.id} />
              </div>
              <b style={{ fontSize: 22 }}>{money(trip.fare.total)}</b>
              <p className="muted small" style={{ margin: '6px 0 14px' }}>
                {t('qr.sub')}
              </p>
              <Btn
                onClick={() => {
                  payTrip('khqr');
                  setPayOpen(false);
                }}
              >
                {t('qr.paid')}
              </Btn>
            </div>
          ) : (
            <div style={{ textAlign: 'center' }}>
              <h3 className="sheet-h">{t('cash.title', { name })}</h3>
              <div className="bigcash">{money(trip.fare.total)}</div>
              <Btn
                onClick={() => {
                  payTrip('cash');
                  setPayOpen(false);
                }}
              >
                {t('cash.confirm')}
              </Btn>
            </div>
          )}
        </Overlay>
      ) : null}
    </div>
  );
}

function Paid({ trip }) {
  const { t } = useT();
  return (
    <div className="screen">
      <TopBar title="RokDriver" />
      <div className="center">
        <div className="okcircle">
          <IconCheck size={40} color="#101640" />
        </div>
        <h1 className="title" style={{ textAlign: 'center' }}>
          {t('paid.title')}
        </h1>
        <p className="sub" style={{ textAlign: 'center' }}>
          {t('paid.sub', { amount: money(trip.fare.total), method: trip.paid.method === 'khqr' ? t('pay.khqr') : t('pay.cash').toLowerCase() })}
        </p>
      </div>
      <Btn onClick={() => closeSide('customer')}>{t('paid.done')}</Btn>
    </div>
  );
}
