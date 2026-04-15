import { Layers, Satellite } from 'lucide-react';

interface StatusBarProps {
  isActive: boolean;
}

export default function StatusBar({ isActive }: StatusBarProps) {
  return (
    <div
      className="fixed top-0 left-0 right-0 z-20 flex items-center justify-between px-4 py-3"
      style={{
        background: 'rgba(10,5,21,0.9)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(168,85,247,0.15)',
        boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
      }}
    >
      <div className="flex items-center gap-2">
        <div
          className="flex items-center justify-center rounded-lg"
          style={{
            width: '32px',
            height: '32px',
            background: 'rgba(124,58,237,0.2)',
            border: '1px solid rgba(124,58,237,0.4)',
          }}
        >
          <Layers size={16} color="#a78bfa" strokeWidth={1.5} />
        </div>
        <div className="flex flex-col">
          <span
            className="font-black tracking-[0.15em] text-sm leading-none"
            style={{
              color: '#e2e8f0',
              letterSpacing: '0.18em',
            }}
          >
            PCNS
          </span>
          <span
            className="text-xs leading-none mt-0.5"
            style={{
              color: 'rgba(167,139,250,0.7)',
              letterSpacing: '0.08em',
            }}
          >
            E-BLOCK · FLOOR 2
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full"
          style={{
            background: isActive ? 'rgba(0,255,136,0.08)' : 'rgba(99,102,241,0.1)',
            border: `1px solid ${isActive ? 'rgba(0,255,136,0.3)' : 'rgba(99,102,241,0.3)'}`,
          }}
        >
          <Satellite size={12} color={isActive ? '#00ff88' : '#818cf8'} strokeWidth={1.5} />
          <span
            className="text-xs font-bold tracking-wider"
            style={{
              color: isActive ? '#00ff88' : '#818cf8',
              fontSize: '10px',
              letterSpacing: '0.12em',
            }}
          >
            {isActive ? 'PDR' : 'GPS'}
          </span>
        </div>

        <div
          className="w-2 h-2 rounded-full"
          style={{
            background: isActive ? '#00ff88' : 'rgba(99,102,241,0.7)',
            boxShadow: isActive ? '0 0 8px rgba(0,255,136,0.7)' : '0 0 6px rgba(99,102,241,0.5)',
            animation: isActive ? 'pcns-dot-pulse 1.5s ease-in-out infinite' : 'none',
          }}
        />
      </div>
    </div>
  );
}
