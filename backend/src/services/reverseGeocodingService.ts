export interface ResolvedAddressResult {
  latitude: number;
  longitude: number;
  accuracy?: number;
  houseNo?: string;
  building?: string;
  street?: string;
  area: string;
  locality?: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
  formattedAddress: string;
  provider: 'google' | 'mappls' | 'osm_nominatim' | 'spatial' | 'manual';
  needsPincodeConfirmation: boolean;
  isOutsideJaipur: boolean;
}

export const JAIPUR_SERVICE_BOUNDS = {
  minLat: 26.68,
  maxLat: 27.08,
  minLon: 75.55,
  maxLon: 75.98,
};

export function isCoordinatesInsideJaipur(lat: number, lon: number): boolean {
  return (
    lat >= JAIPUR_SERVICE_BOUNDS.minLat &&
    lat <= JAIPUR_SERVICE_BOUNDS.maxLat &&
    lon >= JAIPUR_SERVICE_BOUNDS.minLon &&
    lon <= JAIPUR_SERVICE_BOUNDS.maxLon
  );
}

interface KnownPincodeZone {
  pincode: string;
  name: string;
  minLat: number;
  maxLat: number;
  minLon: number;
  maxLon: number;
}

// Well-defined geographical bounding boxes for Jaipur & Rajasthan delivery hubs
const JAIPUR_PINCODE_ZONES: KnownPincodeZone[] = [
  {
    pincode: '302026',
    name: 'Mahapura / Ajmer Road / Bhankrota',
    minLat: 26.790,
    maxLat: 26.900,
    minLon: 75.600,
    maxLon: 75.720,
  },
  {
    pincode: '302020',
    name: 'Mansarovar / Shipra Path / Madhyam Marg',
    minLat: 26.830,
    maxLat: 26.885,
    minLon: 75.735,
    maxLon: 75.785,
  },
  {
    pincode: '302021',
    name: 'Vaishali Nagar / Chitrakoot / Amrapali',
    minLat: 26.885,
    maxLat: 26.935,
    minLon: 75.715,
    maxLon: 75.765,
  },
  {
    pincode: '302019',
    name: 'Durgapura / Mahaveer Nagar',
    minLat: 26.835,
    maxLat: 26.875,
    minLon: 75.780,
    maxLon: 75.815,
  },
  {
    pincode: '302017',
    name: 'Malviya Nagar / Jawahar Circle / GT',
    minLat: 26.835,
    maxLat: 26.875,
    minLon: 75.805,
    maxLon: 75.850,
  },
  {
    pincode: '302018',
    name: 'Bapu Nagar / Gandhi Nagar / Tonk Road',
    minLat: 26.875,
    maxLat: 26.905,
    minLon: 75.800,
    maxLon: 75.830,
  },
  {
    pincode: '302015',
    name: 'Tonk Phatak / Barkat Nagar / Mahesh Nagar',
    minLat: 26.865,
    maxLat: 26.895,
    minLon: 75.780,
    maxLon: 75.805,
  },
  {
    pincode: '302001',
    name: 'Pink City / MI Road / C-Scheme / Ramganj',
    minLat: 26.905,
    maxLat: 26.940,
    minLon: 75.800,
    maxLon: 75.845,
  },
  {
    pincode: '302006',
    name: 'Civil Lines / Gopalbari / Station Road',
    minLat: 26.895,
    maxLat: 26.925,
    minLon: 75.770,
    maxLon: 75.800,
  },
  {
    pincode: '302012',
    name: 'Jhotwara / Khatipura / Sirsi Road',
    minLat: 26.925,
    maxLat: 26.975,
    minLon: 75.705,
    maxLon: 75.770,
  },
  {
    pincode: '302029',
    name: 'Sanganer Town / Airport Area',
    minLat: 26.800,
    maxLat: 26.840,
    minLon: 75.780,
    maxLon: 75.835,
  },
  {
    pincode: '302033',
    name: 'Pratap Nagar / Haldi Ghati Marg',
    minLat: 26.775,
    maxLat: 26.820,
    minLon: 75.800,
    maxLon: 75.855,
  },
  {
    pincode: '302022',
    name: 'Sitapura Industrial Area / RIICO',
    minLat: 26.745,
    maxLat: 26.790,
    minLon: 75.815,
    maxLon: 75.865,
  },
];

/**
 * Reverse geocodes coordinates with multi-provider fallbacks and structured Indian address decomposition
 */
export async function reverseGeocodeCoordinates(
  lat: number,
  lon: number,
  accuracy?: number
): Promise<ResolvedAddressResult> {
  const googleApiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const mapplsApiKey = process.env.MAPPLS_API_KEY;

  // 1. TIER 1: Google Maps Geocoding API if key configured
  if (googleApiKey) {
    try {
      const gRes = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lon}&key=${googleApiKey}`
      );
      if (gRes.ok) {
        const data: any = await gRes.json();
        if (data.status === 'OK' && Array.isArray(data.results) && data.results.length > 0) {
          const top = data.results[0];
          let houseNo = '';
          let building = '';
          let street = '';
          let locality = '';
          let area = '';
          let city = '';
          let state = '';
          let pincode = '';

          for (const c of top.address_components || []) {
            const types: string[] = c.types || [];
            if (types.includes('street_number')) houseNo = c.long_name;
            if (types.includes('premise') || types.includes('subpremise')) building = c.long_name;
            if (types.includes('route')) street = c.long_name;
            if (types.includes('sublocality_level_1') || types.includes('sublocality')) locality = c.long_name;
            if (types.includes('neighborhood')) area = c.long_name;
            if (types.includes('locality')) city = c.long_name;
            if (types.includes('administrative_area_level_1')) state = c.long_name;
            if (types.includes('postal_code') && /^\d{6}$/.test(c.long_name.trim())) {
              pincode = c.long_name.trim();
            }
          }

          const primaryArea = area || locality || street || city || 'Detected Location';
          return {
            latitude: lat,
            longitude: lon,
            accuracy,
            houseNo: houseNo || undefined,
            building: building || undefined,
            street: street || undefined,
            area: primaryArea,
            locality: locality || primaryArea,
            city: city || 'Jaipur',
            state: state || 'Rajasthan',
            pincode,
            formattedAddress: top.formatted_address || `${primaryArea}, ${city || 'Jaipur'}`,
            provider: 'google',
            needsPincodeConfirmation: !pincode,
            isOutsideJaipur: !isCoordinatesInsideJaipur(lat, lon),
          };
        }
      }
    } catch {
      // Proceed to next tier
    }
  }

  // 2. TIER 2: Mappls (MapmyIndia) Reverse Geocoding API if key configured
  if (mapplsApiKey) {
    try {
      const mRes = await fetch(
        `https://apis.mappls.com/advancedmaps/v1/${mapplsApiKey}/rev_geocode?lat=${lat}&lng=${lon}`
      );
      if (mRes.ok) {
        const data: any = await mRes.json();
        const resObj = data.results?.[0];
        if (resObj) {
          const pin = (resObj.pincode || '').replace(/\D/g, '');
          const areaName = resObj.subLocality || resObj.locality || resObj.village || resObj.city || 'Detected Location';
          return {
            latitude: lat,
            longitude: lon,
            accuracy,
            houseNo: resObj.houseNumber || undefined,
            building: resObj.houseName || undefined,
            street: resObj.street || undefined,
            area: areaName,
            locality: resObj.subLocality || areaName,
            city: resObj.city || resObj.district || 'Jaipur',
            state: resObj.state || 'Rajasthan',
            pincode: /^\d{6}$/.test(pin) ? pin : '',
            formattedAddress: resObj.formatted_address || `${areaName}, ${resObj.city || 'Jaipur'}`,
            provider: 'mappls',
            needsPincodeConfirmation: !/^\d{6}$/.test(pin),
            isOutsideJaipur: !isCoordinatesInsideJaipur(lat, lon),
          };
        }
      }
    } catch {
      // Proceed to next tier
    }
  }

  // 3. TIER 3: OpenStreetMap Nominatim with Structured Component Analysis
  let rawPincode = '';
  let rawHouseNo = '';
  let rawBuilding = '';
  let rawStreet = '';
  let rawArea = '';
  let rawLocality = '';
  let rawCity = '';
  let rawState = '';
  let rawDisplayName = '';

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4500);

    const nomRes = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&addressdetails=1`,
      {
        headers: {
          'User-Agent': 'BhomjiMart-QuickCommerce/2.0 (contact@bhomjimart.com)',
          'Accept-Language': 'en',
        },
        signal: controller.signal,
      }
    );
    clearTimeout(timeoutId);

    if (nomRes.ok) {
      const data: any = await nomRes.json();
      const addr = data.address || {};
      rawHouseNo = addr.house_number || '';
      rawBuilding = addr.building || addr.amenity || '';
      rawStreet = addr.road || addr.footway || addr.path || '';
      rawArea =
        addr.suburb ||
        addr.neighbourhood ||
        addr.residential ||
        addr.village ||
        addr.hamlet ||
        addr.quarter ||
        '';
      rawLocality = [addr.road, addr.suburb || addr.neighbourhood].filter(Boolean).join(', ');
      rawCity = addr.city || addr.town || addr.county || addr.state_district || 'Jaipur';
      rawState = addr.state || 'Rajasthan';
      rawDisplayName = data.display_name || '';

      const post = (addr.postcode || '').replace(/\s+/g, '');
      if (/^\d{6}$/.test(post)) {
        rawPincode = post;
      }
    }
  } catch {
    // Nominatim request aborted or timed out
  }

  // 4. TIER 4: BigDataCloud fallback if Nominatim was incomplete
  if (!rawPincode || !rawArea) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const bdcRes = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`,
        { signal: controller.signal }
      );
      clearTimeout(timeoutId);

      if (bdcRes.ok) {
        const bdc: any = await bdcRes.json();
        if (!rawPincode && bdc.postcode && /^\d{6}$/.test(bdc.postcode.replace(/\s+/g, ''))) {
          rawPincode = bdc.postcode.replace(/\s+/g, '');
        }
        if (!rawArea) {
          rawArea = bdc.locality || bdc.principalSubdivision || '';
        }
        if (!rawCity || rawCity === 'Jaipur') {
          rawCity = bdc.city || bdc.locality || rawCity || 'Jaipur';
        }
        if (!rawState) {
          rawState = bdc.principalSubdivision || 'Rajasthan';
        }
      }
    } catch {
      // BigDataCloud failed
    }
  }

  // 5. TIER 5: Spatial Polygon & Centroid Engine for Postal Codes
  // If the online reverse geocoders gave GPS coordinates in a known zone but couldn't resolve the 6-digit postal code
  let spatialMatch: KnownPincodeZone | undefined;
  if (!rawPincode) {
    spatialMatch = JAIPUR_PINCODE_ZONES.find(
      (z) => lat >= z.minLat && lat <= z.maxLat && lon >= z.minLon && lon <= z.maxLon
    );
    if (spatialMatch) {
      rawPincode = spatialMatch.pincode;
      if (!rawArea) {
        rawArea = spatialMatch.name.split('/')[0].trim();
      }
    }
  }

  const cleanArea = rawArea || (rawStreet ? `${rawStreet} Area` : rawCity || 'Detected Location');
  const cleanLocality = rawLocality || cleanArea;

  const displayAddress = rawDisplayName
    ? rawDisplayName.split(',').slice(0, 4).join(',').trim()
    : `${cleanArea}, ${rawCity || 'Jaipur'}${rawPincode ? ` - ${rawPincode}` : ''}`;

  return {
    latitude: lat,
    longitude: lon,
    accuracy,
    houseNo: rawHouseNo || undefined,
    building: rawBuilding || undefined,
    street: rawStreet || undefined,
    area: cleanArea,
    locality: cleanLocality,
    city: rawCity || 'Jaipur',
    state: rawState || 'Rajasthan',
    pincode: rawPincode,
    formattedAddress: displayAddress,
    provider: spatialMatch ? 'spatial' : 'osm_nominatim',
    needsPincodeConfirmation: !rawPincode,
    isOutsideJaipur: !isCoordinatesInsideJaipur(lat, lon),
  };
}

