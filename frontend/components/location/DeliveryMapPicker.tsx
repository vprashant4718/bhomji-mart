'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { api } from '../../lib/api';
import { DeliveryLocation } from '../../lib/types';

interface DeliveryMapPickerProps {
  initialLat: number;
  initialLng: number;
  initialAccuracy?: number;
  serviceableZones: string[];
  onConfirm: (location: DeliveryLocation) => void;
  onCancel: () => void;
  onRetryGPS: () => void;
  isDetectingGPS: boolean;
}

// Strict Geographical Bounding Box for Jaipur Delivery Area
// South: 26.68 (Sitapura / Vatika), North: 27.08 (Amer / Vishwakarma)
// West: 75.55 (Mahapura / Bagru / SEZ / Ajmer Rd), East: 75.98 (Kanota / Bassi)
export const JAIPUR_MAP_BOUNDS: [[number, number], [number, number]] = [
  [26.68, 75.55], // Southwest
  [27.08, 75.98], // Northeast
];

// Default delivery hub center in Mahapura / Ajmer Road, Jaipur (302026)
export const DEFAULT_JAIPUR_CENTER: [number, number] = [26.8528, 75.6782];

// Popular Jaipur Hub Shortcuts
const JAIPUR_HUBS = [
  { name: 'Mahapura (302026)', lat: 26.8528, lng: 75.6782, pin: '302026' },
  { name: 'Mansarovar (302020)', lat: 26.8550, lng: 75.7600, pin: '302020' },
  { name: 'Vaishali Nagar (302021)', lat: 26.9020, lng: 75.7430, pin: '302021' },
];

export const DeliveryMapPicker: React.FC<DeliveryMapPickerProps> = ({
  initialLat,
  initialLng,
  initialAccuracy,
  serviceableZones,
  onConfirm,
  onCancel,
  onRetryGPS,
  isDetectingGPS,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const accuracyCircleRef = useRef<any>(null);

  // Check if detected coords are coarse (e.g. desktop WiFi > 2500m) or outside Jaipur
  const isOutsideJaipurInitial =
    initialLat < JAIPUR_MAP_BOUNDS[0][0] ||
    initialLat > JAIPUR_MAP_BOUNDS[1][0] ||
    initialLng < JAIPUR_MAP_BOUNDS[0][1] ||
    initialLng > JAIPUR_MAP_BOUNDS[1][1];
  const isCoarseInitial = (initialAccuracy || 0) > 2500;

  // Sanitize starting position to Jaipur center if inaccurate
  const startLat = isOutsideJaipurInitial || isCoarseInitial ? DEFAULT_JAIPUR_CENTER[0] : initialLat;
  const startLng = isOutsideJaipurInitial || isCoarseInitial ? DEFAULT_JAIPUR_CENTER[1] : initialLng;
  const startAcc = isCoarseInitial ? 35 : initialAccuracy;

  const [currentCoords, setCurrentCoords] = useState<{ lat: number; lng: number }>({
    lat: startLat,
    lng: startLng,
  });
  const [accuracy, setAccuracy] = useState<number | undefined>(startAcc);

  const [resolvedLocation, setResolvedLocation] = useState<DeliveryLocation | null>(null);
  const [isResolving, setIsResolving] = useState(false);
  const [resolveError, setResolveError] = useState<string | null>(null);
  const [coarseNotice, setCoarseNotice] = useState<string | null>(
    isOutsideJaipurInitial || isCoarseInitial
      ? 'Device location was approximate or outside Jaipur. Map is locked to our Jaipur delivery area.'
      : null
  );

  const reverseGeocodeTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Trigger backend reverse-geocoding for given coordinates
  const triggerReverseGeocode = useCallback(
    async (lat: number, lng: number, acc?: number) => {
      setIsResolving(true);
      setResolveError(null);

      try {
        const res = await api.reverseGeocode(lat, lng, acc);
        if (res.success && res.location) {
          setResolvedLocation(res.location);
        } else {
          setResolveError(res.message || 'Could not resolve address details for this location.');
        }
      } catch (err: any) {
        setResolveError(err.message || 'Failed to connect to location service. Please check connection.');
      } finally {
        setIsResolving(false);
      }
    },
    []
  );

  // Initial reverse geocode on mount
  useEffect(() => {
    triggerReverseGeocode(startLat, startLng, startAcc);
  }, [startLat, startLng, startAcc, triggerReverseGeocode]);

  // Clamp helper: keep coordinates strictly within Jaipur limits
  const clampToJaipur = useCallback((lat: number, lng: number) => {
    return {
      lat: Math.min(Math.max(lat, JAIPUR_MAP_BOUNDS[0][0] + 0.005), JAIPUR_MAP_BOUNDS[1][0] - 0.005),
      lng: Math.min(Math.max(lng, JAIPUR_MAP_BOUNDS[0][1] + 0.005), JAIPUR_MAP_BOUNDS[1][1] - 0.005),
    };
  }, []);

  // Initialize Leaflet map with STRICT Jaipur bounds
  useEffect(() => {
    let isCancelled = false;

    async function initMap() {
      if (typeof window === 'undefined' || !mapContainerRef.current) return;

      const L = (await import('leaflet')).default;
      if (isCancelled || !mapContainerRef.current) return;

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      // Initialize map instance restricted to Jaipur
      const map = L.map(mapContainerRef.current, {
        center: [startLat, startLng],
        zoom: 16,
        minZoom: 11,
        maxZoom: 19,
        maxBounds: JAIPUR_MAP_BOUNDS,
        maxBoundsViscosity: 1.0, // Hard wall: user cannot pan or scroll outside Jaipur!
        zoomControl: false,
        attributionControl: false,
      });
      mapInstanceRef.current = map;

      // Add high-clarity OpenStreetMap CartoDB Positron / OSM tiles
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        subdomains: ['a', 'b', 'c'],
      }).addTo(map);

      // Custom delivery pin DivIcon
      const pinIcon = L.divIcon({
        className: 'custom-delivery-pin',
        html: `
          <div class="relative flex flex-col items-center -translate-x-1/2 -translate-y-full cursor-grab active:cursor-grabbing">
            <div class="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center shadow-lg border-2 border-white ring-4 ring-primary/20 animate-bounce duration-700">
              <span class="material-symbols-outlined text-[24px]">location_on</span>
            </div>
            <div class="w-2.5 h-2.5 bg-primary/40 rounded-full blur-[1px] -mt-1"></div>
          </div>
        `,
        iconSize: [40, 48],
        iconAnchor: [20, 48],
      });

      // Add draggable marker
      const marker = L.marker([startLat, startLng], {
        draggable: true,
        icon: pinIcon,
        autoPan: true,
      }).addTo(map);
      markerRef.current = marker;

      // Accuracy circle if accuracy is known
      if (startAcc && startAcc > 0 && startAcc <= 500) {
        const circle = L.circle([startLat, startLng], {
          radius: Math.min(startAcc, 150),
          color: '#006e2f',
          fillColor: '#6bff8f',
          fillOpacity: 0.15,
          weight: 1,
        }).addTo(map);
        accuracyCircleRef.current = circle;
      }

      // Handle marker drag: clamp strictly within Jaipur
      marker.on('drag', () => {
        const pos = marker.getLatLng();
        const clamped = clampToJaipur(pos.lat, pos.lng);
        if (pos.lat !== clamped.lat || pos.lng !== clamped.lng) {
          marker.setLatLng([clamped.lat, clamped.lng]);
        }
      });

      // Handle marker dragend
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        const clamped = clampToJaipur(pos.lat, pos.lng);
        marker.setLatLng([clamped.lat, clamped.lng]);
        setCurrentCoords(clamped);

        if (accuracyCircleRef.current) {
          accuracyCircleRef.current.setLatLng([clamped.lat, clamped.lng]);
        }

        if (reverseGeocodeTimerRef.current) clearTimeout(reverseGeocodeTimerRef.current);
        reverseGeocodeTimerRef.current = setTimeout(() => {
          triggerReverseGeocode(clamped.lat, clamped.lng);
        }, 300);
      });

      // Handle click on map to move marker
      map.on('click', (e: any) => {
        const clamped = clampToJaipur(e.latlng.lat, e.latlng.lng);
        marker.setLatLng([clamped.lat, clamped.lng]);
        setCurrentCoords(clamped);

        if (accuracyCircleRef.current) {
          accuracyCircleRef.current.setLatLng([clamped.lat, clamped.lng]);
        }

        if (reverseGeocodeTimerRef.current) clearTimeout(reverseGeocodeTimerRef.current);
        reverseGeocodeTimerRef.current = setTimeout(() => {
          triggerReverseGeocode(clamped.lat, clamped.lng);
        }, 300);
      });
    }

    initMap();

    return () => {
      isCancelled = true;
      if (reverseGeocodeTimerRef.current) clearTimeout(reverseGeocodeTimerRef.current);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [startLat, startLng, startAcc, clampToJaipur, triggerReverseGeocode]);

  // Jump marker and pan map to a specific Jaipur hub
  const handleSnapToHub = (lat: number, lng: number) => {
    if (mapInstanceRef.current && markerRef.current) {
      mapInstanceRef.current.flyTo([lat, lng], 16, { duration: 0.8 });
      markerRef.current.setLatLng([lat, lng]);
      setCurrentCoords({ lat, lng });
      setAccuracy(25);
      setCoarseNotice(null);

      if (accuracyCircleRef.current) {
        accuracyCircleRef.current.setLatLng([lat, lng]);
        accuracyCircleRef.current.setRadius(25);
      }

      if (reverseGeocodeTimerRef.current) clearTimeout(reverseGeocodeTimerRef.current);
      reverseGeocodeTimerRef.current = setTimeout(() => {
        triggerReverseGeocode(lat, lng, 25);
      }, 250);
    }
  };

  const handleZoomIn = () => {
    if (mapInstanceRef.current) mapInstanceRef.current.zoomIn();
  };

  const handleZoomOut = () => {
    if (mapInstanceRef.current) mapInstanceRef.current.zoomOut();
  };

  const handleConfirmLocation = () => {
    if (resolvedLocation && isServiceable) {
      onConfirm({
        ...resolvedLocation,
        latitude: currentCoords.lat,
        longitude: currentCoords.lng,
        accuracy,
      });
    }
  };

  // Check if position is within Jaipur and serviceable by Bhomji Mart
  const isInsideJaipur =
    currentCoords.lat >= JAIPUR_MAP_BOUNDS[0][0] &&
    currentCoords.lat <= JAIPUR_MAP_BOUNDS[1][0] &&
    currentCoords.lng >= JAIPUR_MAP_BOUNDS[0][1] &&
    currentCoords.lng <= JAIPUR_MAP_BOUNDS[1][1];

  const isServiceable = (resolvedLocation?.isServiceable ?? false) && isInsideJaipur;

  return (
    <div className="flex flex-col h-full w-full rounded-2xl overflow-hidden bg-surface border border-surface-container shadow-xl animate-in fade-in duration-200">
      {/* Top Map Action Bar */}
      <div className="bg-surface-container-lowest px-4 py-3 border-b border-surface-container flex items-center justify-between gap-2 z-10">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onCancel}
            className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface hover:bg-surface-container transition cursor-pointer shrink-0"
            aria-label="Back to location list"
          >
            <span className="material-symbols-outlined text-[20px]">arrow_back</span>
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="text-xs sm:text-sm font-extrabold text-on-surface truncate">
                Select Exact Delivery Point
              </h3>
              <span className="text-[10px] font-bold bg-primary/10 text-primary px-2 py-0.5 rounded-full shrink-0">
                Jaipur Zone Only
              </span>
            </div>
            <p className="text-[11px] text-on-surface-variant truncate">
              Drag pin to your exact building gate or delivery entrance.
            </p>
          </div>
        </div>

        {/* GPS Accuracy Status Badge */}
        {accuracy !== undefined && (
          <div
            className={`hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
              accuracy <= 50
                ? 'bg-secondary-container/60 text-secondary'
                : accuracy <= 150
                ? 'bg-amber-500/10 text-amber-700 border border-amber-500/20'
                : 'bg-surface-container-high text-on-surface-variant'
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">
              {accuracy <= 50 ? 'gps_fixed' : 'location_searching'}
            </span>
            <span>
              {accuracy <= 50
                ? `High Precision (±${Math.round(accuracy)}m)`
                : `Area Locked (Jaipur)`}
            </span>
          </div>
        )}
      </div>

      {/* Quick Hub Jump Shortcuts Bar */}
      <div className="bg-surface-container-low px-4 py-1.5 border-b border-surface-container flex items-center gap-1.5 overflow-x-auto z-10">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-outline shrink-0 pr-1">
          Quick Hubs:
        </span>
        {JAIPUR_HUBS.map((hub) => (
          <button
            key={hub.name}
            type="button"
            onClick={() => handleSnapToHub(hub.lat, hub.lng)}
            className="px-2.5 py-0.5 rounded-full bg-surface-container-lowest hover:bg-primary hover:text-white border border-surface-container text-[11px] font-semibold text-on-surface transition-all cursor-pointer shrink-0 shadow-2xs"
          >
            📍 {hub.name}
          </button>
        ))}
      </div>

      {/* Notice Banner if coarse desktop WiFi was sanitized */}
      {coarseNotice && (
        <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 py-1.5 flex items-center justify-between gap-2 text-xs text-amber-800 z-10 animate-in fade-in">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="material-symbols-outlined text-[16px] text-amber-600 shrink-0">info</span>
            <span className="truncate">{coarseNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setCoarseNotice(null)}
            className="text-[11px] font-bold underline shrink-0 hover:text-amber-950 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Map Canvas Area */}
      <div className="relative flex-1 w-full min-h-[300px] sm:min-h-[360px] bg-surface-container">
        <div ref={mapContainerRef} className="absolute inset-0 w-full h-full z-0" />

        {/* Floating Instruction Pill */}
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 pointer-events-none">
          <div className="bg-surface-container-lowest/95 backdrop-blur-md px-3.5 py-1.5 rounded-full shadow-md border border-surface-container flex items-center gap-1.5 text-xs font-semibold text-primary">
            <span className="material-symbols-outlined text-[16px] text-secondary">pan_tool</span>
            <span>Drag pin to your doorstep</span>
          </div>
        </div>

        {/* Floating Map Controls */}
        <div className="absolute right-3 bottom-4 z-10 flex flex-col gap-2">
          {/* Recenter GPS Button */}
          <button
            type="button"
            onClick={onRetryGPS}
            disabled={isDetectingGPS}
            className="w-10 h-10 rounded-xl bg-surface-container-lowest text-primary hover:bg-surface-container shadow-md border border-surface-container flex items-center justify-center transition cursor-pointer disabled:opacity-50"
            title="Detect GPS"
          >
            <span
              className={`material-symbols-outlined text-[20px] ${
                isDetectingGPS ? 'animate-spin' : ''
              }`}
            >
              {isDetectingGPS ? 'progress_activity' : 'my_location'}
            </span>
          </button>

          {/* Zoom In & Out */}
          <div className="flex flex-col rounded-xl bg-surface-container-lowest shadow-md border border-surface-container overflow-hidden divide-y divide-surface-container">
            <button
              type="button"
              onClick={handleZoomIn}
              className="w-10 h-9 flex items-center justify-center text-on-surface hover:bg-surface-container transition cursor-pointer font-bold"
              title="Zoom In"
            >
              <span className="material-symbols-outlined text-[20px]">add</span>
            </button>
            <button
              type="button"
              onClick={handleZoomOut}
              className="w-10 h-9 flex items-center justify-center text-on-surface hover:bg-surface-container transition cursor-pointer font-bold"
              title="Zoom Out"
            >
              <span className="material-symbols-outlined text-[20px]">remove</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Live Address Card & Confirmation */}
      <div className="bg-surface-container-lowest p-4 sm:p-5 border-t border-surface-container space-y-3 z-10">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                isServiceable ? 'bg-primary/10 text-primary' : 'bg-error-container text-on-error-container'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">
                {isServiceable ? 'location_on' : 'location_off'}
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs sm:text-sm font-extrabold text-on-surface truncate block">
                  {isResolving
                    ? 'Pinpointing location...'
                    : resolvedLocation?.area || 'Detected Address'}
                </span>
                {isResolving && (
                  <span className="material-symbols-outlined text-[16px] text-primary animate-spin">
                    progress_activity
                  </span>
                )}
              </div>
              <p className="text-[11px] sm:text-xs text-on-surface-variant line-clamp-2 mt-0.5 leading-relaxed">
                {isResolving
                  ? 'Fetching street details from GPS...'
                  : resolveError
                  ? resolveError
                  : resolvedLocation?.formattedAddress ||
                    `Lat: ${currentCoords.lat.toFixed(5)}, Lon: ${currentCoords.lng.toFixed(5)}`}
              </p>
            </div>
          </div>

          {/* Serviceability indicator pill */}
          {!isResolving && (
            <div className="shrink-0">
              {isServiceable ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary-container/60 text-secondary text-[11px] font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
                  <span>30–45m Express</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-error-container text-on-error-container text-[11px] font-bold">
                  <span className="material-symbols-outlined text-[14px]">block</span>
                  <span>Outside Service Zone</span>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Warning if pin is outside serviceable delivery zones */}
        {!isServiceable && !isResolving && (
          <div className="p-2.5 rounded-xl bg-error-container/60 border border-error/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-on-error-container animate-in fade-in">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px] text-error shrink-0">cancel</span>
              <span>
                Delivery unavailable here. Bhomji Mart currently serves: <strong>{serviceableZones.join(', ')}</strong>.
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleSnapToHub(DEFAULT_JAIPUR_CENTER[0], DEFAULT_JAIPUR_CENTER[1])}
              className="px-2.5 py-1 rounded-lg bg-primary text-white text-[11px] font-bold hover:bg-primary/90 transition shadow-2xs cursor-pointer shrink-0 self-start sm:self-auto"
            >
              📍 Snap Pin to Mahapura (302026)
            </button>
          </div>
        )}

        {/* Action Button: Confirm & Proceed to Detail */}
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="py-2.5 px-4 rounded-xl text-xs font-bold text-on-surface hover:bg-surface-container transition cursor-pointer border border-surface-container shrink-0"
          >
            Change
          </button>
          <button
            type="button"
            onClick={handleConfirmLocation}
            disabled={isResolving || !resolvedLocation || !isServiceable}
            className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold transition shadow-xs flex items-center justify-center gap-2 ${
              isServiceable && !isResolving
                ? 'bg-primary hover:bg-primary/95 text-on-primary cursor-pointer hover:shadow-md'
                : 'bg-surface-container-high text-outline cursor-not-allowed opacity-60'
            }`}
          >
            <span>
              {isResolving
                ? 'Verifying Location...'
                : isServiceable
                ? 'Confirm Delivery Location & Enter House No.'
                : 'Delivery Unavailable Outside Jaipur'}
            </span>
            <span className="material-symbols-outlined text-[16px]">
              {isServiceable ? 'arrow_forward' : 'block'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
