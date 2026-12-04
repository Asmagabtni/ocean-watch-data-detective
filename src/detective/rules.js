/**
 * DATA DETECTIVE — explainable data-quality rules for Ocean Watch records.
 * A rule never guesses: it checks one precise property of the data and says why it fired.
 * Nothing is ever deleted: a flagged record is only excluded from figures once a human accepts the correction.
 */
import { SURF_SPOTS } from '../data/spots';
import { typeLabel } from '../data/pollution';
import { distanceKm } from '../utils/geo';
import { formatDate, formatHour } from '../utils/format';

export const DUPLICATE_MINUTES = 30;
export const DUPLICATE_METERS = 500;
export const MAX_SESSION_HOURS = 6;

export const TYPE_LABEL = {
  duplicate: 'Duplicate report',
  photo_reused: 'Photo reused',
  session_too_long: 'Session too long',
  sessions_overlap: 'Overlapping sessions',
};

const ms = (iso) => new Date(iso).getTime();
const sameTypes = (a, b) => a.types.length === b.types.length && a.types.every((t) => b.types.includes(t));
const spotOf = (loc) => (loc ? SURF_SPOTS.map((s) => ({ s, d: distanceKm(loc, s) })).sort((x, y) => x.d - y.d)[0] : null);

export function detectAnomalies({ reports = [], sessions = [] }) {
  const out = [];
  const seen = new Set();
  const push = (a) => { if (!seen.has(a.id)) { seen.add(a.id); out.push(a); } };
  // Records are stored newest first: the later submission of a pair is the suspect one.
  for (let i = 0; i < reports.length; i++) {
    for (let j = i + 1; j < reports.length; j++) {
      const suspect = reports[i], original = reports[j];
      if (!suspect.location || !original.location) continue;
      const minutes = Math.abs(ms(suspect.observedAt) - ms(original.observedAt)) / 60000;
      const meters = distanceKm(suspect.location, original.location) * 1000;

      // 1. DUPLICATE — the control shown to the BGH jury
      if (minutes <= DUPLICATE_MINUTES && meters <= DUPLICATE_METERS && sameTypes(suspect, original)) {
        const near = spotOf(suspect.location);
        push({
          id: `duplicate:${suspect.id}`, type: 'duplicate', kind: 'report', recordId: suspect.id, relatedId: original.id,
          spotId: near && near.d <= 5 ? near.s.id : null, affects: 'pollution',
          explanation:
            `Two reports describe the same observation: same pollution type (${suspect.types.map(typeLabel).join(', ')}), ` +
            `${Math.round(meters)} m apart, ${Math.round(minutes)} min apart (${formatHour(original.observedAt)} and ${formatHour(suspect.observedAt)}). ` +
            'The same pollution was most likely submitted twice, so it is counted twice in the spot indicator.',
          action: 'Count this observation once (exclude the second submission from the indicator, keep it on record).',
        });
        continue;
      }
      // 2. PHOTO REUSED — the same picture attached to two different observations
      const shared = (suspect.photos || []).some((p) => (original.photos || []).some((q) => p.dataUrl && p.dataUrl === q.dataUrl));
      if (shared) {
        push({
          id: `photo_reused:${suspect.id}`, type: 'photo_reused', kind: 'report', recordId: suspect.id, relatedId: original.id,
          spotId: spotOf(suspect.location)?.d <= 5 ? spotOf(suspect.location).s.id : null, affects: null,
          explanation: `This report uses exactly the same photo as the report of ${formatDate(original.observedAt)} (${Math.round(meters)} m away). A photo can only prove one observation.`,
          action: 'Ask the reporter for an original photo before using this report as evidence.',
        });
      }
    }
  }

  for (const s of sessions) {
    if ((s.durationMs || 0) > MAX_SESSION_HOURS * 3600e3)
      push({
        id: `session_too_long:${s.id}`, type: 'session_too_long', kind: 'session', recordId: s.id, relatedId: null, spotId: s.spotId, affects: 'hours',
        explanation: `${(s.durationMs / 3600e3).toFixed(1)} h in the water at ${s.spotName}: far longer than a real session. The session was probably not stopped when the surfer left the water.`,
        action: 'Check the end time before counting these hours in the dashboard.',
      });
  }
  for (let i = 0; i < sessions.length; i++)
    for (let j = i + 1; j < sessions.length; j++) {
      const a = sessions[i], b = sessions[j];
      if (a.endedAt && b.endedAt && ms(a.startedAt) < ms(b.endedAt) && ms(b.startedAt) < ms(a.endedAt))
        push({
          id: `sessions_overlap:${a.id}`, type: 'sessions_overlap', kind: 'session', recordId: a.id, relatedId: b.id, spotId: a.spotId, affects: 'hours',
          explanation: `This session (${a.spotName}, ${formatHour(a.startedAt)}) overlaps another one (${b.spotName}, ${formatHour(b.startedAt)}). One surfer cannot be in two sessions at once.`,
          action: 'Check which session is correct.',
        });
    }
  return out;
}
