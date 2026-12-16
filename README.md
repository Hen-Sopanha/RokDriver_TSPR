# RokDriver web prototype

A mobile-first web prototype of RokDriver: a customer books a driver who comes on a folding scooter and drives the customer home in the customer's own car. Customers and drivers log in and get a different UI each.

Built with React + Vite. No backend: everything is stored in the browser, and two tabs stay in sync, so you can play customer in one tab and driver in another.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

Needs internet for the map tiles (OpenStreetMap data via CARTO), the route line (public OSRM demo server) and Google Fonts. If routing is unreachable, the app falls back to a simple L-shaped route so the demo still works.

## Try it

**Two people (best):** open the site in two tabs. In tab 1 choose "Try demo customer". In tab 2 open `?demo=driver` (or choose "Try demo driver"), then tap "Go online". Book a trip in tab 1 and accept it in tab 2.

**Alone:** log in as the demo customer, book a trip, and on the "Finding your driver" screen tap "Prototype: let a demo driver take this trip". A scripted driver plays the whole trip; you only do the customer taps.

Log in with any phone number (+855) and any 4-digit code. New accounts ask for a name, plus car details (customer) or which gearboxes you can drive (driver).

## The trip flow

Customer: home, fare, finding driver, driver found, approve 4 "before" photos, trip map (share, SOS), approve 4 "after" photos or report damage, rate, pay (KHQR or cash).

Driver: offline, online, trip offer, drive to pickup (turn prompts), meet customer, take 4 photos, scooter in boot, drive to drop-off, take 4 photos, scooter out, earnings.

The trip is a state machine in `src/trips.js`; each screen is derived from the shared trip status.

## Code map

| File | What it does |
| --- | --- |
| `src/store.js` | localStorage store with cross-tab sync, users, session |
| `src/trips.js` | trip actions and state machine |
| `src/geo.js` | places, OSRM routing, fare maths, turn prompts |
| `src/demo.js` | the scripted demo driver |
| `src/Login.jsx` | phone + code login, sign-up |
| `src/Customer.jsx`, `src/Driver.jsx` | the two role UIs |
| `src/MapView.jsx` | Leaflet map with the yellow route |
| `src/art.jsx` | illustrations and icons |
| `src/i18n.js` | English and Khmer text |

## Placeholders to replace

- Fare: $4.00 base + $0.50/km + $1.50 night fee (22:00 to 06:00). Driver earns 80%.
- Insurance cover limit is shown as `[COVER LIMIT]`, as in the designs.
- Emergency numbers in the SOS sheet (117, 118, 119) need checking before launch.
- Place coordinates are approximate.
- Khmer text needs review by a native speaker.
- Driver rating and trip count are sample values. OTP and payments are fake.
