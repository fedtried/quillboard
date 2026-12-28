import { Modal } from '../../ui';
import { LANE_COLORS, LANE_TEMPLATES } from './templates';

/** Grid of lane templates. Used by the empty state and the "Set up lanes" modal. */
export function TemplateChooser({ onPick }: { onPick: (laneNames: string[]) => void }) {
  return (
    <div className="st-templates">
      {LANE_TEMPLATES.map((t) => (
        <button key={t.id} className="card st-template" onClick={() => onPick(t.lanes)}>
          <strong>{t.name}</strong>
          <span className="muted small">{t.blurb}</span>
          <span className="st-template-lanes">
            {t.lanes.map((l, i) => <span key={l} className="st-pill" style={{ background: LANE_COLORS[i % LANE_COLORS.length] }}>{l}</span>)}
          </span>
        </button>
      ))}
    </div>
  );
}

export default function SetupLanes({ hasLanes, onPick, onClose }: { hasLanes: boolean; onPick: (laneNames: string[]) => void; onClose: () => void }) {
  return (
    <Modal title="Set up lanes" onClose={onClose} wide>
      <p className="muted" style={{ marginTop: 0 }}>{hasLanes ? 'The new lanes are added after your current ones. No cards are created or removed.' : 'Pick a starting structure. You can rename, recolour and reorder lanes later.'}</p>
      <TemplateChooser onPick={onPick} />
    </Modal>
  );
}
