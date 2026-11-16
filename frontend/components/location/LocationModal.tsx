'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from '../../context/LocationContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { Address, LocationSuggestion, DeliveryLocation } from '../../lib/types';
import { DeliveryMapPicker } from './DeliveryMapPicker';

export const LocationModal: React.FC = () => {
  const { user } = useAuth();
  const {
    location,
    isLocationSelected,
    hasSkippedLocation,
    isLocationModalOpen,
    closeLocationModal,
    skipLocation,
    detectCurrentLocation,
    setPincodeLocation,
    selectSavedAddress,
    selectSuggestion,
    saveManualAddress,
    confirmDeliveryLocation,
    isDetecting,
    locationError,
  } = useLocation();

  // Modal view step: 'picker' (main list) | 'map' (interactive pin) | 'confirm_details' (house no & details)
  const [modalStep, setModalStep] = useState<'picker' | 'map' | 'confirm_details'>('picker');

  // Sub-tabs in picker view: 'search' | 'manual'
  const [activeMode, setActiveMode] = useState<'search' | 'manual'>('search');
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Active Map state
  const [mapCoords, setMapCoords] = useState<{ lat: number; lng: number; accuracy?: number }>({
    lat: 26.852,
    lng: 75.678,
  });
  const [mapLocationDraft, setMapLocationDraft] = useState<DeliveryLocation | null>(null);

  // Detailed Address Confirmation Form State
  const [houseNo, setHouseNo] = useState('');
  const [building, setBuilding] = useState('');
  const [street, setStreet] = useState('');
  const [locality, setLocality] = useState('');
  const [landmark, setLandmark] = useState('');
  const [city, setCity] = useState('Jaipur');
  const [state, setState] = useState('Rajasthan');
  const [pincode, setPincode] = useState('');
  const [addressLabel, setAddressLabel] = useState<'Home' | 'Work' | 'Other'>('Home');
  const [recipientName, setRecipientName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');

  // Dynamic Serviceable Delivery Zones from Admin Settings
  const [serviceableZones, setServiceableZones] = useState<string[]>(['302026']);

  const [feedback, setFeedback] = useState<{ text: string; isError: boolean } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(false);

  const searchDebounceRef = useRef<NodeJS.Timeout | null>(null);

  // Can the customer close the modal directly without selecting or skipping?
  const canDirectlyClose = isLocationSelected || hasSkippedLocation;

  // Load real store settings (serviceable pincodes) from database
  useEffect(() => {
    if (isLocationModalOpen) {
      api.getSettings()
        .then((res) => {
          if (res.success && res.settings && Array.isArray(res.settings.serviceablePincodes)) {
            const rawList: string[] = res.settings.serviceablePincodes.map((p: any) => String(p || '').trim());
            const uniquePins: string[] = Array.from(new Set(rawList)).filter((p) => /^\d{6}$/.test(p));
            setServiceableZones(uniquePins);
          }
        })
        .catch(() => {});
    }
  }, [isLocationModalOpen]);

  // Load user saved addresses if authenticated
  useEffect(() => {
    if (isLocationModalOpen && user) {
      setIsLoadingAddresses(true);
      api.getAddresses()
        .then((res) => {
          if (res.success && res.addresses) {
            setSavedAddresses(res.addresses);
          }
        })
        .catch(() => {})
        .finally(() => setIsLoadingAddresses(false));
    }
  }, [isLocationModalOpen, user]);

  // Pre-fill recipient name and phone from authenticated user
  useEffect(() => {
    if (user) {
      if (!recipientName) setRecipientName(user.name || '');
      if (!phone) setPhone(user.phone || '');
    }
  }, [user, recipientName, phone]);

  // Debounced search for areas / streets / pincodes
  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      setSuggestions([]);
      setIsSearching(false);
      return;
    }

    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);

    searchDebounceRef.current = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await api.searchLocation(searchQuery.trim());
        if (res.success && res.suggestions) {
          setSuggestions(res.suggestions);
        }
      } catch {
        setSuggestions([]);
      } finally {
        setIsSearching(false);
      }
    }, 350);

    return () => {
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    };
  }, [searchQuery]);

  if (!isLocationModalOpen) return null;

  // Handle High-Accuracy GPS detection
  const handleDetectGPS = async () => {
    setFeedback(null);
    const result = await detectCurrentLocation();

    if (result.success && result.coords) {
      setMapCoords({
        lat: result.coords.latitude,
        lng: result.coords.longitude,
        accuracy: result.coords.accuracy,
      });

      if (result.location) {
        setMapLocationDraft(result.location);
      }

      // Switch to interactive map view for exact pinpointing
      setModalStep('map');

      if (result.accuracyQuality === 'low') {
        setFeedback({
          text: `Approximate area detected (±${Math.round(result.coords.accuracy)}m). Please drag the map pin to your exact building entrance.`,
          isError: false,
        });
      }
    } else {
      setFeedback({
        text: result.message || 'Could not acquire GPS position. Please enter your address or search your area.',
        isError: true,
      });
    }
  };

  // Called when user confirms pin location on map
  const handleMapConfirm = (loc: DeliveryLocation) => {
    setMapLocationDraft(loc);

    // Pre-fill address form fields from resolved location
    setHouseNo(loc.houseNo || '');
    setBuilding(loc.building || '');
    setStreet(loc.street || loc.locality || loc.area || '');
    setLocality(loc.locality || loc.area || '');
    setPincode(loc.pincode || '');
    setCity(loc.city || 'Jaipur');
    setState(loc.state || 'Rajasthan');

    // Proceed to Step 2: Confirmation sheet to capture house number & instructions
    setModalStep('confirm_details');
  };

  // Final confirmation of confirmed address with house number & instructions
  const handleFinalAddressConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pincode || !/^\d{6}$/.test(pincode.trim())) {
      setFeedback({ text: 'Please enter a valid 6-digit postal pincode.', isError: true });
      return;
    }
    if (!street.trim()) {
      setFeedback({ text: 'Please enter your street or locality address.', isError: true });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    const fullStreetAddress = [houseNo.trim(), building.trim(), street.trim()]
      .filter(Boolean)
      .join(', ');

    const fullFormatted = [
      houseNo.trim(),
      building.trim(),
      street.trim(),
      locality.trim(),
      landmark.trim() ? `Near ${landmark.trim()}` : '',
      `${city.trim()} - ${pincode.trim()}`,
    ]
      .filter(Boolean)
      .join(', ');

    const finalLoc: DeliveryLocation = {
      pincode: pincode.trim(),
      area: locality.trim() || street.trim(),
      locality: locality.trim() || street.trim(),
      city: city.trim() || 'Jaipur',
      state: state.trim() || 'Rajasthan',
      formattedAddress: fullFormatted,
      latitude: mapCoords.lat,
      longitude: mapCoords.lng,
      accuracy: mapCoords.accuracy,
      houseNo: houseNo.trim() || undefined,
      building: building.trim() || undefined,
      street: street.trim(),
      landmark: landmark.trim() || undefined,
      isServiceable: serviceableZones.includes(pincode.trim()),
      deliveryInstructions: deliveryInstructions.trim() || undefined,
    };

    try {
      // Re-verify serviceability on server
      const servRes = await api.checkLocationServiceability(pincode.trim(), mapCoords.lat, mapCoords.lng);
      finalLoc.isServiceable = !!servRes.isServiceable;

      if (!servRes.isServiceable) {
        setIsSubmitting(false);
        setFeedback({
          text: `Sorry, delivery is currently unavailable in pincode ${pincode.trim()}. Currently serving zones: ${serviceableZones.join(', ')}.`,
          isError: true,
        });
        return;
      }

      await confirmDeliveryLocation(finalLoc, true);
    } catch {
      setFeedback({ text: 'Failed to confirm delivery address. Please try again.', isError: true });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle search suggestion selection
  const handleSelectSuggestion = async (s: LocationSuggestion) => {
    setIsSubmitting(true);
    setFeedback(null);

    // If suggestion has coordinates, open map at those coordinates
    if (s.latitude && s.longitude) {
      setMapCoords({ lat: s.latitude, lng: s.longitude });
      setModalStep('map');
      setIsSubmitting(false);
      return;
    }

    const res = await selectSuggestion(s);
    setIsSubmitting(false);
    if (!res.isServiceable) {
      setFeedback({ text: res.message, isError: true });
    }
  };

  // Handle saved address selection
  const handleSelectSaved = async (addr: Address) => {
    setIsSubmitting(true);
    setFeedback(null);
    const res = await selectSavedAddress(addr);
    setIsSubmitting(false);
    if (!res.isServiceable) {
      setFeedback({ text: res.message, isError: true });
    }
  };

  // Handle quick hub pill
  const handleQuickHub = async (code: string, area: string) => {
    setIsSubmitting(true);
    setFeedback(null);
    const res = await setPincodeLocation(code, area);
    setIsSubmitting(false);
    if (!res.isServiceable) {
      setFeedback({ text: res.message, isError: true });
    }
  };

  // Handle manual address form submit
  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pincode || !/^\d{6}$/.test(pincode.trim())) {
      setFeedback({ text: 'Please enter a valid 6-digit postal pincode.', isError: true });
      return;
    }
    if (!street.trim()) {
      setFeedback({ text: 'Please enter your street or locality address.', isError: true });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    const res = await saveManualAddress({
      recipientName: recipientName.trim() || undefined,
      phone: phone.trim() || undefined,
      houseNo: houseNo.trim() || undefined,
      building: building.trim() || undefined,
      streetAddress: street.trim(),
      landmark: landmark.trim() || undefined,
      locality: locality.trim() || street.split(',')[0].trim(),
      city: city.trim() || 'Jaipur',
      state: state.trim() || 'Rajasthan',
      pincode: pincode.trim(),
      label: addressLabel,
      deliveryInstructions: deliveryInstructions.trim() || undefined,
    });

    setIsSubmitting(false);
    if (!res.isServiceable) {
      setFeedback({ text: res.message, isError: true });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={() => {
        if (canDirectlyClose) closeLocationModal();
      }}
    >
      <div
        className={`bg-surface-container-lowest rounded-3xl w-full shadow-2xl border border-surface-container relative flex flex-col transition-all duration-200 ${
          modalStep === 'map'
            ? 'max-w-2xl h-[92vh] p-3 sm:p-4'
            : 'max-w-lg p-5 sm:p-7 max-h-[92vh] overflow-y-auto'
        }`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="location-modal-title"
      >
        {/* VIEW 1: INTERACTIVE MAP PICKER */}
        {modalStep === 'map' && (
          <DeliveryMapPicker
            initialLat={mapCoords.lat}
            initialLng={mapCoords.lng}
            initialAccuracy={mapCoords.accuracy}
            serviceableZones={serviceableZones}
            onConfirm={handleMapConfirm}
            onCancel={() => setModalStep('picker')}
            onRetryGPS={handleDetectGPS}
            isDetectingGPS={isDetecting}
          />
        )}

        {/* VIEW 2: CONFIRM HOUSE DETAILS & DELIVERY INSTRUCTIONS */}
        {modalStep === 'confirm_details' && (
          <div className="flex flex-col space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-surface-container">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setModalStep('map')}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface hover:bg-surface-container transition cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">arrow_back</span>
                </button>
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-on-surface">
                    Complete Delivery Address
                  </h2>
                  <p className="text-xs text-on-surface-variant font-medium">
                    Add your house/flat number and landmark for the delivery executive.
                  </p>
                </div>
              </div>
            </div>

            {/* Resolved GPS Pin preview strip */}
            <div className="p-3 rounded-2xl bg-surface-container-low border border-surface-container flex items-center justify-between gap-3 text-xs">
              <div className="flex items-start gap-2.5 min-w-0">
                <span className="material-symbols-outlined text-primary text-[20px] shrink-0 mt-0.5">
                  pin_drop
                </span>
                <div className="min-w-0">
                  <span className="font-extrabold text-on-surface block truncate">
                    {mapLocationDraft?.area || 'Detected Location'}
                  </span>
                  <p className="text-[11px] text-on-surface-variant truncate">
                    {mapLocationDraft?.formattedAddress ||
                      `Lat: ${mapCoords.lat.toFixed(4)}, Lon: ${mapCoords.lng.toFixed(4)}`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalStep('map')}
                className="text-primary font-bold hover:underline shrink-0 text-xs cursor-pointer"
              >
                Change Pin
              </button>
            </div>

            {/* Address Confirmation Form */}
            <form onSubmit={handleFinalAddressConfirm} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-bold text-on-surface-variant block mb-1">
                    House / Flat / Floor No. *
                  </label>
                  <input
                    type="text"
                    required
                    value={houseNo}
                    onChange={(e) => setHouseNo(e.target.value)}
                    placeholder="e.g. Flat 302, 3rd Floor"
                    className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-surface-container text-xs text-on-surface font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-on-surface-variant block mb-1">
                    Apartment / Society Name
                  </label>
                  <input
                    type="text"
                    value={building}
                    onChange={(e) => setBuilding(e.target.value)}
                    placeholder="e.g. Royal Greens, Tower B"
                    className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-bold text-on-surface-variant block mb-1">
                    Street / Road Address *
                  </label>
                  <input
                    type="text"
                    required
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    placeholder="e.g. Ajmer Road, Mahapura"
                    className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-on-surface-variant block mb-1">
                    Postal Pincode *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                    placeholder="6-digit Pincode"
                    className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-surface-container text-xs font-bold text-primary focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-on-surface-variant block mb-1">
                  Nearby Landmark (Optional)
                </label>
                <input
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="e.g. Behind HP Petrol Pump, Near DPS"
                  className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              {/* Delivery Instructions */}
              <div>
                <label className="text-[11px] font-bold text-on-surface-variant block mb-1">
                  Delivery Instructions for Rider
                </label>
                <input
                  type="text"
                  value={deliveryInstructions}
                  onChange={(e) => setDeliveryInstructions(e.target.value)}
                  placeholder="e.g. Leave at door, Ring the bell, Call before arriving"
                  className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              {/* Save Address Label */}
              <div className="flex items-center gap-2 pt-1">
                <span className="text-[11px] font-semibold text-on-surface-variant">Save as:</span>
                {(['Home', 'Work', 'Other'] as const).map((lbl) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => setAddressLabel(lbl)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                      addressLabel === lbl
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-surface-container-low text-on-surface border-surface-container hover:bg-surface-container'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              {feedback && (
                <div
                  className={`p-3 rounded-xl text-xs font-semibold ${
                    feedback.isError
                      ? 'bg-error-container text-on-error-container'
                      : 'bg-secondary-container/80 text-secondary'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting || !houseNo.trim() || !street.trim() || pincode.length < 6}
                className="w-full py-3 rounded-xl bg-primary hover:bg-primary/95 text-on-primary text-xs font-bold transition shadow-xs disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 mt-2"
              >
                <span>{isSubmitting ? 'Verifying & Saving...' : 'Save & Deliver Here'}</span>
                <span className="material-symbols-outlined text-[16px]">check_circle</span>
              </button>
            </form>
          </div>
        )}

        {/* VIEW 3: STANDARD LOCATION PICKER & SEARCH */}
        {modalStep === 'picker' && (
          <>
            {/* Header Bar */}
            <div className="flex items-start justify-between pb-3 sm:pb-4 border-b border-surface-container">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
                  <span className="material-symbols-outlined text-[24px]">location_on</span>
                </div>
                <div>
                  <h2
                    id="location-modal-title"
                    className="font-headline text-base sm:text-lg md:text-xl font-extrabold text-on-surface tracking-tight"
                  >
                    Where should we deliver your groceries?
                  </h2>
                  <p className="text-xs text-on-surface-variant font-medium mt-0.5 leading-relaxed">
                    Select your delivery address to see live stock, store availability, and 30–45 min delivery.
                  </p>
                </div>
              </div>

              {/* Close / Skip button at top right */}
              {canDirectlyClose ? (
                <button
                  type="button"
                  onClick={closeLocationModal}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high transition cursor-pointer shrink-0"
                  aria-label="Close modal"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={skipLocation}
                  className="text-xs font-bold text-secondary hover:text-primary transition underline cursor-pointer shrink-0 pt-1"
                >
                  Skip
                </button>
              )}
            </div>

            {/* PRIMARY ACTION: Use My Current Location */}
            <div className="mt-4 sm:mt-5">
              <button
                type="button"
                onClick={handleDetectGPS}
                disabled={isDetecting}
                className="w-full group flex items-center justify-between p-3.5 sm:p-4 rounded-2xl bg-primary hover:bg-primary/95 text-on-primary transition-all text-left shadow-xs hover:shadow-md active:scale-[0.99] cursor-pointer disabled:opacity-60"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl bg-white/20 text-white flex items-center justify-center shadow-xs shrink-0 ${
                      isDetecting ? 'animate-pulse' : ''
                    }`}
                  >
                    <span className="material-symbols-outlined text-[22px]">
                      {isDetecting ? 'progress_activity' : 'my_location'}
                    </span>
                  </div>
                  <div className="truncate">
                    <span className="font-label-md text-xs sm:text-sm font-extrabold text-white block">
                      {isDetecting ? 'Detecting high-precision GPS...' : 'Use My Current Location'}
                    </span>
                    <span className="text-[11px] text-white/80 block truncate">
                      Using device GPS for precise 30–45 min local delivery
                    </span>
                  </div>
                </div>
                <span className="material-symbols-outlined text-white text-[20px] group-hover:translate-x-1 transition-transform shrink-0">
                  arrow_forward
                </span>
              </button>
            </div>

            {/* Feedback / Error Message Box */}
            {(feedback || locationError) && (
              <div className="mt-3.5 space-y-2 animate-in fade-in">
                <div
                  className={`p-3 rounded-xl text-xs font-semibold flex items-start gap-2 ${
                    feedback && !feedback.isError
                      ? 'bg-secondary-container/80 text-secondary border border-secondary-container'
                      : 'bg-error-container text-on-error-container border border-error/20'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5">
                    {feedback && !feedback.isError ? 'check_circle' : 'warning'}
                  </span>
                  <div className="flex-1">
                    <span>{feedback ? feedback.text : locationError}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Mode Selector Tabs: Search Location vs Manual Full Address */}
            <div className="flex items-center gap-2 mt-4 pt-3 border-t border-surface-container">
              <button
                type="button"
                onClick={() => setActiveMode('search')}
                className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeMode === 'search'
                    ? 'bg-surface-container text-primary shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Search Area or Pincode
              </button>
              <button
                type="button"
                onClick={() => setActiveMode('manual')}
                className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeMode === 'manual'
                    ? 'bg-surface-container text-primary shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Enter Address Manually
              </button>
            </div>

            {/* TAB 1: Search Delivery Location */}
            {activeMode === 'search' && (
              <div className="mt-3 space-y-3">
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 material-symbols-outlined text-[18px] text-outline">
                    search
                  </span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search area, street, locality or pincode"
                    className="w-full pl-10 pr-10 py-2.5 sm:py-3 bg-surface-container-low rounded-2xl border border-surface-container text-on-surface text-xs sm:text-sm placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest"
                  />
                  {isSearching ? (
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 material-symbols-outlined text-[18px] text-primary animate-spin">
                      progress_activity
                    </span>
                  ) : searchQuery ? (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 material-symbols-outlined text-[18px] text-on-surface-variant hover:text-on-surface"
                    >
                      cancel
                    </button>
                  ) : null}
                </div>

                {/* Suggestions Dropdown List */}
                {suggestions.length > 0 && (
                  <div className="max-h-52 overflow-y-auto rounded-2xl border border-surface-container bg-surface-container-lowest shadow-md divide-y divide-surface-container">
                    {suggestions.map((item) => (
                      <div
                        key={item.placeId}
                        onClick={() => handleSelectSuggestion(item)}
                        className="p-3 hover:bg-surface-container-low cursor-pointer transition flex items-center justify-between gap-2"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span className="material-symbols-outlined text-[18px] text-primary shrink-0 mt-0.5">
                            pin_drop
                          </span>
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-on-surface block truncate">
                              {item.area || item.city}
                            </span>
                            <p className="text-[11px] text-on-surface-variant line-clamp-1">
                              {item.description}
                            </p>
                          </div>
                        </div>
                        {item.isServiceable && (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-secondary-container/60 text-secondary text-[10px] font-bold shrink-0">
                            Express 45m
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: Manual Full Address Form */}
            {activeMode === 'manual' && (
              <form onSubmit={handleManualSubmit} className="mt-3 space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={houseNo}
                    onChange={(e) => setHouseNo(e.target.value)}
                    placeholder="Flat / House / Floor No."
                    className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                    placeholder="6-digit Pincode *"
                    className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-surface-container text-xs font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <input
                  type="text"
                  required
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="Street, Sector or Locality *"
                  className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />

                <input
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="Nearby Landmark (Optional)"
                  className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City"
                    className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <input
                    type="text"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    placeholder="State"
                    className="w-full px-3 py-2 bg-surface-container-low rounded-xl border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                {/* Address Label Pills */}
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-[11px] font-semibold text-on-surface-variant">Save as:</span>
                  {(['Home', 'Work', 'Other'] as const).map((lbl) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => setAddressLabel(lbl)}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold border transition ${
                        addressLabel === lbl
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-surface-container-low text-on-surface border-surface-container hover:bg-surface-container'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || pincode.length < 6 || !street.trim()}
                  className="w-full mt-2 py-2.5 rounded-xl bg-primary hover:bg-primary/95 text-on-primary text-xs font-bold transition shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Confirming Serviceability...' : 'Confirm Delivery Address'}
                </button>
              </form>
            )}

            {/* Authenticated Customer: Saved Addresses */}
            {user && savedAddresses.length > 0 && (
              <div className="mt-4 pt-3.5 border-t border-surface-container">
                <h3 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-primary">bookmark</span>
                  Your Saved Delivery Addresses
                </h3>
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {savedAddresses.map((addr) => {
                    const isSelected = location?.pincode === addr.pincode;
                    return (
                      <div
                        key={addr._id}
                        onClick={() => handleSelectSaved(addr)}
                        className={`p-2.5 sm:p-3 rounded-2xl border cursor-pointer transition text-left flex items-start justify-between gap-2 ${
                          isSelected
                            ? 'border-primary bg-primary/5 shadow-2xs'
                            : 'border-surface-container hover:bg-surface-container-low'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-on-surface">{addr.recipientName}</span>
                            {addr.label && (
                              <span className="text-[10px] font-bold bg-secondary-container/40 text-secondary px-1.5 py-0.2 rounded-full">
                                {addr.label}
                              </span>
                            )}
                            {addr.isDefault && (
                              <span className="text-[10px] font-bold bg-primary text-on-primary px-1.5 py-0.2 rounded-full">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-on-surface-variant truncate mt-0.5">
                            {addr.streetAddress}, {addr.city} - {addr.pincode}
                          </p>
                        </div>
                        <span className="material-symbols-outlined text-primary text-[18px] shrink-0 mt-0.5">
                          {isSelected ? 'radio_button_checked' : 'radio_button_unchecked'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Active Store Delivery Zones Configured in Admin Panel */}
            {serviceableZones.length > 0 && (
              <div className="mt-4 pt-3.5 border-t border-surface-container">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
                    Store Serviceable Delivery Zones
                  </h3>
                  <span className="text-[10px] text-secondary font-bold">
                    Configured in Admin
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from(new Set(serviceableZones)).map((code) => {
                    const label = code === '302026' ? '302026 (Mahapura / Ajmer Rd)' : `Pincode ${code}`;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => handleQuickHub(code, code === '302026' ? 'Mahapura' : `Zone ${code}`)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer flex items-center gap-1 ${
                          location?.pincode === code
                            ? 'bg-primary text-on-primary border-primary shadow-xs'
                            : 'bg-surface-container-low text-on-surface border-surface-container hover:bg-surface-container hover:border-primary/50'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[14px]">local_shipping</span>
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Footer: Skip for now Option */}
            <div className="mt-5 pt-3 border-t border-surface-container flex items-center justify-between">
              <button
                type="button"
                onClick={skipLocation}
                className="text-xs font-bold text-on-surface-variant hover:text-primary transition underline cursor-pointer py-1"
              >
                Skip for now &amp; explore store
              </button>
              <span className="text-[11px] text-on-surface-variant">
                {isLocationSelected ? (
                  <span className="text-secondary font-bold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-secondary inline-block" />
                    Delivering to {location?.pincode}
                  </span>
                ) : (
                  'Location: Not Selected'
                )}
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
