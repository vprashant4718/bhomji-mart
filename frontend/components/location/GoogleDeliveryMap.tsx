'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { api } from '../../lib/api';
import { DeliveryLocation } from '../../lib/types';
import { JAIPUR_GOOGLE_BOUNDS, JAIPUR_HUBS, DEFAULT_JAIPUR_CENTER } from './mapConstants';

interface GoogleDeliveryMapProps {
  apiKey: string;
  initialLat: number;
  initialLng: number;
  initialAccuracy?: number;
  serviceableZones: string[];
  onConfirm: (location: DeliveryLocation) => void;
  onCancel: () => void;
  onRetryGPS: () => void;
  isDetectingGPS: boolean;
  onSwitchToStandardMap?: () => void;
}

declare global {
  interface Window {
    google: any;
    initGoogleMapsCallback?: () => void;
  }
}

export const GoogleDeliveryMap: React.FC<GoogleDeliveryMapProps> = ({
  apiKey,
  initialLat,
  initialLng,
  initialAccuracy,
  serviceableZones,
  onConfirm,
  onCancel,
  onRetryGPS,
  isDetectingGPS,
  onSwitchToStandardMap,
}) => {
  const mapElementRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const geocoderRef = useRef<any>(null);
  const isMapMovingRef = useRef(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  const [mapType, setMapType] = useState<'roadmap' | 'hybrid'>('roadmap');
  const [currentCoords, setCurrentCoords] = useState<{ lat: number; lng: number }>({
    lat: initialLat || DEFAULT_JAIPUR_CENTER[0],
    lng: initialLng || DEFAULT_JAIPUR_CENTER[1],
  });
  const [accuracy, setAccuracy] = useState<number | undefined>(initialAccuracy);
  const [isScriptLoaded, setIsScriptLoaded] = useState(false);
  const [scriptError, setScriptError] = useState<string | null>(null);

  const [resolvedLocation, setResolvedLocation] = useState<DeliveryLocation | null>(null);
  const [isResolving, setIsResolving] = useState(false);
  const [resolveError, setResolveError] = useState<string | null>(null);

  // Load Google Maps JavaScript API script
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (window.google && window.google.maps) {
      setIsScriptLoaded(true);
      return;
    }

    const existingScript = document.getElementById('google-maps-script');
    if (existingScript) {
      existingScript.addEventListener('load', () => setIsScriptLoaded(true));
      return;
    }

    const script = document.createElement('script');
    script.id = 'google-maps-script';
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places,geometry&v=weekly`;
    script.async = true;
    script.defer = true;
    script.onload = () => setIsScriptLoaded(true);
    script.onerror = () => {
      setScriptError('Failed to load Google Maps SDK. Please check API Key and network connection.');
    };

    document.head.appendChild(script);
  }, [apiKey]);

  // Reverse geocode with Google Geocoder API
  const reverseGeocodeGoogle = useCallback(
    (lat: number, lng: number) => {
      if (!window.google || !window.google.maps) return;

      if (!geocoderRef.current) {
        geocoderRef.current = new window.google.maps.Geocoder();
      }

      setIsResolving(true);
      setResolveError(null);

      geocoderRef.current.geocode(
        { location: { lat, lng } },
        (results: any[], status: string) => {
          if (status === 'OK' && results && results.length > 0) {
            setIsResolving(false);
            const top = results[0];
            let houseNo = '';
            let building = '';
            let street = '';
            let sublocality = '';
            let area = '';
            let city = 'Jaipur';
            let state = 'Rajasthan';
            let pincode = '';

            // Search components across all returned results for building and pincode
            for (const r of results) {
              for (const c of r.address_components || []) {
                const types = c.types || [];
                if (!houseNo && types.includes('street_number')) houseNo = c.long_name;
                if (!building && (types.includes('premise') || types.includes('subpremise'))) building = c.long_name;
                if (!street && types.includes('route')) street = c.long_name;
                if (!sublocality && (types.includes('sublocality_level_1') || types.includes('sublocality'))) sublocality = c.long_name;
                if (!area && types.includes('neighborhood')) area = c.long_name;
                if (types.includes('locality')) city = c.long_name;
                if (types.includes('administrative_area_level_1')) state = c.long_name;
                if (!pincode && types.includes('postal_code') && /^\d{6}$/.test(c.long_name.trim())) {
                  pincode = c.long_name.trim();
                }
              }
            }

            // Fallback pincode by known Jaipur zone if Google didn't return a 6-digit postal code
            if (!pincode) {
              if (lat >= 26.79 && lat <= 26.90 && lng >= 75.60 && lng <= 75.72) {
                pincode = '302026'; // Mahapura / Ajmer Rd / SEZ
              } else if (lat >= 26.83 && lat <= 26.89 && lng >= 75.73 && lng <= 75.79) {
                pincode = '302020'; // Mansarovar
              } else if (lat >= 26.88 && lat <= 26.94 && lng >= 75.71 && lng <= 75.77) {
                pincode = '302021'; // Vaishali Nagar
              }
            }

            const primaryArea = area || sublocality || street || building || 'Detected Location';
            const isInsideJaipur =
              lat >= JAIPUR_GOOGLE_BOUNDS.south &&
              lat <= JAIPUR_GOOGLE_BOUNDS.north &&
              lng >= JAIPUR_GOOGLE_BOUNDS.west &&
              lng <= JAIPUR_GOOGLE_BOUNDS.east;
            const isZoneServiceable = isInsideJaipur && Boolean(pincode) && serviceableZones.includes(pincode);

            setResolvedLocation({
              pincode,
              area: primaryArea,
              locality: sublocality || primaryArea,
              city,
              state,
              formattedAddress: top.formatted_address || `${primaryArea}, ${city}`,
              latitude: lat,
              longitude: lng,
              accuracy: 10,
              houseNo: houseNo || undefined,
              building: building || undefined,
              street: street || undefined,
              isServiceable: isZoneServiceable,
              provider: 'google',
            });
          } else {
            // Gracefully fallback to backend reverse geocode service
            api.reverseGeocode(lat, lng, 10)
              .then((backendRes) => {
                if (backendRes.success && backendRes.location) {
                  setResolvedLocation(backendRes.location);
                } else {
                  setResolveError('Could not resolve exact building address. Please move the pin or enter your pincode.');
                }
              })
              .catch(() => {
                setResolveError('Could not resolve exact building address. Please move the pin or enter your pincode.');
              })
              .finally(() => {
                setIsResolving(false);
              });
          }
        }
      );
    },
    [serviceableZones]
  );

  // Initialize Google Map
  useEffect(() => {
    if (!isScriptLoaded || !mapElementRef.current || !window.google || !window.google.maps) return;

    const startLat = initialLat || DEFAULT_JAIPUR_CENTER[0];
    const startLng = initialLng || DEFAULT_JAIPUR_CENTER[1];

    const map = new window.google.maps.Map(mapElementRef.current, {
      center: { lat: startLat, lng: startLng },
      zoom: 17,
      minZoom: 11,
      maxZoom: 21,
      mapTypeId: mapType,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
      zoomControl: false,
      gestureHandling: 'greedy',
      restriction: {
        latLngBounds: JAIPUR_GOOGLE_BOUNDS,
        strictBounds: false,
      },
    });

    mapInstanceRef.current = map;

    // Center pin listener: When map drags/pans, get center coordinates on idle
    map.addListener('dragstart', () => {
      isMapMovingRef.current = true;
    });

    map.addListener('idle', () => {
      isMapMovingRef.current = false;
      const center = map.getCenter();
      if (!center) return;

      const lat = center.lat();
      const lng = center.lng();
      setCurrentCoords({ lat, lng });

      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = setTimeout(() => {
        reverseGeocodeGoogle(lat, lng);
      }, 350);
    });

    // Attach Google Places Autocomplete to the search input
    if (searchInputRef.current && window.google.maps.places) {
      const autocomplete = new window.google.maps.places.Autocomplete(searchInputRef.current, {
        componentRestrictions: { country: 'in' },
        bounds: new window.google.maps.LatLngBounds(
          { lat: JAIPUR_GOOGLE_BOUNDS.south, lng: JAIPUR_GOOGLE_BOUNDS.west },
          { lat: JAIPUR_GOOGLE_BOUNDS.north, lng: JAIPUR_GOOGLE_BOUNDS.east }
        ),
        fields: ['geometry', 'name', 'formatted_address', 'address_components'],
      });

      autocomplete.addListener('place_changed', () => {
        const place = autocomplete.getPlace();
        if (place.geometry && place.geometry.location) {
          const newPos = place.geometry.location;
          map.panTo(newPos);
          map.setZoom(18);
          setCurrentCoords({ lat: newPos.lat(), lng: newPos.lng() });
          reverseGeocodeGoogle(newPos.lat(), newPos.lng());
        }
      });
    }

    // Initial reverse geocode
    reverseGeocodeGoogle(startLat, startLng);

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [isScriptLoaded, initialLat, initialLng, reverseGeocodeGoogle]);

  // Switch map type: Road vs Satellite
  const toggleMapType = (type: 'roadmap' | 'hybrid') => {
    setMapType(type);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setMapTypeId(type);
    }
  };

  const handleSnapToHub = (lat: number, lng: number) => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.panTo({ lat, lng });
      mapInstanceRef.current.setZoom(17);
      setCurrentCoords({ lat, lng });
      reverseGeocodeGoogle(lat, lng);
    }
  };

  const handleZoomIn = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setZoom(mapInstanceRef.current.getZoom() + 1);
    }
  };

  const handleZoomOut = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setZoom(mapInstanceRef.current.getZoom() - 1);
    }
  };

  const isServiceable = resolvedLocation?.isServiceable ?? false;

  const handleConfirmLocation = () => {
    if (resolvedLocation && isServiceable) {
      onConfirm({
        ...resolvedLocation,
        latitude: currentCoords.lat,
        longitude: currentCoords.lng,
        accuracy: 10,
      });
    }
  };

  if (scriptError) {
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-surface-container-lowest rounded-2xl border border-error/30 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-error-container text-error flex items-center justify-center">
          <span className="material-symbols-outlined text-[28px]">error</span>
        </div>
        <h3 className="text-sm font-bold text-on-surface">Google Maps Could Not Load</h3>
        <p className="text-xs text-on-surface-variant max-w-sm">{scriptError}</p>
        <button
          type="button"
          onClick={() => {
            if (onSwitchToStandardMap) {
              onSwitchToStandardMap();
            } else {
              onCancel();
            }
          }}
          className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold cursor-pointer hover:bg-primary/90 transition shadow-xs"
        >
          Use Standard Map View
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full w-full rounded-2xl overflow-hidden bg-surface border border-surface-container shadow-2xl animate-in fade-in duration-200">
      {/* Top Map Header & Google Places Search Bar */}
      <div className="bg-surface-container-lowest px-3.5 py-3 border-b border-surface-container space-y-2.5 z-20">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onCancel}
              className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface hover:bg-surface-container transition cursor-pointer shrink-0"
              aria-label="Back"
            >
              <span className="material-symbols-outlined text-[20px]">arrow_back</span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="text-xs sm:text-sm font-extrabold text-on-surface truncate">
                  Pinpoint Exact Delivery Location
                </h3>
                <span className="text-[10px] font-bold bg-primary/10 text-primary px-2 py-0.5 rounded-full shrink-0 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                  Google Maps
                </span>
                {onSwitchToStandardMap && (
                  <button
                    type="button"
                    onClick={onSwitchToStandardMap}
                    className="text-[10px] font-bold text-on-surface-variant hover:text-primary underline cursor-pointer shrink-0"
                    title="Switch back to OpenStreetMap / Esri view"
                  >
                    Use standard map
                  </button>
                )}
              </div>
              <p className="text-[11px] text-on-surface-variant truncate">
                Search building or move the map under the pin for doorstep delivery.
              </p>
            </div>
          </div>

          {/* Map Layer Switcher: Street vs Satellite */}
          <div className="flex items-center bg-surface-container-low p-0.5 rounded-xl border border-surface-container shrink-0">
            <button
              type="button"
              onClick={() => toggleMapType('roadmap')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                mapType === 'roadmap'
                  ? 'bg-surface-container-lowest text-primary shadow-2xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              🗺️ Street
            </button>
            <button
              type="button"
              onClick={() => toggleMapType('hybrid')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                mapType === 'hybrid'
                  ? 'bg-primary text-white shadow-2xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              🛰️ Satellite (Rooftops)
            </button>
          </div>
        </div>

        {/* Google Places Search Box */}
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">
            search
          </span>
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Search apartment, society, street or landmark (e.g. Manglam Grand City, Mahapura)..."
            className="w-full bg-surface-container-low pl-9 pr-4 py-2 rounded-xl text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary border border-surface-container transition-all"
          />
        </div>
      </div>

      {/* Quick Hub Shortcuts */}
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

      {/* Map Canvas with Center Pin Drop */}
      <div className="relative flex-1 w-full min-h-[320px] sm:min-h-[380px] bg-surface-container">
        <div ref={mapElementRef} className="absolute inset-0 w-full h-full z-0" />

        {/* Center Target Doorstep Pin (Swiggy / Blinkit style) */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-full pointer-events-none z-10 flex flex-col items-center">
          <div className="relative flex flex-col items-center">
            {/* Tooltip */}
            <div className="mb-1 px-2.5 py-0.5 rounded-full bg-surface-container-lowest text-primary text-[10px] font-extrabold shadow-md border border-surface-container flex items-center gap-1 whitespace-nowrap animate-pulse">
              <span className="material-symbols-outlined text-[12px] text-secondary">verified</span>
              <span>Order will be delivered here</span>
            </div>

            {/* Glowing Doorstep Pin */}
            <div className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center shadow-2xl border-2 border-white ring-4 ring-primary/30">
              <span className="material-symbols-outlined text-[24px]">location_on</span>
            </div>
            {/* Ground Shadow Target */}
            <div className="w-3 h-3 rounded-full bg-primary/40 blur-[1px] -mt-1.5"></div>
          </div>
        </div>

        {/* Floating Controls */}
        <div className="absolute right-3 bottom-4 z-10 flex flex-col gap-2">
          {/* Detect GPS Button */}
          <button
            type="button"
            onClick={onRetryGPS}
            disabled={isDetectingGPS}
            className="w-10 h-10 rounded-xl bg-surface-container-lowest text-primary hover:bg-surface-container shadow-md border border-surface-container flex items-center justify-center transition cursor-pointer disabled:opacity-50"
            title="Recenter to my GPS"
          >
            <span className={`material-symbols-outlined text-[20px] ${isDetectingGPS ? 'animate-spin' : ''}`}>
              {isDetectingGPS ? 'progress_activity' : 'my_location'}
            </span>
          </button>

          {/* Zoom Controls */}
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

      {/* Bottom Live Address Card */}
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
                  {isResolving ? 'Pinpointing rooftop address...' : resolvedLocation?.area || 'Detected Address'}
                </span>
                {isResolving && (
                  <span className="material-symbols-outlined text-[16px] text-primary animate-spin">
                    progress_activity
                  </span>
                )}
              </div>
              <p className="text-[11px] sm:text-xs text-on-surface-variant line-clamp-2 mt-0.5 leading-relaxed">
                {isResolving
                  ? 'Querying Google Geocoding for building and street...'
                  : resolveError
                  ? resolveError
                  : resolvedLocation?.formattedAddress ||
                    `Lat: ${currentCoords.lat.toFixed(5)}, Lon: ${currentCoords.lng.toFixed(5)}`}
              </p>
            </div>
          </div>

          {/* Serviceability pill */}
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
