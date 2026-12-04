import { SURF_SPOTS } from '../data/spots';
import { REPORT_RADIUS_KM } from '../data/pollution';
import { distanceKm } from '../utils/geo';

/**
 * Community pollution indicator for one spot — the single source of truth used by
 * the Surf Spots map AND by Data Detective (so the control explains exactly what is displayed).
 * Rule: reports within 5 km over the last 90 days.
 *   level 0 = none · 1 = low · 2 = moderate (avg severity ≥ 1.5 or ≥ 2 reports)
 *   3 = high (avg severity ≥ 2.5 or ≥ 5 reports)
 */
export const WINDOW_DAYS = 90;
export const LEVEL_TEXT = ['No recent community reports', 'Low — isolated reports', 'Moderate — repeated reports', 'High — frequent or severe reports'];
export const LEVEL_SHORT = ['None', 'Low', 'Moderate', 'High'];
export const INDEX_RULE =
  `Reports within ${REPORT_RADIUS_KM} km of the spot over the last ${WINDOW_DAYS} days. ` +
  'Low = 1 isolated report · Moderate = 2+ reports or average severity ≥ 1.5 · High = 5+ reports or average severity ≥ 2.5.';

export function pollutionForSpot(spot, reports, now = Date.now()) {
  const near = reports.filter(
    (r) => r.location && distanceKm(r.location, spot) <= REPORT_RADIUS_KM && now - new Date(r.observedAt) <= WINDOW_DAYS * 864e5
  );
  const types = {};
  near.forEach((r) => r.types.forEach((t) => { types[t] = (types[t] || 0) + 1; }));
  const avgSeverity = near.length ? near.reduce((a, r) => a + (r.severity || 1), 0) / near.length : 0;
  const level = near.length === 0 ? 0 : avgSeverity >= 2.5 || near.length >= 5 ? 3 : avgSeverity >= 1.5 || near.length >= 2 ? 2 : 1;
  const why =
    level === 0 ? 'no report'
    : level === 3 ? (near.length >= 5 ? `${near.length} reports ≥ 5` : `average severity ${avgSeverity.toFixed(1)} ≥ 2.5`)
    : level === 2 ? (near.length >= 2 ? `${near.length} reports ≥ 2` : `average severity ${avgSeverity.toFixed(1)} ≥ 1.5`)
    : '1 isolated report, low severity';
  return {
    count: near.length, types, avgSeverity, level, reports: near,
    latest: near[0]?.observedAt ?? null,
    calculation: `${near.length} report${near.length === 1 ? '' : 's'} · avg severity ${avgSeverity.toFixed(1)}/3 → ${LEVEL_SHORT[level]} (${why})`,
  };
}

export function pollutionBySpot(reports, now = Date.now()) {
  return Object.fromEntries(SURF_SPOTS.map((s) => [s.id, pollutionForSpot(s, reports, now)]));
}
