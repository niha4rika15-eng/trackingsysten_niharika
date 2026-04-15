import { useState, useRef, useEffect, useCallback } from 'react';
import { useDeviceMotion } from './useDeviceMotion';
import { useDeviceOrientation } from './useDeviceOrientation';
import { computeMagnitude, detectStep, computePDRPosition } from '../lib/pdrMath';
import { createSession, endSession } from '../lib/supabase';
import { AMITY_CENTER } from '../lib/locations';

interface PDRPosition {
  lat: number;
  lng: number;
}

export interface PDREngineState {
  isActive: boolean;
  steps: number;
  headingDegrees: number;
  currentPosition: PDRPosition | null;
  sessionId: string | null;
  sensorsAvailable: boolean;
  startSession: (anchorLat?: number, anchorLng?: number, destinationId?: string) => Promise<void>;
  stopSession: () => Promise<void>;
  requestPermissions: () => Promise<boolean>;
}

export function usePDREngine(): PDREngineState {
  const [isActive, setIsActive] = useState(false);
  const [steps, setSteps] = useState(0);
  const [headingDegrees, setHeadingDegrees] = useState(0);
  const [currentPosition, setCurrentPosition] = useState<PDRPosition | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sensorsAvailable, setSensorsAvailable] = useState(true);

  const anchorRef = useRef<PDRPosition>({ lat: AMITY_CENTER[0], lng: AMITY_CENTER[1] });
  const stepHistoryRef = useRef<number[]>([]);
  const headingHistoryRef = useRef<number[]>([]);
  const prevMagnitudeRef = useRef(0);
  const stepsRef = useRef(0);
  const headingRef = useRef(0);
  const sessionIdRef = useRef<string | null>(null);

  const simIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const { motion, available: motionAvailable, requestPermission: requestMotion } = useDeviceMotion(isActive);
  const { orientation, available: orientationAvailable, requestPermission: requestOrientation } = useDeviceOrientation(isActive);

  useEffect(() => {
    if (!motionAvailable || !orientationAvailable) {
      setSensorsAvailable(false);
    }
  }, [motionAvailable, orientationAvailable]);

  useEffect(() => {
    if (!isActive || !motion) return;

    const currMag = computeMagnitude(motion.x, motion.y, motion.z);
    if (detectStep(prevMagnitudeRef.current, currMag)) {
      const newSteps = stepsRef.current + 1;
      stepsRef.current = newSteps;
      setSteps(newSteps);

      stepHistoryRef.current.push(1);
      headingHistoryRef.current.push(headingRef.current);

      const newPos = computePDRPosition(
        anchorRef.current,
        stepHistoryRef.current,
        headingHistoryRef.current
      );
      setCurrentPosition(newPos);
    }
    prevMagnitudeRef.current = currMag;
  }, [motion, isActive]);

  useEffect(() => {
    if (!isActive || !orientation) return;
    const heading = ((orientation.alpha ?? 0) + 360) % 360;
    headingRef.current = heading;
    setHeadingDegrees(Math.round(heading));
  }, [orientation, isActive]);

  const startSimulation = useCallback(() => {
    simIntervalRef.current = setInterval(() => {
      const randomHeading = Math.random() * 360;
      headingRef.current = randomHeading;
      setHeadingDegrees(Math.round(randomHeading));

      if (Math.random() > 0.6) {
        const newSteps = stepsRef.current + 1;
        stepsRef.current = newSteps;
        setSteps(newSteps);

        stepHistoryRef.current.push(1);
        headingHistoryRef.current.push(randomHeading);

        const newPos = computePDRPosition(
          anchorRef.current,
          stepHistoryRef.current,
          headingHistoryRef.current
        );
        setCurrentPosition(newPos);
      }
    }, 800);
  }, []);

  const stopSimulation = useCallback(() => {
    if (simIntervalRef.current) {
      clearInterval(simIntervalRef.current);
      simIntervalRef.current = null;
    }
  }, []);

  const requestPermissions = useCallback(async (): Promise<boolean> => {
    const motionOk = await requestMotion();
    const orientationOk = await requestOrientation();
    const ok = motionOk && orientationOk;
    setSensorsAvailable(ok);
    return ok;
  }, [requestMotion, requestOrientation]);

  const startSession = useCallback(
    async (anchorLat?: number, anchorLng?: number, destinationId?: string) => {
      const lat = anchorLat ?? AMITY_CENTER[0];
      const lng = anchorLng ?? AMITY_CENTER[1];

      anchorRef.current = { lat, lng };
      stepHistoryRef.current = [];
      headingHistoryRef.current = [];
      stepsRef.current = 0;
      prevMagnitudeRef.current = 0;

      setSteps(0);
      setHeadingDegrees(0);
      setCurrentPosition({ lat, lng });
      setIsActive(true);

      const id = await createSession(lat, lng, destinationId);
      sessionIdRef.current = id;
      setSessionId(id);

      if (!sensorsAvailable) {
        startSimulation();
      }
    },
    [sensorsAvailable, startSimulation]
  );

  const stopSession = useCallback(async () => {
    setIsActive(false);
    stopSimulation();

    if (sessionIdRef.current) {
      await endSession(sessionIdRef.current, stepsRef.current);
      sessionIdRef.current = null;
      setSessionId(null);
    }
  }, [stopSimulation]);

  return {
    isActive,
    steps,
    headingDegrees,
    currentPosition,
    sessionId,
    sensorsAvailable,
    startSession,
    stopSession,
    requestPermissions,
  };
}
