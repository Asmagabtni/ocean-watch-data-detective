import { useState } from 'react';
import SectionHeader from '../components/ui/SectionHeader';
import Reveal from '../components/ui/Reveal';
import Icon from '../components/ui/Icon';
import { EmptyState, Notice } from '../components/ui/States';
import { useToast } from '../components/ui/Toast';
import { useDetective } from '../detective/DetectiveContext';
import { TYPE_LABEL } from '../detective/rules';
import { getSpotById } from '../data/spots';
import { formatDate } from '../utils/format';

/**
 * DATA DETECTIVE section (BGH challenge): every anomaly found in the community data,
 * the demo case for the jury, and the hash-chained decision log.
 */
const STATE = { open: 'Open', corrected: 'Corrected', to_check: 'To check' };
const DECISION = { accepted: 'Accepted', to_check: 'Left to check', replayed: 'Replayed' };
const ORDER = { open: 0, to_check: 1, corrected: 2 };

function exportLog(journal) {
  const cols = ['id', 'createdAt', 'author', 'resultKey', 'anomalyId', 'before', 'after', 'decision', 'reason', 'prevHash', 'hash'];
  const esc = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`;
  const csv = '﻿' + [cols.join(','), ...journal.map((e) => cols.map((c) => esc(e[c])).join(','))].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = 'data-detective-decision-log.csv';
  a.click();
}

export default function DataDetective() {
  const det = useDetective();
  const toast = useToast();
  const [check, setCheck] = useState(null);
  const list = [...det.anomalies].sort((a, b) => ORDER[a.state] - ORDER[b.state] || Number(b.changesResult) - Number(a.changesResult));
  const run = async (fn) => { try { await fn(); } catch (e) { toast(e.message, 'error'); } };

  return (
    <section id="detective" className="section section--alt">
      <div className="container">
        <SectionHeader
          eyebrow="Data Detective"
          title="Can you trust this result?"
          lead="Every pollution indicator on the map comes from community reports. Data Detective checks them with explainable rules: it flags, explains and proposes a correction — a human decides, and every decision is logged. Nothing is ever deleted."
        />
        <div className="dd-grid">
          <Reveal className="card dd-demo">
            <div className="card__title"><span className="icon-chip"><Icon name="sparkle" size={18} /></span> Demo case for the BGH jury</div>
            <p className="small">
              A surfer reports plastic bottles at Lacanau at 09:10, then submits the same observation again 15 minutes later from her phone.
              One isolated low-severity report is shown as <strong>Low</strong>. Counted twice, the spot shows <strong>Moderate — repeated reports</strong>.
            </p>
            <div className="row">
              <button className="btn btn--sm" onClick={() => run(det.loadDemoCase)}><Icon name="play" size={16} /> Load / replay the case</button>
              {det.hasDemo && <button className="btn btn--sm btn--ghost" onClick={() => run(det.removeDemoCase)}><Icon name="trash" size={16} /> Remove demo data</button>}
            </div>
            <p className="small muted" style={{ margin: '.8rem 0 0' }}>Demo records are labelled “[Demo]”. You can also reproduce it for real: submit the same pollution report twice in the Report section.</p>
          </Reveal>

          <Reveal className="card" delay={0.08}>
            <div className="card__title"><span className="icon-chip"><Icon name="microscope" size={18} /></span> Anomalies detected · {det.anomalies.filter((a) => a.state !== 'corrected').length} to handle</div>
            {list.length === 0 ? (
              <EmptyState icon="shield" title="No anomaly">All community records pass the checks. Load the demo case, or submit the same report twice.</EmptyState>
            ) : (
              <ul className="dd-records">
                {list.map((a) => (
                  <li key={a.id} className={`dd-record ${a.state === 'open' ? 'is-flagged' : ''}`}>
                    <div>
                      <div className="row" style={{ gap: '.4rem' }}>
                        <span className="badge dd-pill dd-pill--sky">{TYPE_LABEL[a.type]}</span>
                        <span className="badge">{STATE[a.state]}</span>
                        {a.changesResult && <span className="badge dd-pill">Changes the spot indicator</span>}
                      </div>
                      <p className="small" style={{ margin: '.5rem 0 0' }}>{a.spotId ? `${getSpotById(a.spotId)?.name} — ` : ''}{a.explanation}</p>
                    </div>
                    {a.spotId && <button className="btn btn--sm btn--ghost" onClick={() => det.openInquiry(a.spotId, a.id)}>Investigate <Icon name="arrowRight" size={15} /></button>}
                  </li>
                ))}
              </ul>
            )}
          </Reveal>
        </div>

        <Reveal className="card" style={{ marginTop: '1.5rem' }}>
          <div className="row between">
            <div className="card__title" style={{ margin: 0 }}><span className="icon-chip"><Icon name="lock" size={18} /></span> Decision log</div>
            <div className="row">
              <button className="btn btn--sm btn--ghost" onClick={() => run(async () => setCheck(await det.verify()))}><Icon name="shield" size={16} /> Verify integrity</button>
              <button className="btn btn--sm btn--ghost" disabled={!det.journal.length} onClick={() => exportLog(det.journal)}><Icon name="download" size={16} /> CSV</button>
            </div>
          </div>
          {check && <div style={{ marginTop: '1rem' }}><Notice icon={check.ok ? 'check' : 'alert'}><strong>{check.ok ? 'Verified.' : 'Tampering detected.'}</strong> {check.message}</Notice></div>}
          {det.journal.length === 0 ? (
            <p className="small muted" style={{ marginTop: '1rem' }}>No decision yet. Open an investigation and record a decision.</p>
          ) : (
            <div className="dd-table-wrap">
              <table className="dd-log">
                <thead><tr><th>#</th><th>Date</th><th>By</th><th>Anomaly</th><th>Before → after</th><th>Decision</th><th>Reason</th><th>SHA-256</th></tr></thead>
                <tbody>
                  {[...det.journal].reverse().map((e) => (
                    <tr key={e.id}>
                      <td>{e.id}</td><td>{formatDate(e.createdAt)}</td><td>{e.author}</td><td><code>{e.anomalyId}</code></td>
                      <td>{e.before} → {e.after}</td><td><span className="badge">{DECISION[e.decision]}</span></td><td>{e.reason}</td>
                      <td><code title={e.hash}>{e.hash.slice(0, 10)}…</code></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <hr className="divider" />
          <div className="row">
            <span className="small muted">Demo tools:</span>
            <button className="btn btn--sm btn--ghost" onClick={() => run(async () => { await det.tamper(); setCheck(await det.verify()); })}>Test tampering</button>
            <button className="btn btn--sm btn--ghost" onClick={() => run(async () => { await det.resetLog(); setCheck(null); })}>Clear log</button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
