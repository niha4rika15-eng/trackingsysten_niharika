import { useState, useEffect, useCallback } from 'react';

export interface OrientationData {
  alpha: number;
  beta: number;
  gamma: number;
}

export interface UseDeviceOrientationReturn {
  orientation: OrientationData | null;
  available: boolean;
  requestPermission: () => Promise<boolean>;
}

export function useDeviceOrientation(active: boolean): UseDeviceOrientationReturn {
  const [orientation, setOrientation] = useState<OrientationData | null>(null);
  const [available, setAvailable] = useState(true);

  const handleOrientation = useCallback((event: DeviceOrientationEvent) => {
    setOrientation({
      alpha: event.alpha ?? 0,
      beta: event.beta ?? 0,
      gamma: event.gamma ?? 0,
    });
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (typeof DeviceOrientationEvent === 'undefined') {
      setAvailable(false);
      return false;
    }

    const doe = DeviceOrientationEvent as typeof DeviceOrientationEvent & {
      requestPermission?: () => Promise<'granted' | 'denied' | 'default'>;
    };

    if (typeof doe.requestPermission === 'function') {
      try {
        const result = await doe.requestPermission();
        if (result === 'granted') return true;
        setAvailable(false);
        return false;
      } catch {
        setAvailable(false);
        return false;
      }
    }

    return true;
  }, []);

  useEffect(() => {
    if (!active) return;
    if (typeof DeviceOrientationEvent === 'undefined') {
      setAvailable(false);
      return;
    }

    window.addEventListener('deviceorientation', handleOrientation, { passive: true });
    return () => window.removeEventListener('deviceorientation', handleOrientation);
  }, [active, handleOrientation]);

  return { orientation, available, requestPermission };
}
