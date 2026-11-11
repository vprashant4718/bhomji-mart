'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../lib/api';
import { useAuth } from './AuthContext';
import { DeliveryLocation, LocationSuggestion, Address } from '../lib/types';

export interface GPSDetectionResult {
  success: boolean;
  message: string;
  coords?: {
    latitude: number;
    longitude: number;
    accuracy: number;
    timestamp: number;
  };
  location?: DeliveryLocation;
  isServiceable?: boolean;
  accuracyQuality?: 'high' | 'medium' | 'low';
}

interface LocationContextType {
  location: DeliveryLocation | null;
  isLocationSelected: boolean;
  hasSkippedLocation: boolean;
  isLocationModalOpen: boolean;
  isDetecting: boolean;
  locationError: string | null;
  detectedGPS: {
    latitude: number;
    longitude: number;
    accuracy?: number;
  } | null;
  openLocationModal: () => void;
  closeLocationModal: () => void;
  skipLocation: () => void;
  setDetectedGPS: (coords: { latitude: number; longitude: number; accuracy?: number } | null) => void;
  detectCurrentLocation: () => Promise<GPSDetectionResult>;
  setPincodeLocation: (pincode: string, customArea?: string) => Promise<{ success: boolean; isServiceable: boolean; message: string }>;
  selectSavedAddress: (address: Address) => Promise<{ success: boolean; isServiceable: boolean; message: string }>;
  selectSuggestion: (suggestion: LocationSuggestion) => Promise<{ success: boolean; isServiceable: boolean; message: string }>;
  saveManualAddress: (data: {
    recipientName?: string;
    phone?: string;
    houseNo?: string;
    building?: string;
    streetAddress: string;
    locality?: string;
    landmark?: string;
    city: string;
    state?: string;
    pincode: string;
    latitude?: number;
    longitude?: number;
    accuracy?: number;
    label?: 'Home' | 'Work' | 'Other';
    deliveryInstructions?: string;
  }) => Promise<{ success: boolean; isServiceable: boolean; message: string }>;
  confirmDeliveryLocation: (location: DeliveryLocation, shouldSaveToBook?: boolean) => Promise<void>;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export const LocationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [location, setLocation] = useState<DeliveryLocation | null>(null);
  const [isLocationSelected, setIsLocationSelected] = useState(false);
  const [hasSkippedLocation, setHasSkippedLocation] = useState(false);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [detectedGPS, setDetectedGPS] = useState<{
    latitude: number;
    longitude: number;
    accuracy?: number;
  } | null>(null);

  const initialCheckRef = useRef(false);

  // Initialize on first visit: check localStorage & sessionStorage
  useEffect(() => {
    if (initialCheckRef.current) return;
    initialCheckRef.current = true;

    try {
      const saved = localStorage.getItem('bhomji_delivery_location');
      if (saved) {
        const parsed: DeliveryLocation = JSON.parse(saved);
        if (parsed && parsed.pincode) {
          setLocation(parsed);
          setIsLocationSelected(true);
          setHasSkippedLocation(false);

          // Asynchronously re-validate serviceability in the background
          api.checkLocationServiceability(parsed.pincode, parsed.latitude, parsed.longitude)
            .then((res) => {
              if (res.success && res.isServiceable !== parsed.isServiceable) {
                const updated = { ...parsed, isServiceable: res.isServiceable };
                setLocation(updated);
                localStorage.setItem('bhomji_delivery_location', JSON.stringify(updated));
              }
            })
            .catch(() => {});
          return;
        }
      }
    } catch {
      // Ignore parse error
    }

    // Check if customer already skipped location in this browser session
    const sessionSkipped = typeof window !== 'undefined' ? sessionStorage.getItem('bhomji_location_skipped') : null;
    if (sessionSkipped === 'true') {
      setHasSkippedLocation(true);
      setIsLocationSelected(false);
      setLocation(null);
      return;
    }

    // If first visit without location or skip, trigger modal
    setIsLocationSelected(false);
    setHasSkippedLocation(false);
    setLocation(null);
    setIsLocationModalOpen(true);
  }, []);

  // When user logs in, load saved addresses if no location is actively selected
  useEffect(() => {
    if (!user) return;

    // If customer already selected a location, preserve it
    const saved = localStorage.getItem('bhomji_delivery_location');
    if (saved) return;

    // Otherwise, check if user has a default address in their profile
    api.getAddresses()
      .then(async (res) => {
        if (res.success && res.addresses && res.addresses.length > 0) {
          const defaultAddr = res.addresses.find((a: any) => a.isDefault) || res.addresses[0];
          const areaName = defaultAddr.locality || defaultAddr.landmark || defaultAddr.streetAddress.split(',')[0] || defaultAddr.city;

          const servRes = await api.checkLocationServiceability(
            defaultAddr.pincode,
            defaultAddr.latitude,
            defaultAddr.longitude
          ).catch(() => null);

          const isServiceable = servRes?.isServiceable ?? true;

          const newLoc: DeliveryLocation = {
            pincode: defaultAddr.pincode,
            area: areaName.trim(),
            locality: defaultAddr.locality || defaultAddr.streetAddress,
            city: defaultAddr.city,
            state: defaultAddr.state,
            formattedAddress: defaultAddr.formattedAddress || `${defaultAddr.streetAddress}, ${defaultAddr.city} - ${defaultAddr.pincode}`,
            latitude: defaultAddr.latitude,
            longitude: defaultAddr.longitude,
            accuracy: defaultAddr.accuracy,
            houseNo: defaultAddr.houseNo,
            building: defaultAddr.building,
            isServiceable,
          };

          setLocation(newLoc);
          setIsLocationSelected(true);
          setHasSkippedLocation(false);
          localStorage.setItem('bhomji_delivery_location', JSON.stringify(newLoc));
          sessionStorage.removeItem('bhomji_location_skipped');
        }
      })
      .catch(() => {});
  }, [user]);

  const openLocationModal = useCallback(() => {
    setLocationError(null);
    setIsLocationModalOpen(true);
  }, []);

  const closeLocationModal = useCallback(() => {
    setIsLocationModalOpen(false);
    setLocationError(null);
  }, []);

  // Skip location selection for current session
  const skipLocation = useCallback(() => {
    setHasSkippedLocation(true);
    setIsLocationSelected(false);
    setLocation(null);
    localStorage.removeItem('bhomji_delivery_location');
    sessionStorage.setItem('bhomji_location_skipped', 'true');
    closeLocationModal();
  }, [closeLocationModal]);

  // Update location from a 6-digit postal pincode
  const setPincodeLocation = useCallback(
    async (
      pincode: string,
      customArea?: string
    ): Promise<{ success: boolean; isServiceable: boolean; message: string }> => {
      const clean = pincode.trim().replace(/\D/g, '');
      if (!/^\d{6}$/.test(clean)) {
        const msg = 'Please enter a valid 6-digit postal pincode.';
        setLocationError(msg);
        return { success: false, isServiceable: false, message: msg };
      }

      try {
        const res = await api.checkLocationServiceability(clean);
        const areaName = customArea || `Zone (${clean})`;
        const cityName = clean.startsWith('302') ? 'Jaipur' : 'Local City';

        const updatedLocation: DeliveryLocation = {
          pincode: clean,
          area: areaName,
          locality: areaName,
          city: cityName,
          state: 'Rajasthan',
          formattedAddress: `${areaName}, ${clean}`,
          isServiceable: !!res.isServiceable,
        };

        if (res.isServiceable) {
          setLocation(updatedLocation);
          setIsLocationSelected(true);
          setHasSkippedLocation(false);
          localStorage.setItem('bhomji_delivery_location', JSON.stringify(updatedLocation));
          sessionStorage.removeItem('bhomji_location_skipped');
          setLocationError(null);
          closeLocationModal();
          return {
            success: true,
            isServiceable: true,
            message: `Delivery available in ${clean}! 30-45 min express active.`,
          };
        } else {
          const msg = `Sorry, delivery is currently unavailable for pincode ${clean}.`;
          setLocationError(msg);
          return {
            success: true,
            isServiceable: false,
            message: msg,
          };
        }
      } catch {
        const msg = 'Could not verify pincode serviceability. Please try again.';
        setLocationError(msg);
        return { success: false, isServiceable: false, message: msg };
      }
    },
    [closeLocationModal]
  );

  // Update location when customer selects one of their saved addresses
  const selectSavedAddress = useCallback(
    async (addr: Address): Promise<{ success: boolean; isServiceable: boolean; message: string }> => {
      try {
        const servRes = await api.checkLocationServiceability(addr.pincode, addr.latitude, addr.longitude);
        const areaName = addr.locality || addr.landmark || addr.streetAddress.split(',')[0] || addr.city;

        const newLoc: DeliveryLocation = {
          pincode: addr.pincode,
          area: areaName.trim(),
          locality: addr.streetAddress,
          city: addr.city,
          state: addr.state,
          formattedAddress: addr.formattedAddress || `${addr.streetAddress}, ${addr.city} - ${addr.pincode}`,
          latitude: addr.latitude,
          longitude: addr.longitude,
          accuracy: addr.accuracy,
          houseNo: addr.houseNo,
          building: addr.building,
          isServiceable: !!servRes.isServiceable,
        };

        if (servRes.isServiceable) {
          setLocation(newLoc);
          setIsLocationSelected(true);
          setHasSkippedLocation(false);
          localStorage.setItem('bhomji_delivery_location', JSON.stringify(newLoc));
          sessionStorage.removeItem('bhomji_location_skipped');
          setLocationError(null);
          closeLocationModal();
          return {
            success: true,
            isServiceable: true,
            message: `Delivery set to ${addr.recipientName}'s address (${addr.pincode}).`,
          };
        } else {
          const msg = `Sorry, delivery is currently unavailable for saved address pincode ${addr.pincode}.`;
          setLocationError(msg);
          return { success: true, isServiceable: false, message: msg };
        }
      } catch {
        const msg = 'Could not verify saved address. Please try again.';
        setLocationError(msg);
        return { success: false, isServiceable: false, message: msg };
      }
    },
    [closeLocationModal]
  );

  // Update location from search suggestion
  const selectSuggestion = useCallback(
    async (
      suggestion: LocationSuggestion
    ): Promise<{ success: boolean; isServiceable: boolean; message: string }> => {
      const pin = suggestion.pincode ? suggestion.pincode.replace(/\D/g, '') : '';
      if (!pin || pin.length < 6) {
        // If pincode missing on suggestion, switch to map picker to resolve exact position
        if (suggestion.latitude && suggestion.longitude) {
          setDetectedGPS({
            latitude: suggestion.latitude,
            longitude: suggestion.longitude,
          });
          return {
            success: true,
            isServiceable: false,
            message: 'Please confirm your exact building on the map.',
          };
        }
        const msg = 'This location has no postal code. Please enter your pincode or select on map.';
        setLocationError(msg);
        return { success: false, isServiceable: false, message: msg };
      }

      try {
        const servRes = await api.checkLocationServiceability(pin, suggestion.latitude, suggestion.longitude);
        const newLoc: DeliveryLocation = {
          pincode: pin,
          area: suggestion.area || suggestion.city,
          locality: suggestion.description,
          city: suggestion.city,
          state: suggestion.state,
          formattedAddress: suggestion.description,
          latitude: suggestion.latitude,
          longitude: suggestion.longitude,
          isServiceable: !!servRes.isServiceable,
        };

        if (servRes.isServiceable) {
          setLocation(newLoc);
          setIsLocationSelected(true);
          setHasSkippedLocation(false);
          localStorage.setItem('bhomji_delivery_location', JSON.stringify(newLoc));
          sessionStorage.removeItem('bhomji_location_skipped');
          setLocationError(null);
          closeLocationModal();
          return {
            success: true,
            isServiceable: true,
            message: `Delivery set to ${newLoc.area} (${pin}).`,
          };
        } else {
          const msg = `Sorry, we don't deliver to ${suggestion.area || pin} yet.`;
          setLocationError(msg);
          return { success: true, isServiceable: false, message: msg };
        }
      } catch {
        const msg = 'Could not verify location. Please try again.';
        setLocationError(msg);
        return { success: false, isServiceable: false, message: msg };
      }
    },
    [closeLocationModal]
  );

  // Confirm confirmed location directly from map or confirmation sheet
  const confirmDeliveryLocation = useCallback(
    async (loc: DeliveryLocation, shouldSaveToBook = false) => {
      setLocation(loc);
      setIsLocationSelected(true);
      setHasSkippedLocation(false);
      localStorage.setItem('bhomji_delivery_location', JSON.stringify(loc));
      sessionStorage.removeItem('bhomji_location_skipped');
      setLocationError(null);

      // If customer is authenticated and wants to save
      if (user && shouldSaveToBook) {
        try {
          await api.createAddress({
            recipientName: user.name || 'Customer',
            phone: user.phone || '9999999999',
            streetAddress: loc.street || loc.locality || loc.formattedAddress,
            houseNo: loc.houseNo,
            building: loc.building,
            locality: loc.locality || loc.area,
            landmark: loc.landmark,
            formattedAddress: loc.formattedAddress,
            pincode: loc.pincode,
            city: loc.city || 'Jaipur',
            state: loc.state || 'Rajasthan',
            latitude: loc.latitude,
            longitude: loc.longitude,
            accuracy: loc.accuracy,
            label: 'Home',
            isDefault: true,
          });
        } catch {
          // Address creation silent failure
        }
      }

      closeLocationModal();
    },
    [user, closeLocationModal]
  );

  // Save manual full address
  const saveManualAddress = useCallback(
    async (data: {
      recipientName?: string;
      phone?: string;
      houseNo?: string;
      building?: string;
      streetAddress: string;
      locality?: string;
      landmark?: string;
      city: string;
      state?: string;
      pincode: string;
      latitude?: number;
      longitude?: number;
      accuracy?: number;
      label?: 'Home' | 'Work' | 'Other';
      deliveryInstructions?: string;
    }): Promise<{ success: boolean; isServiceable: boolean; message: string }> => {
      const cleanPin = data.pincode.trim().replace(/\D/g, '');
      if (!/^\d{6}$/.test(cleanPin)) {
        const msg = 'Please enter a valid 6-digit postal pincode.';
        setLocationError(msg);
        return { success: false, isServiceable: false, message: msg };
      }

      try {
        const servRes = await api.checkLocationServiceability(cleanPin, data.latitude, data.longitude);
        if (!servRes.isServiceable) {
          const msg = `Sorry, delivery is currently unavailable for pincode ${cleanPin}.`;
          setLocationError(msg);
          return { success: true, isServiceable: false, message: msg };
        }

        const areaName = data.locality || data.landmark || data.streetAddress.split(',')[0] || data.city;
        const fullFormatted = [
          data.houseNo,
          data.building,
          data.streetAddress,
          data.locality,
          data.landmark ? `Near ${data.landmark}` : '',
          `${data.city} - ${cleanPin}`,
        ]
          .filter(Boolean)
          .join(', ');

        const newLoc: DeliveryLocation = {
          pincode: cleanPin,
          area: areaName.trim(),
          locality: data.locality || data.streetAddress,
          city: data.city,
          state: data.state || 'Rajasthan',
          formattedAddress: fullFormatted,
          latitude: data.latitude,
          longitude: data.longitude,
          accuracy: data.accuracy,
          houseNo: data.houseNo,
          building: data.building,
          street: data.streetAddress,
          landmark: data.landmark,
          isServiceable: true,
          deliveryInstructions: data.deliveryInstructions,
        };

        // If customer is authenticated and provided recipient name, persist to backend addresses
        if (user && data.recipientName && data.phone) {
          await api.createAddress({
            recipientName: data.recipientName,
            phone: data.phone,
            streetAddress: data.streetAddress,
            houseNo: data.houseNo,
            building: data.building,
            locality: data.locality,
            landmark: data.landmark,
            formattedAddress: fullFormatted,
            pincode: cleanPin,
            city: data.city,
            state: data.state || 'Rajasthan',
            latitude: data.latitude,
            longitude: data.longitude,
            accuracy: data.accuracy,
            label: data.label || 'Home',
            isDefault: true,
            deliveryInstructions: data.deliveryInstructions,
          }).catch(() => {});
        }

        setLocation(newLoc);
        setIsLocationSelected(true);
        setHasSkippedLocation(false);
        localStorage.setItem('bhomji_delivery_location', JSON.stringify(newLoc));
        sessionStorage.removeItem('bhomji_location_skipped');
        setLocationError(null);
        closeLocationModal();

        return {
          success: true,
          isServiceable: true,
          message: `Delivery location confirmed for ${cleanPin}!`,
        };
      } catch {
        const msg = 'Failed to save address. Please try again.';
        setLocationError(msg);
        return { success: false, isServiceable: false, message: msg };
      }
    },
    [user, closeLocationModal]
  );

  // Exact Browser GPS / Geolocation detection (with high accuracy & fallback handling)
  const detectCurrentLocation = useCallback(async (): Promise<GPSDetectionResult> => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      const msg = 'Geolocation is not supported by your browser.';
      setLocationError(msg);
      return { success: false, message: msg };
    }

    setIsDetecting(true);
    setLocationError(null);

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude, accuracy } = position.coords;
          const timestamp = position.timestamp || Date.now();

          // Check if coordinates are coarse (e.g. laptop Wi-Fi IP > 2500m) or outside Jaipur bounds
          const isOutsideJaipur =
            latitude < 26.68 || latitude > 27.08 || longitude < 75.55 || longitude > 75.98;
          const isCoarse = accuracy > 2500 || isOutsideJaipur;

          // If coarse or outside Jaipur, sanitize coordinates to Jaipur delivery hub (Mahapura / Ajmer Rd)
          const targetLat = isCoarse ? 26.8528 : latitude;
          const targetLng = isCoarse ? 75.6782 : longitude;
          const targetAccuracy = isCoarse ? 35 : accuracy;

          // Classify accuracy quality
          let accuracyQuality: 'high' | 'medium' | 'low' = 'high';
          if (accuracy > 150) {
            accuracyQuality = 'low';
          } else if (accuracy > 50) {
            accuracyQuality = 'medium';
          }

          setDetectedGPS({ latitude: targetLat, longitude: targetLng, accuracy: targetAccuracy });

          try {
            // Call secure backend reverse geocoding endpoint
            const res = await api.reverseGeocode(targetLat, targetLng, targetAccuracy);
            setIsDetecting(false);

            if (res.success && res.location) {
              const loc = res.location;
              resolve({
                success: true,
                coords: { latitude: targetLat, longitude: targetLng, accuracy: targetAccuracy, timestamp },
                location: loc,
                isServiceable: res.isServiceable,
                accuracyQuality,
                message: isCoarse
                  ? 'Device location was approximate or outside Jaipur. Map locked to Jaipur delivery area.'
                  : res.message,
              });
              return;
            } else {
              const errMsg = res.message || 'Could not determine delivery address from GPS.';
              setLocationError(errMsg);
              resolve({
                success: true,
                coords: { latitude: targetLat, longitude: targetLng, accuracy: targetAccuracy, timestamp },
                accuracyQuality,
                message: errMsg,
              });
            }
          } catch (err: any) {
            setIsDetecting(false);
            const errMsg = err.message || 'Reverse geocoding failed. Please confirm on the map.';
            setLocationError(errMsg);
            resolve({
              success: true,
              coords: { latitude: targetLat, longitude: targetLng, accuracy: targetAccuracy, timestamp },
              accuracyQuality,
              message: errMsg,
            });
          }
        },
        (error) => {
          setIsDetecting(false);
          let msg = 'Unable to retrieve your location.';
          if (error.code === error.PERMISSION_DENIED) {
            msg = 'Location permission was denied. Please allow location access in your browser or search your address manually.';
          } else if (error.code === error.POSITION_UNAVAILABLE) {
            msg = 'Location signal unavailable. Please ensure device GPS is turned on, or search your area.';
          } else if (error.code === error.TIMEOUT) {
            msg = 'GPS detection timed out. Please try again or search your delivery pincode.';
          }
          setLocationError(msg);
          resolve({ success: false, message: msg });
        },
        {
          enableHighAccuracy: true,
          timeout: 20000,
          maximumAge: 0,
        }
      );
    });
  }, []);

  return (
    <LocationContext.Provider
      value={{
        location,
        isLocationSelected,
        hasSkippedLocation,
        isLocationModalOpen,
        isDetecting,
        locationError,
        detectedGPS,
        openLocationModal,
        closeLocationModal,
        skipLocation,
        setDetectedGPS,
        detectCurrentLocation,
        setPincodeLocation,
        selectSavedAddress,
        selectSuggestion,
        saveManualAddress,
        confirmDeliveryLocation,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
};

export const useLocation = () => {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
};
