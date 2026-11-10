'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api';
import { useAuth } from './AuthContext';

export interface DeliveryLocation {
  pincode: string;
  area: string;
  city: string;
  formattedAddress: string;
  isServiceable: boolean;
}

interface LocationContextType {
  location: DeliveryLocation;
  isLocationModalOpen: boolean;
  isDetecting: boolean;
  locationError: string | null;
  openLocationModal: () => void;
  closeLocationModal: () => void;
  detectCurrentLocation: () => Promise<{ success: boolean; message: string; pincode?: string }>;
  setPincodeLocation: (pincode: string, customArea?: string) => Promise<{ success: boolean; isServiceable: boolean; message: string }>;
  selectSavedAddress: (address: any) => void;
}

const DEFAULT_LOCATION: DeliveryLocation = {
  pincode: '302026',
  area: 'Mahapura, Ajmer Rd',
  city: 'Jaipur',
  formattedAddress: 'Mahapura, Jaipur, 302026',
  isServiceable: true,
};

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export const LocationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [location, setLocation] = useState<DeliveryLocation>(DEFAULT_LOCATION);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Initialize location from localStorage or user's default address
  useEffect(() => {
    try {
      const saved = localStorage.getItem('bhomji_delivery_location');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.pincode) {
          setLocation(parsed);
          return;
        }
      }
    } catch {
      // Ignore parse errors
    }

    // If logged in, fetch user's saved addresses
    if (user) {
      api.getAddresses()
        .then((res) => {
          if (res.success && res.addresses && res.addresses.length > 0) {
            const defaultAddr = res.addresses.find((a: any) => a.isDefault) || res.addresses[0];
            const areaName = defaultAddr.landmark || defaultAddr.streetAddress.split(',')[0] || defaultAddr.city;
            const newLoc: DeliveryLocation = {
              pincode: defaultAddr.pincode,
              area: areaName.trim(),
              city: defaultAddr.city,
              formattedAddress: `${areaName.trim()}, ${defaultAddr.city}, ${defaultAddr.pincode}`,
              isServiceable: true,
            };
            setLocation(newLoc);
            localStorage.setItem('bhomji_delivery_location', JSON.stringify(newLoc));
          }
        })
        .catch(() => {});
    }
  }, [user]);

  const openLocationModal = useCallback(() => {
    setLocationError(null);
    setIsLocationModalOpen(true);
  }, []);

  const closeLocationModal = useCallback(() => {
    setIsLocationModalOpen(false);
    setLocationError(null);
  }, []);

  // Update location from a 6-digit pincode
  const setPincodeLocation = useCallback(
    async (pincode: string, customArea?: string): Promise<{ success: boolean; isServiceable: boolean; message: string }> => {
      const clean = pincode.trim();
      if (!/^\d{6}$/.test(clean)) {
        return { success: false, isServiceable: false, message: 'Please enter a valid 6-digit postal pincode.' };
      }

      try {
        const res = await api.validatePincode(clean);
        const areaName = customArea || (clean.startsWith('302') ? 'Jaipur Zone' : `Zone (${clean})`);
        const cityName = clean.startsWith('302') ? 'Jaipur' : clean.startsWith('560') ? 'Bengaluru' : 'Local';

        const updatedLocation: DeliveryLocation = {
          pincode: clean,
          area: areaName,
          city: cityName,
          formattedAddress: `${areaName}, ${clean}`,
          isServiceable: !!res.isServiceable,
        };

        setLocation(updatedLocation);
        localStorage.setItem('bhomji_delivery_location', JSON.stringify(updatedLocation));

        return {
          success: true,
          isServiceable: !!res.isServiceable,
          message: res.isServiceable
            ? `Delivery available for ${clean}! 30-45 min express delivery active.`
            : `Delivery currently not available in pincode ${clean}.`,
        };
      } catch {
        return { success: false, isServiceable: false, message: 'Could not verify pincode. Please try again.' };
      }
    },
    []
  );

  // Update location when customer selects one of their saved addresses
  const selectSavedAddress = useCallback((addr: any) => {
    const areaName = addr.landmark || addr.streetAddress.split(',')[0] || addr.city;
    const newLoc: DeliveryLocation = {
      pincode: addr.pincode,
      area: areaName.trim(),
      city: addr.city,
      formattedAddress: `${areaName.trim()}, ${addr.city}, ${addr.pincode}`,
      isServiceable: true,
    };
    setLocation(newLoc);
    localStorage.setItem('bhomji_delivery_location', JSON.stringify(newLoc));
    closeLocationModal();
  }, [closeLocationModal]);

  // GPS / Geolocation detection
  const detectCurrentLocation = useCallback(async (): Promise<{ success: boolean; message: string; pincode?: string }> => {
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
          const { latitude, longitude } = position.coords;
          let detectedPincode = '';
          let detectedArea = '';
          let detectedCity = '';

          // 1. Try OpenStreetMap Nominatim reverse geocode
          try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 4500);

            const res = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`,
              {
                headers: { 'Accept-Language': 'en' },
                signal: controller.signal,
              }
            );
            clearTimeout(timeoutId);

            if (res.ok) {
              const data = await res.json();
              const addr = data.address || {};
              detectedPincode = (addr.postcode || '').replace(/\s+/g, '');
              detectedArea = addr.suburb || addr.neighbourhood || addr.residential || addr.village || addr.road || '';
              detectedCity = addr.city || addr.town || addr.county || addr.state_district || '';
            }
          } catch {
            // Nominatim fallback
          }

          // 2. Fallback to BigDataCloud client API if Nominatim didn't return a 6-digit pincode
          if (!detectedPincode || !/^\d{6}$/.test(detectedPincode)) {
            try {
              const bdcRes = await fetch(
                `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
              );
              if (bdcRes.ok) {
                const bdcData = await bdcRes.json();
                if (bdcData.postcode && /^\d{6}$/.test(bdcData.postcode.replace(/\s+/g, ''))) {
                  detectedPincode = bdcData.postcode.replace(/\s+/g, '');
                }
                detectedArea = detectedArea || bdcData.locality || bdcData.principalSubdivision || '';
                detectedCity = detectedCity || bdcData.city || bdcData.locality || '';
              }
            } catch {
              // Ignore secondary fallback error
            }
          }

          setIsDetecting(false);

          // If we got a valid pincode, apply it!
          if (detectedPincode && /^\d{6}$/.test(detectedPincode)) {
            const areaDisplay = detectedArea ? `${detectedArea}, ${detectedCity || 'Jaipur'}` : detectedCity || 'Current Location';
            const result = await setPincodeLocation(detectedPincode, areaDisplay);
            if (result.success) {
              resolve({
                success: true,
                pincode: detectedPincode,
                message: result.isServiceable
                  ? `Location detected: ${areaDisplay} (${detectedPincode})`
                  : `Detected ${detectedPincode}, but delivery is not available yet.`,
              });
              return;
            }
          }

          // If coordinates were found but no postal code, fallback to store delivery zone
          const msg = detectedArea
            ? `Detected near ${detectedArea}. Please enter your 6-digit pincode to confirm delivery.`
            : 'Could not automatically determine pincode from GPS. Please enter your 6-digit pincode below.';
          setLocationError(msg);
          resolve({ success: false, message: msg });
        },
        (error) => {
          setIsDetecting(false);
          let msg = 'Unable to retrieve location.';
          if (error.code === error.PERMISSION_DENIED) {
            msg = 'Location permission was denied. Please allow location access or type your pincode manually.';
          } else if (error.code === error.POSITION_UNAVAILABLE) {
            msg = 'Location signal unavailable. Please type your 6-digit pincode.';
          } else if (error.code === error.TIMEOUT) {
            msg = 'Location detection timed out. Please enter your pincode manually.';
          }
          setLocationError(msg);
          resolve({ success: false, message: msg });
        },
        {
          timeout: 8000,
          maximumAge: 60000,
          enableHighAccuracy: true,
        }
      );
    });
  }, [setPincodeLocation]);

  return (
    <LocationContext.Provider
      value={{
        location,
        isLocationModalOpen,
        isDetecting,
        locationError,
        openLocationModal,
        closeLocationModal,
        detectCurrentLocation,
        setPincodeLocation,
        selectSavedAddress,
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
