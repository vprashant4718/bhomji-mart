'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { api } from '../../lib/api';
import { DeliveryLocation } from '../../lib/types';
import { JAIPUR_GOOGLE_BOUNDS, DEFAULT_JAIPUR_CENTER, POPULAR_JAIPUR_PLACES } from './mapConstants';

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
    gm_authFailure?: () => void;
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
  const mapInstanceRef = useRef<any>(null);
  const isMapMovingRef = useRef(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastGeocodedRef = useRef<{ lat: number; lng: number } | null>(null);
  const onSwitchRef = useRef(onSwitchToStandardMap);
  onSwitchRef.current = onSwitchToStandardMap;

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

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Array<{ name: string; subtext: string; lat: number; lng: number }>>([]);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  // Load Google Maps JavaScript API script (constant dependency array)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    window.gm_authFailure = () => {
      if (onSwitchRef.current) {
        onSwitchRef.current();
      } else {
        setScriptError('Map service unavailable. Please search or enter your address manually.');
      }
    };

    if (window.google && window.google.maps) {
      setIsScriptLoaded(true);
      return;
    }

    const existingScript = document.getElementById('google-maps-script');
    if (existingScript) {
      const onLoad = () => setIsScriptLoaded(true);
      existingScript.addEventListener('load', onLoad);
      return () => existingScript.removeEventListener('load', onLoad);
    }

    const script = document.createElement('script');
    script.id = 'google-maps-script';
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&loading=async&v=weekly`;
    script.async = true;
    script.defer = true;
    script.onload = () => setIsScriptLoaded(true);
    script.onerror = () => {
      if (onSwitchRef.current) {
        onSwitchRef.current();
      } else {
        setScriptError('Failed to load map. Please check your network connection.');
      }
    };

    document.head.appendChild(script);
  }, [apiKey]);

  // Reverse geocode via backend service (skips redundant calls for <5m jitter)
  const reverseGeocodeGoogle = useCallback(
    async (lat: number, lng: number, force = false) => {
      const prev = lastGeocodedRef.current;
      if (
        !force &&
        prev &&
        Math.abs(lat - prev.lat) < 0.00005 &&
        Math.abs(lng - prev.lng) < 0.00005
      ) {
        return;
      }
      lastGeocodedRef.current = { lat, lng };

      setIsResolving(true);
      setResolveError(null);

      try {
        const backendRes = await api.reverseGeocode(lat, lng, 10);
        if (backendRes.success && backendRes.location) {
          const loc = backendRes.location;
          const isInsideJaipur =
            lat >= JAIPUR_GOOGLE_BOUNDS.south &&
            lat <= JAIPUR_GOOGLE_BOUNDS.north &&
            lng >= JAIPUR_GOOGLE_BOUNDS.west &&
            lng <= JAIPUR_GOOGLE_BOUNDS.east;
          const isZoneServiceable =
            isInsideJaipur && Boolean(loc.pincode) && serviceableZones.includes(loc.pincode);

          setResolvedLocation({
            ...loc,
            isServiceable: isZoneServiceable,
          });
        } else {
          setResolveError('Could not resolve address here. Please move the pin or enter your pincode.');
        }
      } catch {
        setResolveError('Could not resolve address here. Please move the pin or enter your pincode.');
      } finally {
        setIsResolving(false);
      }
    },
    [serviceableZones]
  );

  const reverseGeocodeRef = useRef(reverseGeocodeGoogle);
  reverseGeocodeRef.current = reverseGeocodeGoogle;

  // Initialize Google Map ONCE when script loads (supports both legacy & loading=async importLibrary)
  useEffect(() => {
    if (!isScriptLoaded || !mapElementRef.current || !window.google || !window.google.maps) return;
    if (mapInstanceRef.current) return;

    let cancelled = false;

    const initMap = async () => {
      let MapConstructor = window.google?.maps?.Map;
      if (typeof MapConstructor !== 'function' && typeof window.google?.maps?.importLibrary === 'function') {
        const mapsLib = await window.google.maps.importLibrary('maps');
        MapConstructor = mapsLib?.Map;
      }

      if (cancelled || typeof MapConstructor !== 'function' || !mapElementRef.current || mapInstanceRef.current) {
        return;
      }

      const startLat = initialLat || DEFAULT_JAIPUR_CENTER[0];
      const startLng = initialLng || DEFAULT_JAIPUR_CENTER[1];

      const map = new MapConstructor(mapElementRef.current, {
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
          reverseGeocodeRef.current(lat, lng);
        }, 450);
      });

      reverseGeocodeRef.current(startLat, startLng, true);
    };

    initMap().catch(() => {
      if (!cancelled && onSwitchRef.current) {
        onSwitchRef.current();
      }
    });

    return () => {
      cancelled = true;
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [isScriptLoaded]);

  // Pan smoothly if GPS retry updates initialLat/initialLng externally
  useEffect(() => {
    if (!mapInstanceRef.current || !initialLat || !initialLng) return;
    const prev = lastGeocodedRef.current;
    if (prev && Math.abs(initialLat - prev.lat) < 0.0001 && Math.abs(initialLng - prev.lng) < 0.0001) {
      return;
    }
    mapInstanceRef.current.panTo({ lat: initialLat, lng: initialLng });
    mapInstanceRef.current.setZoom(17);
    setCurrentCoords({ lat: initialLat, lng: initialLng });
    reverseGeocodeRef.current(initialLat, initialLng, true);
  }, [initialLat, initialLng]);

  // Search places via backend + Jaipur popular places (zero Google Places billing errors)
  useEffect(() => {
    const q = searchQuery.trim();
    if (!q || q.length < 2) {
      setSearchResults([]);
      return;
    }

    const localMatches = POPULAR_JAIPUR_PLACES.filter(
      (p) =>
        p.label.toLowerCase().includes(q.toLowerCase()) ||
        p.pin.toLowerCase().includes(q.toLowerCase())
    ).map((p) => ({ name: p.label, subtext: `Jaipur - ${p.pin}`, lat: p.lat, lng: p.lng }));

    setSearchResults(localMatches);

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await api.searchLocation(q);
        if (res.success && Array.isArray(res.suggestions)) {
          const remote = res.suggestions
            .filter((s) => typeof s.latitude === 'number' && typeof s.longitude === 'number')
            .map((s) => ({
              name: s.area || s.description,
              subtext: s.description || `${s.city}${s.pincode ? ` - ${s.pincode}` : ''}`,
              lat: s.latitude as number,
              lng: s.longitude as number,
            }));
          setSearchResults([...localMatches, ...remote].slice(0, 6));
        }
      } catch {
        // Keep local matches
      } finally {
        setIsSearching(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [searchQuery]);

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
                  Confirm Delivery Location
                </h3>
              </div>
              <p className="text-[11px] text-on-surface-variant truncate">
                Move the map or search to set your delivery pin.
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
              Street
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
              Satellite
            </button>
          </div>
        </div>

        {/* Search Box */}
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">
            search
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setShowSearchDropdown(true);
            }}
            onFocus={() => setShowSearchDropdown(true)}
            placeholder="Search area, street or landmark..."
            className="w-full bg-surface-container-low pl-9 pr-9 py-2 rounded-xl text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary border border-surface-container transition-all"
          />
          {isSearching ? (
            <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-primary text-[16px] animate-spin">
              progress_activity
            </span>
          ) : searchQuery ? (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSearchResults([]);
                setShowSearchDropdown(false);
              }}
              className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface text-[16px] cursor-pointer"
            >
              close
            </button>
          ) : null}

          {showSearchDropdown && searchResults.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1 bg-surface-container-lowest rounded-xl border border-surface-container shadow-xl max-h-52 overflow-y-auto z-30 divide-y divide-surface-container">
              {searchResults.map((item, idx) => (
                <button
                  key={`${item.name}-${idx}`}
                  type="button"
                  onClick={() => {
                    setShowSearchDropdown(false);
                    setSearchQuery(item.name);
                    if (mapInstanceRef.current) {
                      mapInstanceRef.current.panTo({ lat: item.lat, lng: item.lng });
                      mapInstanceRef.current.setZoom(18);
                    }
                    setCurrentCoords({ lat: item.lat, lng: item.lng });
                    reverseGeocodeRef.current(item.lat, item.lng, true);
                  }}
                  className="w-full px-3.5 py-2.5 text-left hover:bg-surface-container-low transition flex items-start gap-2 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px] text-primary shrink-0 mt-0.5">
                    location_on
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-on-surface truncate">{item.name}</div>
                    <div className="text-[11px] text-on-surface-variant truncate">{item.subtext}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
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
                  ? 'Finding address...'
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
                  <span>Deliverable</span>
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
                ? 'Confirm Location'
                : 'Delivery Unavailable Here'}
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
