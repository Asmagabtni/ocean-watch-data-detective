import { useEffect, useState } from 'react';
import Icon from '../components/ui/Icon';
import { useData } from '../services/DataContext';
import { typeLabel, SEVERITY } from '../data/pollution';
import { INDEX_RULE, LEVEL_SHORT, LEVEL_TEXT } from '../services/pollutionIndex';
import { formatDate } from '../utils/format';
import { distanceKm } from '../utils/geo';
import { ACCEPTED, TO_CHECK, describe, useDetective } from './DetectiveContext';
import { TYPE_LABEL } from './rules';
import TrustBadge from './TrustBadge';

/**
 * INVESTIGATION MODE — the three BGH requirements, one tab each:
 *   1. Evidence : the rule and the records that produce the displayed result
 *   2. Anomaly  : the two submissions side by side + before / after correction (estimated)
 *   3. Decision : accept the correction or leave it to check, with a mandatory reason (logged)
 */
const STATE = { open: 'Open', corrected: 'Corrected', to_check: 'To check' };
const sev = (v) => SEVERITY.find((s) => s.value === v)?.label ?? v;

function Level({ p, label }) {
  return (
    <div className={`dd-level dd-level--${p.level}`}>
      <span className="card__label">{label}</span>
      <strong className="dd-level__count">{p.count}</strong>
      <span className="small">report{p.count === 1 ? '' : 's'} · avg severity {p.avgSeverity.toFixed(1)}</span>
      <span className="dd-level__name">{LEVEL_SHORT[p.level]}</span>
    </div>
  );
}

export default function Investigation({ spotId, anomalyId }) {
  const det = useDetective();
  const { reports } = useData();
  const r = det.result(spotId);
  const list = det.anomalies.filter((a) => a.spotId === spotId);
  const [tab, setTab] = useState(anomalyId ? 'anomaly' : 'evidence');
  const [selId, setSelId] = useState(anomalyId);
  const a = list.find((x) => x.id === selId) || list.find((x) => x.changesResult && x.state === 'open') || list.find((x) => x.changesResult) || list[0];
  const [form, setForm] = useState({ decision: ACCEPTED, author: '', reason: '' });
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(null);
  const byId = (id) => reports.find((x) => x.id === id);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && det.closeInquiry();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, []);

  const save = async (e) => {
    e.preventDefault();
    if (form.author.trim().length < 2) return setError('Enter your name or a nickname.');
    if (form.reason.trim().length < 10) return setError('A reason is required (at least 10 characters).');
    try {
      setSaved(await det.decide(a.id, form.decision, form.reason, form.author));
      setForm((f) => ({ ...f, reason: '' })); setError('');
    } catch (err) { setError(err.message); }
  };

  const nearby = reports.filter((x) => x.location && distanceKm(x.location, r.spot) <= 5).slice(0, 10);

  return (
    <div className="dd-overlay" onClick={det.closeInquiry}>
      <div className="dd-modal card" role="dialog" aria-modal="true" aria-label="Data Detective investigation" onClick={(e) => e.stopPropagation()} data-lenis-prevent>
        <div className="row between dd-head">
          <div>
            <span className="section__eyebrow" style={{ marginBottom: '.4rem' }}>Data Detective · Can you trust this result?</span>
            <h3 className="dd-title">{r.spot.name}</h3>
            <div className="row" style={{ gap: '.5rem' }}>
              <span className="badge dd-pill">Pollution indicator: {LEVEL_SHORT[r.level]}</span>
              <span className="badge">{r.count} report{r.count === 1 ? '' : 's'} · 90 days</span>
              <TrustBadge status={r.status} count={r.open} onClick={() => setTab('anomaly')} />
            </div>
            {r.original.level !== r.level && <p className="small muted" style={{ margin: '.5rem 0 0' }}>Raw result without correction: {describe(r.original)}.</p>}
          </div>
          <button className="icon-btn" aria-label="Close" onClick={det.closeInquiry}><Icon name="x" size={20} /></button>
        </div>

        <div className="tabs" role="tablist" style={{ margin: '1rem 0' }}>
          {[['evidence', '1 · Evidence'], ['anomaly', '2 · Anomaly'], ['decision', '3 · Decision']].map(([k, l]) => (
            <button key={k} role="tab" className="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>
          ))}
        </div>

        {tab === 'evidence' && (
          <div className="stack">
            <div className="notice"><Icon name="info" size={20} /><div><strong>Calculation rule.</strong> {INDEX_RULE}<br /><code>{r.calculation}</code></div></div>
            <div className="card__label">Reports within 5 km of the spot</div>
            {nearby.length === 0 && <p className="small muted">No report near this spot.</p>}
            <ul className="dd-records">
              {nearby.map((x) => {
                const used = r.reports.some((y) => y.id === x.id);
                const flags = det.anomalies.filter((f) => f.recordId === x.id);
                const excluded = det.excludedReports.has(x.id);
                return (
                  <li key={x.id} className={`dd-record ${flags.length && !excluded ? 'is-flagged' : ''} ${excluded ? 'is-excluded' : ''}`}>
                    <div>
                      <strong>{x.types.map(typeLabel).join(', ')}</strong> {x.demo && <span className="badge">Demo data</span>}
                      <div className="small muted">{formatDate(x.observedAt)} · severity {sev(x.severity)} · {Math.round(distanceKm(x.location, r.spot) * 1000)} m from the spot</div>
                    </div>
                    <div className="row" style={{ gap: '.4rem' }}>
                      <span className={`badge ${used ? 'dd-pill' : ''}`}>{excluded ? 'Excluded (kept on record)' : used ? 'Counted' : 'Older than 90 days'}</span>
                      {flags.map((f) => <span key={f.id} className="badge dd-pill dd-pill--sky">{TYPE_LABEL[f.type]}</span>)}
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="small muted">An excluded report is never deleted: it stays visible here and in your exports.</p>
          </div>
        )}

        {tab === 'anomaly' && (
          <div className="stack">
            {list.length === 0 && <div className="notice"><Icon name="check" size={20} /><div>No anomaly detected for this spot: every report is unique and consistent.</div></div>}
            {list.length > 1 && (
              <div className="chip-group">
                {list.map((x) => <button key={x.id} className="chip" aria-pressed={x.id === a?.id} onClick={() => { setSelId(x.id); setSaved(null); }}>{TYPE_LABEL[x.type]} · {STATE[x.state]}</button>)}
              </div>
            )}
            {a && (
              <>
                <div className="dd-explain"><Icon name="microscope" size={22} /><p>{a.explanation}</p></div>
                <p className="small"><strong>Proposed correction:</strong> {a.action}</p>
                {a.relatedId && byId(a.relatedId) && byId(a.recordId) && (
                  <table className="dd-compare">
                    <thead><tr><th /><th>First report</th><th>Second report</th></tr></thead>
                    <tbody>
                      {[
                        ['Type', (x) => x.types.map(typeLabel).join(', ')],
                        ['Observed', (x) => formatDate(x.observedAt)],
                        ['Severity', (x) => sev(x.severity)],
                        ['Location', (x) => `${x.location.lat.toFixed(4)}, ${x.location.lng.toFixed(4)} (${x.location.source})`],
                        ['Submitted', (x) => formatDate(x.createdAt)],
                      ].map(([label, f]) => {
                        const v1 = f(byId(a.relatedId)), v2 = f(byId(a.recordId));
                        return <tr key={label}><th>{label}</th><td>{v1}</td><td>{v2} {v1 === v2 && <Icon name="check" size={14} />}</td></tr>;
                      })}
                    </tbody>
                  </table>
                )}
                {a.changesResult ? (
                  <>
                    <div className="dd-ba">
                      <Level p={a.before} label="Before correction" />
                      <Icon name="arrowRight" size={28} />
                      <Level p={a.after} label="After correction (estimated)" />
                    </div>
                    {a.before.level !== a.after.level && (
                      <div className="notice"><Icon name="alert" size={20} /><div><strong>This single error changes the indicator shown to every surfer:</strong> {LEVEL_TEXT[a.before.level]} → {LEVEL_TEXT[a.after.level]}.</div></div>
                    )}
                  </>
                ) : (
                  <p className="small muted">This anomaly does not change the spot pollution indicator, but it affects other figures (evidence, hours in the water).</p>
                )}
                <div className="row">
                  <button className="btn btn--sm btn--ghost" disabled={a.state === 'open'} onClick={() => { det.replay(a.id); setSaved(null); }}><Icon name="refresh" size={16} /> Replay the case</button>
                  <button className="btn btn--sm" disabled={a.state === 'corrected'} onClick={() => setTab('decision')}>Decide <Icon name="arrowRight" size={16} /></button>
                </div>
              </>
            )}
          </div>
        )}

        {tab === 'decision' && (
          !a ? <p className="small muted">Nothing to decide.</p> : (
            <form className="stack" onSubmit={save} noValidate>
              <p className="small">Anomaly: <strong>{TYPE_LABEL[a.type]}</strong> · {STATE[a.state]}</p>
              <div className="dd-choices">
                {[[ACCEPTED, 'Accept the correction', a.before ? `Indicator becomes ${describe(a.after)}` : 'Record excluded from figures'],
                  [TO_CHECK, 'Leave it to check', a.before ? `Stays ${describe(a.before)}, flagged “being checked”` : 'Record kept, flagged']].map(([v, t, h]) => (
                  <label key={v} className={`severity__opt ${form.decision === v ? 'is-on' : ''}`}>
                    <input type="radio" name="dd-decision" className="sr-only" checked={form.decision === v} onChange={() => setForm({ ...form, decision: v })} />
                    <strong>{t}</strong><span className="small muted">{h}</span>
                  </label>
                ))}
              </div>
              <label className="field"><span className="field__label">Your name *</span>
                <input className="input" value={form.author} onChange={(e) => { setForm({ ...form, author: e.target.value }); setError(''); }} placeholder="e.g. Islem" /></label>
              <label className="field"><span className="field__label">Reason *</span>
                <textarea className="textarea" rows={3} maxLength={400} value={form.reason} onChange={(e) => { setForm({ ...form, reason: e.target.value }); setError(''); }}
                  placeholder="e.g. Same bottles, same place, 15 min apart: I submitted it twice." /></label>
              {error && <span className="field__error">{error}</span>}
              <button className="btn" type="submit">Record the decision</button>
              {saved && (
                <div className="notice"><Icon name="check" size={20} /><div><strong>Decision #{saved.id} recorded</strong> in the decision log ({saved.decision === ACCEPTED ? 'accepted' : 'to check'}, by {saved.author}).<br /><code>SHA-256 {saved.hash.slice(0, 16)}…</code></div></div>
              )}
            </form>
          )
        )}
      </div>
    </div>
  );
}
