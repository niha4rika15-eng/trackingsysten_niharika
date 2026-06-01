import { Footprints, Compass } from 'lucide-react';

interface SensorDisplayProps {
  steps: number;
  headingDegrees: number;
  isActive: boolean;
  sensorsAvailable: boolean;
}

interface MetricProps {
  icon: React.ReactNode;
  value: string;
  label: string;
  isActive: boolean;
  accentColor: string;
}

function Metric({ icon, value, label, isActive, accentColor }: MetricProps) {
  return (
    <div className="flex flex-col items-center gap-1 flex-1">
      <div style={{ color: isActive ? accentColor : 'rgba(148,163,184,0.4)' }}>
        {icon}
      </div>
      <span
        className="font-bold tabular-nums"
        style={{
          fontSize: '28px',
          lineHeight: 1,
          color: isActive ? accentColor : 'rgba(148,163,184,0.35)',
          textShadow: isActive ? `0 0 16px ${accentColor}80` : 'none',
          transition: 'color 0.3s ease, text-shadow 0.3s ease',
          fontVariantNumeric: 'tabular-nums',
          letterSpacing: '-0.02em',
        }}
      >
        {value}
      </span>
      <span
        className="text-xs tracking-[0.15em] uppercase font-medium"
        style={{ color: 'rgba(148,163,184,0.5)' }}
      >
        {label}
      </span>
    </div>
  );
}

export default function SensorDisplay({ steps, headingDegrees, isActive, sensorsAvailable }: SensorDisplayProps) {
  return (
    <div
      className="flex flex-col gap-2"
      style={{
        background: 'rgba(10,5,21,0.85)',
        backdropFilter: 'blur(24px)',
        border: '1px solid rgba(168,85,247,0.2)',
        borderRadius: '16px',
        padding: '16px 24px 12px',
        boxShadow: '0 8px 40px rgba(0,0,0,0.5), 0 0 1px rgba(168,85,247,0.3)',
      }}
    >
      <div className="flex items-center justify-between">
        <div className="flex gap-0 flex-1">
          <Metric
            icon={<Footprints size={16} strokeWidth={1.5} />}
            value={isActive ? steps.toString() : '--'}
            label="Steps"
            isActive={isActive}
            accentColor="#00ff88"
          />

          <div
            className="self-stretch"
            style={{
              width: '1px',
              background: 'rgba(168,85,247,0.15)',
              margin: '4px 0',
            }}
          />

          <Metric
            icon={<Compass size={16} strokeWidth={1.5} />}
            value={isActive ? `${headingDegrees}°` : '--'}
            label="Heading"
            isActive={isActive}
            accentColor="#a78bfa"
          />

          <div
            className="self-stretch"
            style={{
              width: '1px',
              background: 'rgba(168,85,247,0.15)',
              margin: '4px 0',
            }}
          />

          <div className="flex flex-col items-center gap-1 flex-1">
            <div
              className="w-2 h-2 rounded-full"
              style={{
                background: isActive ? '#00ff88' : 'rgba(148,163,184,0.3)',
                boxShadow: isActive ? '0 0 8px #00ff8880' : 'none',
                transition: 'all 0.3s ease',
              }}
            />
            <span
              className="font-bold text-xs tracking-[0.12em] uppercase"
              style={{
                color: isActive ? '#00ff88' : 'rgba(148,163,184,0.35)',
                textShadow: isActive ? '0 0 10px rgba(0,255,136,0.5)' : 'none',
              }}
            >
              {isActive ? 'PDR' : 'GPS'}
            </span>
            <span
              className="text-xs tracking-[0.15em] uppercase font-medium"
              style={{ color: 'rgba(148,163,184,0.5)' }}
            >
              Mode
            </span>
          </div>
        </div>
      </div>

      {!sensorsAvailable && isActive && (
        <div
          className="text-center text-xs py-1 px-2 rounded-md"
          style={{
            background: 'rgba(234,179,8,0.1)',
            border: '1px solid rgba(234,179,8,0.2)',
            color: 'rgba(234,179,8,0.8)',
            letterSpacing: '0.05em',
          }}
        >
          SIMULATION MODE — Sensors unavailable
        </div>
      )}
    </div>
  );
}
