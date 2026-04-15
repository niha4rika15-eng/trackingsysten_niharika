import { FlaskConical, Presentation, UserCog, Coffee, Navigation } from 'lucide-react';
import type { EBlockLocation } from '../lib/locations';
import { PButton } from '@porsche-design-system/components-react';

const iconMap = {
  'flask-conical': FlaskConical,
  'presentation': Presentation,
  'user-cog': UserCog,
  'coffee': Coffee,
} as const;

interface LocationCardProps {
  location: EBlockLocation;
  onNavigate: (location: EBlockLocation) => void;
}

export default function LocationCard({ location, onNavigate }: LocationCardProps) {
  const Icon = iconMap[location.icon];

  return (
    <div
      className="flex items-center gap-3 p-3 rounded-xl transition-all"
      style={{
        background: 'rgba(255,255,255,0.03)',
        border: '1px solid rgba(168,85,247,0.15)',
        backdropFilter: 'blur(8px)',
      }}
    >
      <div
        className="flex-shrink-0 flex items-center justify-center rounded-xl"
        style={{
          width: '44px',
          height: '44px',
          background: 'rgba(124,58,237,0.15)',
          border: '1px solid rgba(124,58,237,0.3)',
        }}
      >
        <Icon size={20} color="#a78bfa" strokeWidth={1.5} />
      </div>

      <div className="flex-1 min-w-0">
        <div
          className="font-semibold truncate"
          style={{ color: '#e2e8f0', fontSize: '14px', lineHeight: 1.3 }}
        >
          {location.name}
        </div>
        <div
          className="text-xs truncate mt-0.5"
          style={{ color: 'rgba(148,163,184,0.6)' }}
        >
          {location.floor}
        </div>
      </div>

      <PButton
        type="button"
        variant="ghost"
        icon="arrow-right"
        hideLabel
        compact
        theme="dark"
        onClick={() => onNavigate(location)}
        aria={{ 'aria-label': `Navigate to ${location.name}` }}
      >
        <Navigation size={14} />
      </PButton>
    </div>
  );
}
