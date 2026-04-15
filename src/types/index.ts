export type AppState = 'idle' | 'navigating';

export interface PDRState {
  isActive: boolean;
  steps: number;
  headingDegrees: number;
  currentPosition: { lat: number; lng: number } | null;
  sessionId: string | null;
  sensorsAvailable: boolean;
}
