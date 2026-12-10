// Strict Geographical Bounding Box for Jaipur Delivery Area
// South: 26.68 (Sitapura / Vatika), North: 27.08 (Amer / Vishwakarma)
// West: 75.55 (Mahapura / Bagru / SEZ / Ajmer Rd), East: 75.98 (Kanota / Bassi)
export const JAIPUR_MAP_BOUNDS: [[number, number], [number, number]] = [
  [26.68, 75.55], // Southwest
  [27.08, 75.98], // Northeast
];

// Default delivery hub center in Mahapura / Ajmer Road, Jaipur (302026)
export const DEFAULT_JAIPUR_CENTER: [number, number] = [26.8528, 75.6782];

// Google Maps bounds for Jaipur
export const JAIPUR_GOOGLE_BOUNDS = {
  north: JAIPUR_MAP_BOUNDS[1][0],
  south: JAIPUR_MAP_BOUNDS[0][0],
  east: JAIPUR_MAP_BOUNDS[1][1],
  west: JAIPUR_MAP_BOUNDS[0][1],
};

// Popular Jaipur Hub Shortcuts
export const JAIPUR_HUBS = [
  { name: 'Mahapura (302026)', lat: 26.8528, lng: 75.6782, pin: '302026' },
  { name: 'Mansarovar (302020)', lat: 26.8550, lng: 75.7600, pin: '302020' },
  { name: 'Vaishali Nagar (302021)', lat: 26.9020, lng: 75.7430, pin: '302021' },
];

export const POPULAR_JAIPUR_PLACES = [
  { label: 'Manglam Grand City, Mahapura', lat: 26.8540, lng: 75.6745, pin: '302026' },
  { label: 'Mahindra World City / SEZ, Ajmer Road', lat: 26.8360, lng: 75.6180, pin: '302026' },
  { label: 'Bhankrota Chauraha, Ajmer Road', lat: 26.8620, lng: 75.6980, pin: '302026' },
  { label: 'Shipra Path / Sector 7, Mansarovar', lat: 26.8550, lng: 75.7600, pin: '302020' },
  { label: 'Amrapali Circle / Chitrakoot, Vaishali Nagar', lat: 26.9020, lng: 75.7430, pin: '302021' },
  { label: 'Jawahar Circle / GT World, Malviya Nagar', lat: 26.8450, lng: 75.8150, pin: '302017' },
  { label: 'Pratap Nagar Housing Board, Sanganer', lat: 26.7950, lng: 75.8250, pin: '302033' },
];

