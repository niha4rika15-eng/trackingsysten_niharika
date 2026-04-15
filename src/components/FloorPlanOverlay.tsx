import { Rectangle } from 'react-leaflet';
import { E_BLOCK_BOUNDS } from '../lib/locations';

interface FloorPlanOverlayProps {
  floorPlanUrl?: string;
}

export default function FloorPlanOverlay({ floorPlanUrl: _floorPlanUrl }: FloorPlanOverlayProps) {
  return (
    <Rectangle
      bounds={E_BLOCK_BOUNDS}
      pathOptions={{
        color: '#7c3aed',
        fillColor: '#4c1d95',
        fillOpacity: 0.08,
        weight: 1.5,
        dashArray: '6 4',
      }}
    />
  );
}
