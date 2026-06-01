import { useState, useCallback } from 'react';
import { Search } from 'lucide-react';
import MapView from './components/MapView';
import PunchInButton from './components/PunchInButton';
import SensorDisplay from './components/SensorDisplay';
import SearchPanel from './components/SearchPanel';
import StatusBar from './components/StatusBar';
import PermissionModal from './components/PermissionModal';
import { usePDREngine } from './hooks/usePDREngine';
import type { EBlockLocation } from './lib/locations';
import { logVisit } from './lib/supabase';

export default function App() {
  const pdr = usePDREngine();

  const [showSearch, setShowSearch] = useState(false);
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [flyToLocation, setFlyToLocation] = useState<EBlockLocation | null>(null);

  const handlePunchInClick = useCallback(() => {
    if (pdr.isActive) {
      pdr.stopSession();
    } else {
      setShowPermissionModal(true);
    }
  }, [pdr]);

  const handleAllowSensors = useCallback(async () => {
    setShowPermissionModal(false);
    await pdr.requestPermissions();
    await pdr.startSession();
  }, [pdr]);

  const handleSkipPermission = useCallback(async () => {
    setShowPermissionModal(false);
    await pdr.startSession();
  }, [pdr]);

  const handleNavigate = useCallback(
    async (location: EBlockLocation) => {
      setFlyToLocation(location);
      if (pdr.sessionId) {
        await logVisit(pdr.sessionId, location.name);
      }
      setTimeout(() => setFlyToLocation(null), 3000);
    },
    [pdr.sessionId]
  );

  return (
    <div
      className="fixed inset-0 overflow-hidden"
      style={{ background: '#0a0515' }}
    >
      <div
        className="absolute inset-0 pointer-events-none z-0"
        style={{
          background: `
            radial-gradient(ellipse 80% 40% at 50% -10%, rgba(88,28,135,0.3) 0%, transparent 60%),
            radial-gradient(ellipse 60% 30% at 80% 110%, rgba(49,10,101,0.2) 0%, transparent 50%)
          `,
        }}
      />

      <MapView
        userPosition={pdr.currentPosition ?? { lat: 28.54510, lng: 77.33918 }}
        isActive={pdr.isActive}
        flyToLocation={flyToLocation}
        onLocationSelect={handleNavigate}
      />

      <StatusBar isActive={pdr.isActive} />

      <div
        className="fixed left-0 right-0 z-20 flex flex-col items-center gap-6 px-4"
        style={{ bottom: '120px' }}
      >
        <PunchInButton isActive={pdr.isActive} onClick={handlePunchInClick} />
      </div>

      <div
        className="fixed left-0 right-0 z-20 px-4"
        style={{ bottom: '16px' }}
      >
        <SensorDisplay
          steps={pdr.steps}
          headingDegrees={pdr.headingDegrees}
          isActive={pdr.isActive}
          sensorsAvailable={pdr.sensorsAvailable}
        />
      </div>

      <button
        className="fixed z-20 flex items-center justify-center rounded-full"
        style={{
          right: '20px',
          bottom: '152px',
          width: '48px',
          height: '48px',
          background: 'rgba(10,5,21,0.9)',
          backdropFilter: 'blur(16px)',
          border: '1px solid rgba(168,85,247,0.35)',
          boxShadow: '0 4px 20px rgba(0,0,0,0.4), 0 0 1px rgba(168,85,247,0.3)',
        }}
        onClick={() => setShowSearch(true)}
        aria-label="Search locations"
      >
        <Search size={20} color="#a78bfa" strokeWidth={1.5} />
      </button>

      <SearchPanel
        isOpen={showSearch}
        onClose={() => setShowSearch(false)}
        onNavigate={handleNavigate}
      />

      <PermissionModal
        isOpen={showPermissionModal}
        onAllow={handleAllowSensors}
        onSkip={handleSkipPermission}
      />
    </div>
  );
}
