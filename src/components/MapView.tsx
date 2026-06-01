import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, CircleMarker, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { E_BLOCK_LOCATIONS, AMITY_CENTER } from '../lib/locations';
import type { EBlockLocation } from '../lib/locations';
import FloorPlanOverlay from './FloorPlanOverlay';

delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

interface MapFlyToProps {
  lat: number;
  lng: number;
}

function MapFlyTo({ lat, lng }: MapFlyToProps) {
  const map = useMap();
  useEffect(() => {
    map.flyTo([lat, lng], 20, { duration: 1.5 });
  }, [lat, lng, map]);
  return null;
}

interface UserMarkerProps {
  lat: number;
  lng: number;
  isActive: boolean;
}

function UserMarker({ lat, lng, isActive }: UserMarkerProps) {
  return (
    <>
      {isActive && (
        <CircleMarker
          center={[lat, lng]}
          radius={14}
          pathOptions={{
            color: '#00ff88',
            fillColor: '#00ff88',
            fillOpacity: 0.12,
            weight: 1,
          }}
        />
      )}
      <CircleMarker
        center={[lat, lng]}
        radius={7}
        pathOptions={{
          color: isActive ? '#00ff88' : '#6366f1',
          fillColor: isActive ? '#00ff88' : '#818cf8',
          fillOpacity: 0.9,
          weight: 2,
        }}
      />
    </>
  );
}

const locationIcon = L.divIcon({
  className: '',
  html: `<div style="
    width:10px;height:10px;border-radius:50%;
    background:#a855f7;border:2px solid #c084fc;
    box-shadow:0 0 8px #a855f7;
  "></div>`,
  iconSize: [10, 10],
  iconAnchor: [5, 5],
});

interface MapViewProps {
  userPosition: { lat: number; lng: number } | null;
  isActive: boolean;
  flyToLocation: EBlockLocation | null;
  onLocationSelect: (location: EBlockLocation) => void;
}

export default function MapView({ userPosition, isActive, flyToLocation, onLocationSelect }: MapViewProps) {
  const mapRef = useRef<L.Map | null>(null);

  return (
    <div className="absolute inset-0 z-0">
      <MapContainer
        center={AMITY_CENTER}
        zoom={18}
        style={{ width: '100%', height: '100%', background: '#0a0515' }}
        zoomControl={false}
        ref={mapRef}
        attributionControl={false}
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          subdomains="abcd"
          maxZoom={22}
        />

        <FloorPlanOverlay />

        {E_BLOCK_LOCATIONS.map((loc) => (
          <Marker
            key={loc.id}
            position={[loc.lat, loc.lng]}
            icon={locationIcon}
            eventHandlers={{ click: () => onLocationSelect(loc) }}
          >
            <Popup className="pcns-popup">
              <div style={{
                background: 'rgba(10,5,21,0.95)',
                border: '1px solid rgba(168,85,247,0.4)',
                borderRadius: '8px',
                padding: '8px 12px',
                color: '#e2e8f0',
                fontSize: '12px',
                minWidth: '140px',
              }}>
                <div style={{ color: '#c084fc', fontWeight: 700, fontSize: '13px', marginBottom: '2px' }}>
                  {loc.name}
                </div>
                <div style={{ color: '#94a3b8', fontSize: '11px' }}>{loc.floor}</div>
              </div>
            </Popup>
          </Marker>
        ))}

        {userPosition && (
          <UserMarker lat={userPosition.lat} lng={userPosition.lng} isActive={isActive} />
        )}

        {flyToLocation && (
          <MapFlyTo lat={flyToLocation.lat} lng={flyToLocation.lng} />
        )}
      </MapContainer>
    </div>
  );
}
