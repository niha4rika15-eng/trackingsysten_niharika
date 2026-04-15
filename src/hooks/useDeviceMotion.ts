import { useState, useEffect, useRef, useCallback } from 'react';

export interface MotionData {
  x: number;
  y: number;
  z: number;
  magnitude: number;
}

export interface UseDeviceMotionReturn {
  motion: MotionData | null;
  available: boolean;
  requestPermission: () => Promise<boolean>;
}

export function useDeviceMotion(active: boolean): UseDeviceMotionReturn {
  const [motion, setMotion] = useState<MotionData | null>(null);
  const [available, setAvailable] = useState(true);
  const permissionGranted = useRef(false);

  const handleMotion = useCallback((event: DeviceMotionEvent) => {
    const acc = event.accelerationIncludingGravity;
    if (!acc) return;
    const x = acc.x ?? 0;
    const y = acc.y ?? 0;
    const z = acc.z ?? 0;
    const magnitude = Math.sqrt(x * x + y * y + z * z);
    setMotion({ x, y, z, magnitude });
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (typeof DeviceMotionEvent === 'undefined') {
      setAvailable(false);
      return false;
    }

    const dme = DeviceMotionEvent as typeof DeviceMotionEvent & {
      requestPermission?: () => Promise<'granted' | 'denied' | 'default'>;
    };

    if (typeof dme.requestPermission === 'function') {
      try {
        const result = await dme.requestPermission();
        if (result === 'granted') {
          permissionGranted.current = true;
          return true;
        }
        setAvailable(false);
        return false;
      } catch {
        setAvailable(false);
        return false;
      }
    }

    permissionGranted.current = true;
    return true;
  }, []);

  useEffect(() => {
    if (!active || !permissionGranted.current) return;
    if (typeof DeviceMotionEvent === 'undefined') {
      setAvailable(false);
      return;
    }

    window.addEventListener('devicemotion', handleMotion, { passive: true });
    return () => window.removeEventListener('devicemotion', handleMotion);
  }, [active, handleMotion]);

  return { motion, available, requestPermission };
}
