import { Smartphone, Wifi } from 'lucide-react';
import { PModal, PButton, PHeading, PText } from '@porsche-design-system/components-react';

interface PermissionModalProps {
  isOpen: boolean;
  onAllow: () => void;
  onSkip: () => void;
}

export default function PermissionModal({ isOpen, onAllow, onSkip }: PermissionModalProps) {
  return (
    <PModal
      open={isOpen}
      dismissButton={false}
      disableBackdropClick={true}
      theme="dark"
      backdrop="blur"
      aria={{ 'aria-label': 'Sensor permission request' }}
      onDismiss={onSkip}
    >
      <PHeading slot="header" size="medium" tag="h2" theme="dark">
        Sensor Access Required
      </PHeading>

      <div className="flex flex-col gap-4 py-2">
        <div className="flex items-center gap-3 p-3 rounded-xl"
          style={{
            background: 'rgba(124,58,237,0.08)',
            border: '1px solid rgba(124,58,237,0.2)',
          }}
        >
          <Smartphone size={20} color="#a78bfa" strokeWidth={1.5} />
          <div>
            <div className="text-sm font-semibold" style={{ color: '#e2e8f0' }}>
              Motion & Orientation
            </div>
            <div className="text-xs mt-0.5" style={{ color: 'rgba(148,163,184,0.7)' }}>
              For step counting and heading tracking
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 rounded-xl"
          style={{
            background: 'rgba(124,58,237,0.08)',
            border: '1px solid rgba(124,58,237,0.2)',
          }}
        >
          <Wifi size={20} color="#a78bfa" strokeWidth={1.5} />
          <div>
            <div className="text-sm font-semibold" style={{ color: '#e2e8f0' }}>
              GPS Anchor Point
            </div>
            <div className="text-xs mt-0.5" style={{ color: 'rgba(148,163,184,0.7)' }}>
              One-time location fix at punch-in
            </div>
          </div>
        </div>

        <PText theme="dark" size="x-small" style={{ color: 'rgba(148,163,184,0.6)' }}>
          PCNS uses PDR (Pedestrian Dead Reckoning) for indoor positioning. Sensors are
          only active during a navigation session and data is not shared.
        </PText>
      </div>

      <div slot="footer" className="flex gap-3">
        <PButton type="button" variant="primary" theme="dark" onClick={onAllow}>
          Allow Sensors
        </PButton>
        <PButton type="button" variant="ghost" theme="dark" onClick={onSkip}>
          Skip (Demo)
        </PButton>
      </div>
    </PModal>
  );
}
