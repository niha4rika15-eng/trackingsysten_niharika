export interface PDRPosition {
  lat: number;
  lng: number;
}

const METERS_PER_DEGREE_LAT = 111320;
const STEP_LENGTH_METERS = 0.75;

export function computePDRPosition(
  anchor: PDRPosition,
  steps: number[],
  headings: number[]
): PDRPosition {
  let deltaLat = 0;
  let deltaLng = 0;

  const count = Math.min(steps.length, headings.length);
  for (let i = 0; i < count; i++) {
    const thetaRad = (headings[i] * Math.PI) / 180;
    const stepMeters = steps[i] * STEP_LENGTH_METERS;
    deltaLat += stepMeters * Math.cos(thetaRad);
    deltaLng += stepMeters * Math.sin(thetaRad);
  }

  const metersPerDegreeLng =
    METERS_PER_DEGREE_LAT * Math.cos((anchor.lat * Math.PI) / 180);

  return {
    lat: anchor.lat + deltaLat / METERS_PER_DEGREE_LAT,
    lng: anchor.lng + deltaLng / metersPerDegreeLng,
  };
}

export function detectStep(
  prevMagnitude: number,
  currMagnitude: number,
  threshold = 12.0
): boolean {
  return prevMagnitude < threshold && currMagnitude >= threshold;
}

export function computeMagnitude(x: number, y: number, z: number): number {
  return Math.sqrt(x * x + y * y + z * z);
}
