import { Request, Response, NextFunction } from 'express';
import { getStoreSettings } from '../services/orderService.js';
import {
  reverseGeocodeCoordinates,
  ResolvedAddressResult,
} from '../services/reverseGeocodingService.js';

export interface LocationData {
  pincode: string;
  area: string;
  locality?: string;
  city: string;
  state: string;
  formattedAddress: string;
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  houseNo?: string;
  building?: string;
  street?: string;
  isServiceable: boolean;
  needsPincodeConfirmation?: boolean;
  isOutsideJaipur?: boolean;
  provider?: string;
}

/**
 * POST /api/location/reverse-geocode
 * Reverse-geocodes GPS coordinates into structured Indian address & validates serviceability
 */
export const reverseGeocode = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { latitude, longitude, accuracy } = req.body;

    if (latitude === undefined || longitude === undefined) {
      res.status(400).json({
        success: false,
        message: 'Latitude and longitude coordinates are required.',
      });
      return;
    }

    const latNum = Number(latitude);
    const lonNum = Number(longitude);
    const accNum = accuracy !== undefined ? Number(accuracy) : undefined;

    // Use multi-tier reverse geocoding service (Google -> Mappls -> Nominatim -> BDC -> Spatial Bounding Boxes)
    const resolved: ResolvedAddressResult = await reverseGeocodeCoordinates(latNum, lonNum, accNum);

    const settings = await getStoreSettings();
    const uniquePincodes = Array.from(new Set(settings.serviceablePincodes));
    const isServiceable =
      !resolved.isOutsideJaipur &&
      Boolean(resolved.pincode) &&
      uniquePincodes.includes(resolved.pincode);

    const location: LocationData = {
      pincode: resolved.pincode,
      area: resolved.area,
      locality: resolved.locality,
      city: resolved.city,
      state: resolved.state,
      formattedAddress: resolved.formattedAddress,
      latitude: resolved.latitude,
      longitude: resolved.longitude,
      accuracy: resolved.accuracy,
      houseNo: resolved.houseNo,
      building: resolved.building,
      street: resolved.street,
      isServiceable,
      needsPincodeConfirmation: resolved.needsPincodeConfirmation,
      isOutsideJaipur: resolved.isOutsideJaipur,
      provider: resolved.provider,
    };

    res.status(200).json({
      success: true,
      location,
      isServiceable,
      serviceablePincodes: uniquePincodes,
      message: isServiceable
        ? `Delivery available in ${resolved.area} (${resolved.pincode})! 30-45 min express active.`
        : resolved.isOutsideJaipur
        ? `Delivery is unavailable outside Jaipur. Bhomji Mart currently operates exclusively in Jaipur (${uniquePincodes.join(', ')}).`
        : resolved.pincode
        ? `Sorry, we do not deliver to ${resolved.area} (${resolved.pincode}) yet. Serving zones: ${uniquePincodes.join(', ')}.`
        : `Coordinates detected at ${resolved.area}. Please confirm your exact building on the map and enter your 6-digit postal pincode.`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/location/search
 * Search localities, areas, or pincodes with suggestions
 */
export const searchLocation = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { query } = req.body;
    const cleanQuery = String(query || '').trim();

    if (cleanQuery.length < 2) {
      res.status(200).json({ success: true, suggestions: [] });
      return;
    }

    const settings = await getStoreSettings();
    const suggestions: any[] = [];

    // If query is or starts with digits (e.g. "3020"), match store's serviceable pincodes first
    if (/^\d+$/.test(cleanQuery)) {
      const matchingPincodes = settings.serviceablePincodes.filter((p) =>
        p.startsWith(cleanQuery)
      );
      matchingPincodes.slice(0, 5).forEach((pin) => {
        suggestions.push({
          placeId: `pin-${pin}`,
          description: `Pincode ${pin} — Bhomji Mart Express Delivery Zone`,
          area: `Zone ${pin}`,
          city: pin.startsWith('302') ? 'Jaipur' : 'Local City',
          state: 'Rajasthan',
          pincode: pin,
          isServiceable: true,
        });
      });
    }

    // Query OpenStreetMap Nominatim for Indian localities / streets
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const nomRes = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
          cleanQuery
        )}&format=jsonv2&addressdetails=1&countrycodes=in&limit=6`,
        {
          headers: {
            'User-Agent': 'BhomjiMart-Grocery-App/1.0 (contact@bhomjimart.com)',
            'Accept-Language': 'en',
          },
          signal: controller.signal,
        }
      );
      clearTimeout(timeoutId);

      if (nomRes.ok) {
        const places: any = await nomRes.json();
        if (Array.isArray(places)) {
          for (const item of places) {
            const addr = item.address || {};
            const pin = (addr.postcode || '').replace(/\s+/g, '');
            const area =
              addr.suburb ||
              addr.neighbourhood ||
              addr.residential ||
              addr.village ||
              addr.road ||
              item.name ||
              '';
            const city =
              addr.city || addr.town || addr.county || addr.state_district || '';
            const state = addr.state || '';

            const isServiceable =
              Boolean(pin) && settings.serviceablePincodes.includes(pin);

            // Avoid duplicate suggestions
            if (!suggestions.some((s) => s.description === item.display_name)) {
              suggestions.push({
                placeId: item.place_id ? String(item.place_id) : `nom-${Math.random()}`,
                description: item.display_name,
                area: area || city,
                city,
                state,
                pincode: pin,
                latitude: item.lat ? parseFloat(item.lat) : undefined,
                longitude: item.lon ? parseFloat(item.lon) : undefined,
                isServiceable,
              });
            }
          }
        }
      }
    } catch {
      // Nominatim search timeout
    }

    res.status(200).json({
      success: true,
      suggestions: suggestions.slice(0, 8),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/location/check-serviceability
 * Check if a given pincode or area is in the store delivery radius
 */
export const checkServiceability = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { pincode } = req.body;
    const cleanPin = String(pincode || '')
      .trim()
      .replace(/\D/g, '');

    const settings = await getStoreSettings();
    const uniquePincodes = Array.from(new Set(settings.serviceablePincodes));
    const isServiceable = uniquePincodes.includes(cleanPin);

    res.status(200).json({
      success: true,
      pincode: cleanPin,
      isServiceable,
      serviceablePincodes: uniquePincodes,
      message: isServiceable
        ? `We deliver to ${cleanPin}! 30–45 min express delivery active.`
        : `Sorry, we do not deliver to pincode ${cleanPin} yet. Currently serving: ${uniquePincodes.join(', ')}.`,
    });
  } catch (error) {
    next(error);
  }
};
