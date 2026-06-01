import { Navigation, MapPin } from 'lucide-react';

interface PunchInButtonProps {
  isActive: boolean;
  onClick: () => void;
}

export default function PunchInButton({ isActive, onClick }: PunchInButtonProps) {
  return (
    <div className="flex flex-col items-center gap-3">
      <button
        onClick={onClick}
        className="relative flex items-center justify-center rounded-full focus:outline-none"
        style={{
          width: '100px',
          height: '100px',
          background: isActive
            ? 'radial-gradient(circle at center, rgba(0,255,136,0.15) 0%, rgba(0,200,100,0.05) 100%)'
            : 'radial-gradient(circle at center, rgba(124,58,237,0.2) 0%, rgba(76,29,149,0.1) 100%)',
          border: isActive
            ? '2px solid rgba(0,255,136,0.7)'
            : '2px solid rgba(168,85,247,0.6)',
          boxShadow: isActive
            ? '0 0 30px rgba(0,255,136,0.4), 0 0 60px rgba(0,255,136,0.15), inset 0 0 20px rgba(0,255,136,0.05)'
            : '0 0 30px rgba(124,58,237,0.5), 0 0 60px rgba(124,58,237,0.2), inset 0 0 20px rgba(124,58,237,0.05)',
          backdropFilter: 'blur(16px)',
          transition: 'all 0.4s cubic-bezier(0.25, 0.1, 0.25, 1)',
        }}
        aria-label={isActive ? 'Punch Out — stop navigation' : 'Punch In — start PDR navigation'}
      >
        {isActive && (
          <span
            className="absolute inset-0 rounded-full"
            style={{
              border: '2px solid rgba(0,255,136,0.4)',
              animation: 'pcns-pulse 2s ease-out infinite',
            }}
          />
        )}
        {isActive && (
          <span
            className="absolute inset-0 rounded-full"
            style={{
              border: '2px solid rgba(0,255,136,0.2)',
              animation: 'pcns-pulse 2s ease-out 0.6s infinite',
            }}
          />
        )}

        <div className="relative z-10 flex flex-col items-center gap-1">
          {isActive ? (
            <Navigation size={28} color="#00ff88" strokeWidth={1.5} />
          ) : (
            <MapPin size={28} color="#c084fc" strokeWidth={1.5} />
          )}
        </div>
      </button>

      <div className="flex flex-col items-center gap-0.5">
        <span
          className="text-xs font-bold tracking-[0.2em] uppercase"
          style={{
            color: isActive ? '#00ff88' : '#c084fc',
            textShadow: isActive
              ? '0 0 12px rgba(0,255,136,0.6)'
              : '0 0 12px rgba(192,132,252,0.6)',
            transition: 'color 0.4s ease',
          }}
        >
          {isActive ? 'PUNCHED IN' : 'PUNCH IN'}
        </span>
        <span
          className="text-xs tracking-widest"
          style={{ color: isActive ? 'rgba(0,255,136,0.5)' : 'rgba(168,85,247,0.5)' }}
        >
          {isActive ? '● PDR ACTIVE' : '○ GPS READY'}
        </span>
      </div>
    </div>
  );
}
