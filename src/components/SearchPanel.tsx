import { useState } from 'react';
import { X, Search } from 'lucide-react';
import { E_BLOCK_LOCATIONS } from '../lib/locations';
import type { EBlockLocation } from '../lib/locations';
import LocationCard from './LocationCard';

interface SearchPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (location: EBlockLocation) => void;
}

export default function SearchPanel({ isOpen, onClose, onNavigate }: SearchPanelProps) {
  const [query, setQuery] = useState('');

  const filtered = E_BLOCK_LOCATIONS.filter(
    (loc) =>
      loc.name.toLowerCase().includes(query.toLowerCase()) ||
      loc.description.toLowerCase().includes(query.toLowerCase())
  );

  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-30"
        style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(2px)' }}
        onClick={onClose}
      />

      <div
        className="fixed bottom-0 left-0 right-0 z-40 flex flex-col"
        style={{
          background: 'rgba(10,5,21,0.97)',
          backdropFilter: 'blur(32px)',
          border: '1px solid rgba(168,85,247,0.2)',
          borderBottom: 'none',
          borderRadius: '20px 20px 0 0',
          maxHeight: '75vh',
          boxShadow: '0 -8px 40px rgba(124,58,237,0.2), 0 0 1px rgba(168,85,247,0.3)',
          animation: 'pcns-slide-up 0.3s cubic-bezier(0.25, 0.1, 0.25, 1)',
        }}
      >
        <div
          className="w-10 h-1 rounded-full mx-auto mt-3 mb-4"
          style={{ background: 'rgba(168,85,247,0.3)' }}
        />

        <div className="px-4 pb-3">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2
                className="font-bold text-base tracking-wide"
                style={{ color: '#e2e8f0' }}
              >
                E-BLOCK LOCATIONS
              </h2>
              <p className="text-xs mt-0.5" style={{ color: 'rgba(148,163,184,0.5)', letterSpacing: '0.08em' }}>
                Amity University · Floor 2
              </p>
            </div>
            <button
              onClick={onClose}
              className="flex items-center justify-center rounded-xl"
              style={{
                width: '36px',
                height: '36px',
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(168,85,247,0.2)',
                color: 'rgba(148,163,184,0.7)',
              }}
              aria-label="Close search panel"
            >
              <X size={16} strokeWidth={2} />
            </button>
          </div>

          <div
            className="flex items-center gap-2 rounded-xl px-3"
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(168,85,247,0.2)',
              height: '44px',
            }}
          >
            <Search size={16} color="rgba(168,85,247,0.6)" strokeWidth={1.5} />
            <input
              type="text"
              placeholder="Search locations..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="flex-1 bg-transparent text-sm focus:outline-none"
              style={{
                color: '#e2e8f0',
                caretColor: '#a78bfa',
              }}
              autoComplete="off"
            />
            {query && (
              <button onClick={() => setQuery('')} aria-label="Clear search">
                <X size={14} color="rgba(148,163,184,0.5)" />
              </button>
            )}
          </div>
        </div>

        <div
          className="flex-1 overflow-y-auto px-4 pb-8 flex flex-col gap-2"
          style={{ minHeight: 0 }}
        >
          {filtered.length === 0 ? (
            <div
              className="text-center py-8 text-sm"
              style={{ color: 'rgba(148,163,184,0.4)', letterSpacing: '0.05em' }}
            >
              No locations found
            </div>
          ) : (
            filtered.map((loc) => (
              <LocationCard
                key={loc.id}
                location={loc}
                onNavigate={(l) => {
                  onNavigate(l);
                  onClose();
                }}
              />
            ))
          )}
        </div>
      </div>
    </>
  );
}
