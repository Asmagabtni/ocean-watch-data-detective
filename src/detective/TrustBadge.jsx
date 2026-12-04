import Icon from '../components/ui/Icon';

/** Trust badge: placed next to a result, opens the Data Detective investigation. */
const LOOK = {
  anomaly: { cls: 'dd-badge--anomaly', icon: 'microscope', text: (n) => `${n} anomal${n > 1 ? 'ies' : 'y'} to check` },
  to_check: { cls: 'dd-badge--check', icon: 'clock', text: () => 'Being checked' },
  corrected: { cls: 'dd-badge--corrected', icon: 'check', text: () => 'Corrected' },
  verified: { cls: 'dd-badge--verified', icon: 'shield', text: () => 'Data verified' },
};

export default function TrustBadge({ status, count = 0, onClick }) {
  const l = LOOK[status] || LOOK.verified;
  return (
    <button type="button" className={`dd-badge ${l.cls}`} onClick={onClick} title="Open Data Detective">
      <Icon name={l.icon} size={15} /> {l.text(count)}
    </button>
  );
}
