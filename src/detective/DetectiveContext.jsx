import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { kvGet, kvSet } from '../services/db';
import { useData } from '../services/DataContext';
import { SURF_SPOTS, getSpotById } from '../data/spots';
import { LEVEL_SHORT, pollutionForSpot } from '../services/pollutionIndex';
import { detectAnomalies } from './rules';
import Investigation from './Investigation';

/**
 * DATA DETECTIVE — state of the control: anomalies, human decisions and the decision log.
 * The log is append-only and hash-chained (SHA-256): each entry stores the hash of the previous one,
 * so any later edit is detectable. Stored on the device (IndexedDB), like every other record of the app.
 */
const KEY = 'detectiveJournal';
export const ACCEPTED = 'accepted';
export const TO_CHECK = 'to_check';
export const REPLAYED = 'replayed';
const FIELDS = ['createdAt', 'author', 'resultKey', 'anomalyId', 'before', 'after', 'decision', 'reason'];
const ZERO = '0'.repeat(64);

async function sha256(text) {
  if (!crypto?.subtle) throw new Error('SHA-256 needs a secure context (https or localhost).');
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const hashOf = (e) => sha256(e.prevHash + JSON.stringify(FIELDS.map((k) => e[k])));
const stateOf = (d) => (d === ACCEPTED ? 'corrected' : d === TO_CHECK ? 'to_check' : 'open');
export const describe = (p) => `${p.count} report${p.count === 1 ? '' : 's'} · ${LEVEL_SHORT[p.level]}`;

// ---- the BGH demo case: one pollution observation submitted twice (clearly labelled, removable)
export const DEMO_SPOT = 'lacanau';
export const DEMO_ANOMALY = 'duplicate:demo-bgh-2';
function demoReports() {
  const spot = getSpotById(DEMO_SPOT);
  const day = new Date(Date.now() - 2 * 864e5);
  day.setHours(9, 10, 0, 0);
  const base = { types: ['plastic'], severity: 1, photos: [], synced: false, demo: true, spotId: spot.id, spotName: spot.name };
  return [
    { ...base, id: 'demo-bgh-2', createdAt: new Date(day.getTime() + 40 * 60000).toISOString(), observedAt: new Date(day.getTime() + 15 * 60000).toISOString(),
      location: { lat: spot.lat + 0.0011, lng: spot.lng + 0.0002, source: 'gps', accuracy: 12 }, description: '[Demo] Plastic bottles on the beach, north of the lifeguard post.' },
    { ...base, id: 'demo-bgh-1', createdAt: new Date(day.getTime() + 5 * 60000).toISOString(), observedAt: day.toISOString(),
      location: { lat: spot.lat, lng: spot.lng, source: 'spot', accuracy: null }, description: '[Demo] Plastic bottles along the high-tide line.' },
  ];
}

const Ctx = createContext(null);
export const useDetective = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('useDetective must be used inside <DetectiveProvider>');
  return c;
};

export function DetectiveProvider({ children }) {
  const data = useData();
  const [journal, setJournal] = useState([]);
  const [inquiry, setInquiry] = useState(null); // { spotId, anomalyId }
  const latest = useRef([]);

  useEffect(() => { kvGet(KEY, []).then((j) => { latest.current = Array.isArray(j) ? j : []; setJournal(latest.current); }); }, []);

  const append = useCallback(async (fields) => {
    const prev = latest.current;
    const base = { ...fields, id: prev.length + 1, createdAt: new Date().toISOString(), prevHash: prev.length ? prev[prev.length - 1].hash : ZERO };
    const entry = { ...base, hash: await hashOf(base) };
    latest.current = [...prev, entry];
    setJournal(latest.current);
    await kvSet(KEY, latest.current);
    return entry;
  }, []);

  const model = useMemo(() => {
    const { reports, sessions } = data;
    const last = {};
    journal.forEach((e) => { last[e.anomalyId] = e.decision; });
    const raw = detectAnomalies({ reports, sessions });
    const accepted = raw.filter((a) => stateOf(last[a.id]) === 'corrected');
    const excludedReports = new Set(accepted.filter((a) => a.type === 'duplicate').map((a) => a.recordId));
    const excludedSessions = new Set(accepted.filter((a) => a.kind === 'session').map((a) => a.recordId));
    const without = (ids) => reports.filter((r) => !ids.has(r.id));

    const anomalies = raw.map((a) => {
      const spot = a.spotId ? getSpotById(a.spotId) : null;
      let before = null, after = null;
      if (spot && a.affects === 'pollution') {
        const others = new Set([...excludedReports].filter((x) => x !== a.recordId));
        before = pollutionForSpot(spot, without(others));
        after = pollutionForSpot(spot, without(new Set([...others, a.recordId])));
      }
      return { ...a, state: stateOf(last[a.id]), before, after, changesResult: !!before && before.count !== after.count };
    });

    const checkedReports = without(excludedReports);
    const result = (spotId) => {
      const spot = getSpotById(spotId);
      const current = pollutionForSpot(spot, checkedReports);
      const mine = anomalies.filter((a) => a.spotId === spotId && a.changesResult);
      const states = mine.map((a) => a.state);
      const status = states.includes('open') ? 'anomaly' : states.includes('to_check') ? 'to_check' : states.includes('corrected') ? 'corrected' : 'verified';
      return { ...current, spot, original: pollutionForSpot(spot, reports), status, open: states.filter((s) => s === 'open').length };
    };
    return {
      anomalies, excludedReports, excludedSessions, result,
      checkedReports, checkedSessions: sessions.filter((s) => !excludedSessions.has(s.id)),
    };
  }, [data.reports, data.sessions, journal]);

  const value = useMemo(() => ({
    ...model, journal, inquiry,
    openInquiry: (spotId, anomalyId) => setInquiry({ spotId, anomalyId }),
    closeInquiry: () => setInquiry(null),
    decide: (anomalyId, decision, reason, author) => {
      const a = model.anomalies.find((x) => x.id === anomalyId);
      return append({ author: author.trim(), resultKey: `pollution:${a.spotId ?? a.recordId}`, anomalyId, decision, reason: reason.trim(),
        before: a.before ? describe(a.before) : '—', after: a.before ? describe(decision === ACCEPTED ? a.after : a.before) : '—' });
    },
    replay: (anomalyId) => {
      const a = model.anomalies.find((x) => x.id === anomalyId);
      if (!a) return null;
      return append({ author: 'Demo (jury)', resultKey: `pollution:${a.spotId}`, anomalyId, decision: REPLAYED, reason: 'Case replayed for the demonstration',
        before: a.spotId ? describe(model.result(a.spotId)) : '—', after: a.before ? describe(a.before) : '—' });
    },
    loadDemoCase: async () => {
      await data.replaceDemoReports(demoReports());
      // a previous decision on this case is kept in the log, and the case is reopened by a new "replayed" entry
      const lastDecision = latest.current.filter((e) => e.anomalyId === DEMO_ANOMALY).at(-1)?.decision;
      if (lastDecision && lastDecision !== REPLAYED) await append({ author: 'Demo (jury)', resultKey: `pollution:${DEMO_SPOT}`, anomalyId: DEMO_ANOMALY,
        decision: REPLAYED, reason: 'Demo case reloaded', before: describe(model.result(DEMO_SPOT)), after: 'anomaly reopened' });
      setInquiry({ spotId: DEMO_SPOT, anomalyId: DEMO_ANOMALY });
    },
    removeDemoCase: () => data.replaceDemoReports([]),
    hasDemo: data.reports.some((r) => r.demo),
    verify: async () => {
      let prev = ZERO;
      for (const e of latest.current) {
        if (e.prevHash !== prev || (await hashOf(e)) !== e.hash) return { ok: false, message: `The log was modified at decision #${e.id}.` };
        prev = e.hash;
      }
      return { ok: true, message: `Log intact: ${latest.current.length} decision(s), hash chain valid.` };
    },
    tamper: async () => {
      if (!latest.current.length) throw new Error('Record a decision first, then test tampering.');
      latest.current = [{ ...latest.current[0], reason: 'Reason edited behind the scenes!' }, ...latest.current.slice(1)];
      setJournal(latest.current); await kvSet(KEY, latest.current);
    },
    resetLog: async () => { latest.current = []; setJournal([]); await kvSet(KEY, []); },
  }), [model, journal, inquiry, append, data]);

  return (
    <Ctx.Provider value={value}>
      {children}
      {inquiry && <Investigation key={inquiry.spotId + (inquiry.anomalyId || '')} {...inquiry} />}
    </Ctx.Provider>
  );
}

export { SURF_SPOTS };
