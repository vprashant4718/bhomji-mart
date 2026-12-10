'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { api } from '../../lib/api';
import { DeliveryLocation } from '../../lib/types';
import { GoogleDeliveryMap } from './GoogleDeliveryMap';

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

import {
  JAIPUR_MAP_BOUNDS,
  DEFAULT_JAIPUR_CENTER,
  JAIPUR_HUBS,
  POPULAR_JAIPUR_PLACES,
} from './mapConstants';

export { JAIPUR_MAP_BOUNDS, DEFAULT_JAIPUR_CENTER };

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
  const tileLayerRef = useRef<any>(null);

  // Google Maps API Key State
  const envGoogleKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';
  const [googleKey, setGoogleKey] = useState<string>(envGoogleKey);
  const [isUsingStandardMap, setIsUsingStandardMap] = useState<boolean>(false);
  const [showKeyModal, setShowKeyModal] = useState<boolean>(false);
  const [keyInputText, setKeyInputText] = useState<string>('');
  const [saveKeyError, setSaveKeyError] = useState<string | null>(null);

  // Map Tile Layer: 'street' (OSM) vs 'satellite' (Esri World Imagery High-Res)
  const [mapLayer, setMapLayer] = useState<'street' | 'satellite'>('street');

  // Search input in standard view
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchResults, setShowSearchResults] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('bhomji_google_maps_api_key');
      if (stored && !googleKey) {
        setGoogleKey(stored);
      }
    }
  }, [googleKey]);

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

    // Skip Leaflet init if using Google Maps
    if (googleKey && !isUsingStandardMap) {
      return;
    }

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

      // Add base tile layer (Street or Satellite)
      const baseLayer =
        mapLayer === 'satellite'
          ? L.tileLayer(
              'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
              { maxZoom: 19 }
            )
          : L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
              maxZoom: 19,
              subdomains: ['a', 'b', 'c'],
            });

      baseLayer.addTo(map);
      tileLayerRef.current = baseLayer;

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
  }, [googleKey, isUsingStandardMap, startLat, startLng, startAcc, clampToJaipur, triggerReverseGeocode, mapLayer]);

  // Switch between Street and Satellite layers
  const toggleMapLayer = async (layer: 'street' | 'satellite') => {
    setMapLayer(layer);
    if (!mapInstanceRef.current) return;
    const L = (await import('leaflet')).default;
    if (tileLayerRef.current) {
      mapInstanceRef.current.removeLayer(tileLayerRef.current);
    }
    if (layer === 'satellite') {
      tileLayerRef.current = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 19 }
      ).addTo(mapInstanceRef.current);
    } else {
      tileLayerRef.current = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        subdomains: ['a', 'b', 'c'],
      }).addTo(mapInstanceRef.current);
    }
  };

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

  const handleSelectPlace = (place: { label: string; lat: number; lng: number; pin: string }) => {
    setSearchQuery(place.label);
    setShowSearchResults(false);
    handleSnapToHub(place.lat, place.lng);
  };

  const handleSaveApiKey = () => {
    const trimmed = keyInputText.trim();
    if (!trimmed) {
      setSaveKeyError('Please paste a valid Google Maps API Key');
      return;
    }
    if (!trimmed.startsWith('AIza')) {
      setSaveKeyError('A valid Google API Key typically begins with "AIza..."');
      return;
    }
    if (typeof window !== 'undefined') {
      localStorage.setItem('bhomji_google_maps_api_key', trimmed);
    }
    setGoogleKey(trimmed);
    setIsUsingStandardMap(false);
    setShowKeyModal(false);
    setSaveKeyError(null);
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

  // IF GOOGLE MAPS API KEY IS CONFIGURED AND NOT MANUALLY TOGGLED OFF:
  if (googleKey && !isUsingStandardMap) {
    return (
      <GoogleDeliveryMap
        apiKey={googleKey}
        initialLat={initialLat}
        initialLng={initialLng}
        initialAccuracy={initialAccuracy}
        serviceableZones={serviceableZones}
        onConfirm={onConfirm}
        onCancel={onCancel}
        onRetryGPS={onRetryGPS}
        isDetectingGPS={isDetectingGPS}
        onSwitchToStandardMap={() => setIsUsingStandardMap(true)}
      />
    );
  }

  // Check if position is within Jaipur and serviceable by Bhomji Mart
  const isInsideJaipur =
    currentCoords.lat >= JAIPUR_MAP_BOUNDS[0][0] &&
    currentCoords.lat <= JAIPUR_MAP_BOUNDS[1][0] &&
    currentCoords.lng >= JAIPUR_MAP_BOUNDS[0][1] &&
    currentCoords.lng <= JAIPUR_MAP_BOUNDS[1][1];

  const isServiceable = (resolvedLocation?.isServiceable ?? false) && isInsideJaipur;

  const filteredPlaces = searchQuery.trim()
    ? POPULAR_JAIPUR_PLACES.filter((p) =>
        p.label.toLowerCase().includes(searchQuery.toLowerCase()) || p.pin.includes(searchQuery)
      )
    : POPULAR_JAIPUR_PLACES;

  return (
    <div className="flex flex-col h-full w-full rounded-2xl overflow-hidden bg-surface border border-surface-container shadow-xl animate-in fade-in duration-200">
      {/* Top Map Action Bar */}
      <div className="bg-surface-container-lowest px-3.5 py-3 border-b border-surface-container space-y-2.5 z-20">
        <div className="flex items-center justify-between gap-2">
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
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="text-xs sm:text-sm font-extrabold text-on-surface truncate">
                  Select Exact Delivery Point
                </h3>
                <span className="text-[10px] font-bold bg-primary/10 text-primary px-2 py-0.5 rounded-full shrink-0">
                  Jaipur Zone
                </span>
                {googleKey && (
                  <button
                    type="button"
                    onClick={() => setIsUsingStandardMap(false)}
                    className="text-[10px] font-bold text-primary hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <span>⚡ Switch to Google Maps</span>
                  </button>
                )}
              </div>
              <p className="text-[11px] text-on-surface-variant truncate">
                Drag pin to your exact building entrance or rooftop.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Layer Switcher: Street vs Satellite Rooftop */}
            <div className="flex items-center bg-surface-container-low p-0.5 rounded-xl border border-surface-container">
              <button
                type="button"
                onClick={() => toggleMapLayer('street')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  mapLayer === 'street'
                    ? 'bg-surface-container-lowest text-primary shadow-2xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                🗺️ Street
              </button>
              <button
                type="button"
                onClick={() => toggleMapLayer('satellite')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  mapLayer === 'satellite'
                    ? 'bg-primary text-white shadow-2xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                🛰️ Satellite
              </button>
            </div>

            {/* Google Maps Activation Button */}
            {!googleKey && (
              <button
                type="button"
                onClick={() => setShowKeyModal(true)}
                className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500/10 text-amber-800 border border-amber-500/30 text-[11px] font-bold hover:bg-amber-500/20 transition cursor-pointer"
                title="Connect Google Maps JavaScript API for exact rooftop search"
              >
                <span className="material-symbols-outlined text-[14px]">map</span>
                <span>Google Maps</span>
              </button>
            )}
          </div>
        </div>

        {/* Search Society / Apartment Bar */}
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">
            search
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setShowSearchResults(true);
            }}
            onFocus={() => setShowSearchResults(true)}
            placeholder="Search Jaipur society, area (e.g. Manglam Grand City, Mahindra SEZ)..."
            className="w-full bg-surface-container-low pl-9 pr-8 py-1.5 rounded-xl text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary border border-surface-container transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setShowSearchResults(false);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          )}

          {/* Autocomplete Dropdown */}
          {showSearchResults && filteredPlaces.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1 bg-surface-container-lowest rounded-xl shadow-xl border border-surface-container max-h-48 overflow-y-auto z-30 divide-y divide-surface-container">
              {filteredPlaces.map((place) => (
                <button
                  key={place.label}
                  type="button"
                  onClick={() => handleSelectPlace(place)}
                  className="w-full px-3 py-2 text-left hover:bg-surface-container flex items-center justify-between text-xs transition cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="material-symbols-outlined text-[16px] text-primary shrink-0">location_on</span>
                    <span className="font-semibold text-on-surface truncate">{place.label}</span>
                  </div>
                  <span className="text-[10px] bg-surface-container-high px-2 py-0.5 rounded-full text-on-surface-variant shrink-0 font-bold">
                    {place.pin}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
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

      {/* Modal: Enable / Configure Google Maps API Key */}
      {showKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-surface-container-lowest rounded-3xl max-w-md w-full p-6 shadow-2xl border border-surface-container space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">map</span>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-on-surface">Enable Google Maps</h4>
                  <p className="text-[11px] text-on-surface-variant">Rooftop view & Google Places Search</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowKeyModal(false);
                  setSaveKeyError(null);
                }}
                className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface hover:bg-surface-container transition cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <div className="bg-surface-container-low p-3.5 rounded-2xl text-xs text-on-surface-variant space-y-1.5 leading-relaxed">
              <p className="font-semibold text-on-surface">Why Google Maps?</p>
              <p>
                Google Maps provides rooftop satellite clarity and Google Places autocomplete for societies like{' '}
                <em>Manglam Grand City, Mahapura</em> so delivery riders find your exact gate.
              </p>
              <p className="text-[11px] text-outline pt-1">
                You can configure <code className="bg-surface-container px-1 py-0.5 rounded text-primary font-mono text-[10px]">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> in <code className="bg-surface-container px-1 py-0.5 rounded font-mono text-[10px]">frontend/.env.local</code> or paste your key below:
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-on-surface">Google Maps API Key</label>
              <input
                type="password"
                value={keyInputText}
                onChange={(e) => {
                  setKeyInputText(e.target.value);
                  setSaveKeyError(null);
                }}
                placeholder="AIzaSy..."
                className="w-full bg-surface-container-low px-3.5 py-2.5 rounded-xl text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary border border-surface-container font-mono"
              />
              {saveKeyError && <p className="text-xs text-error font-medium">{saveKeyError}</p>}
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowKeyModal(false);
                  setSaveKeyError(null);
                }}
                className="w-1/2 py-2.5 rounded-xl text-xs font-bold text-on-surface hover:bg-surface-container transition cursor-pointer border border-surface-container"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveApiKey}
                className="w-1/2 py-2.5 rounded-xl text-xs font-bold bg-primary text-on-primary hover:bg-primary/95 transition shadow-xs cursor-pointer"
              >
                Activate Google Maps
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
