import { STATUS_LABEL } from '../utils';

export const VegMark = ({ veg }) => (
  <span className={`veg-mark ${veg ? 'veg' : 'nonveg'}`} title={veg ? 'Veg' : 'Non-veg'} />
);

export const RatingBadge = ({ rating, count }) => {
  const has = rating && rating > 0;
  return (
    <span className={`fd-rating ${has ? '' : 'muted'}`}>
      ★ {has ? rating.toFixed(1) : 'New'}{count ? '' : ''}
    </span>
  );
};

export const StatusPill = ({ status }) => (
  <span className={`fd-pill status-${status}`}>{STATUS_LABEL[status] || status}</span>
);

export const EmptyState = ({ emoji = '🍽️', title, subtitle }) => (
  <div className="fd-empty">
    <div className="emoji">{emoji}</div>
    <h5 className="mt-2">{title}</h5>
    {subtitle && <p>{subtitle}</p>}
  </div>
);

export const CardSkeleton = () => (
  <div className="fd-card">
    <div className="fd-skeleton" style={{ height: 168, borderRadius: 0 }} />
    <div className="fd-card-body">
      <div className="fd-skeleton" style={{ height: 18, width: '70%', marginBottom: 8 }} />
      <div className="fd-skeleton" style={{ height: 14, width: '45%' }} />
    </div>
  </div>
);

const TRACK_STEPS = ['PLACED', 'ACCEPTED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'];

export const StatusStepper = ({ status }) => {
  if (status === 'CANCELLED') {
    return <div className="text-center"><StatusPill status="CANCELLED" /></div>;
  }
  // treat READY as part of PREPARING stage for the customer view
  const normalized = status === 'READY' ? 'PREPARING' : status;
  const currentIdx = TRACK_STEPS.indexOf(normalized);
  return (
    <div className="fd-track">
      {TRACK_STEPS.map((s, i) => {
        const state = i < currentIdx ? 'done' : i === currentIdx ? 'active' : '';
        return (
          <div key={s} className={`step ${state}`}>
            <div className="bar" />
            <div className="dot">{i < currentIdx ? '✓' : i + 1}</div>
            <div className="caption">{STATUS_LABEL[s]}</div>
          </div>
        );
      })}
    </div>
  );
};
