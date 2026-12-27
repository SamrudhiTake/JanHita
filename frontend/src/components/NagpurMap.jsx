import { useEffect } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  CircleMarker,
  Circle,
  useMapEvents,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { AMRAVATI_CENTER, getTierMeta } from '../lib/constants';

// Fix default Leaflet marker icon paths in Vite bundles
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function RecenterMap({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center && typeof center[0] === 'number' && typeof center[1] === 'number') {
      map.setView(center, zoom ?? map.getZoom(), { animate: true });
    }
  }, [center?.[0], center?.[1], zoom, map]);
  return null;
}

function LocationClickPicker({ onPick }) {
  useMapEvents({
    click(e) {
      if (onPick) {
        onPick(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
      }
    },
  });
  return null;
}

export default function NagpurMap({
  complaints = [],
  center = AMRAVATI_CENTER,
  zoom = 13,
  heightClass = 'h-[360px]',
  pickerMode = false,
  selectedPosition = null,
  gpsAccuracy = null,
  onPickPosition = null,
  onSelectComplaint = null,
}) {
  const activeCenter =
    pickerMode && selectedPosition
      ? [selectedPosition.lat, selectedPosition.lng]
      : center;

  return (
    <div className={`w-full ${heightClass} rounded-md overflow-hidden border border-light-outline-variant relative`}>
      <MapContainer
        center={activeCenter}
        zoom={zoom}
        scrollWheelZoom={true}
        className="w-full h-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <RecenterMap center={activeCenter} zoom={zoom} />

        {pickerMode && (
          <>
            <LocationClickPicker onPick={onPickPosition} />
            {selectedPosition && gpsAccuracy && gpsAccuracy < 5000 && (
              <Circle
                center={[selectedPosition.lat, selectedPosition.lng]}
                radius={gpsAccuracy}
                pathOptions={{
                  color: '#006A61',
                  fillColor: '#006A61',
                  fillOpacity: 0.12,
                  weight: 1,
                }}
              />
            )}
            {selectedPosition && (
              <Marker
                position={[selectedPosition.lat, selectedPosition.lng]}
                draggable={true}
                eventHandlers={{
                  dragend(e) {
                    const pos = e.target.getLatLng();
                    if (onPickPosition) {
                      onPickPosition(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
                    }
                  },
                }}
              >
                <Popup>
                  <div className="text-body-sm">
                    <p className="font-label text-light-primary">Selected Issue Location</p>
                    <p className="font-mono text-xs text-light-on-surface-variant">
                      {selectedPosition.lat.toFixed(5)}, {selectedPosition.lng.toFixed(5)}
                    </p>
                  </div>
                </Popup>
              </Marker>
            )}
          </>
        )}

        {!pickerMode &&
          complaints.map((c) => {
            if (typeof c.latitude !== 'number' || typeof c.longitude !== 'number') return null;
            const tierMeta = getTierMeta(c.priority_tier || c.priority_score);
            const color = c.status === 'Resolved' ? '#15803D' : tierMeta.markerColor;
            return (
              <CircleMarker
                key={c.id}
                center={[c.latitude, c.longitude]}
                radius={9}
                pathOptions={{
                  color: '#FFFFFF',
                  weight: 2,
                  fillColor: color,
                  fillOpacity: 0.92,
                }}
                eventHandlers={{
                  click: () => {
                    if (onSelectComplaint) onSelectComplaint(c);
                  },
                }}
              >
                <Popup>
                  <div className="min-w-[200px] flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-light-primary font-semibold">{c.reference_id}</span>
                      <span className="text-xs font-semibold">{c.status} • {c.priority_score}/100</span>
                    </div>
                    <p className="font-semibold text-sm text-light-on-surface m-0">{c.title}</p>
                    <p className="text-xs text-light-on-surface-variant m-0">{c.ward} • {c.category}</p>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
      </MapContainer>
    </div>
  );
}
