'use client';

import React, { useState, useEffect } from 'react';
import { useLocation } from '../../context/LocationContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';

const POPULAR_PINCODES = [
  { code: '302026', area: 'Mahapura / SEZ' },
  { code: '302020', area: 'Mansarovar' },
  { code: '302001', area: 'Jaipur Central' },
  { code: '302015', area: 'Tonk Phatak' },
  { code: '302018', area: 'Malviya Nagar' },
  { code: '560038', area: 'Indiranagar' },
];

export const LocationModal: React.FC = () => {
  const { user } = useAuth();
  const {
    location,
    isLocationModalOpen,
    closeLocationModal,
    detectCurrentLocation,
    setPincodeLocation,
    selectSavedAddress,
    isDetecting,
    locationError,
  } = useLocation();

  const [pincodeInput, setPincodeInput] = useState('');
  const [feedback, setFeedback] = useState<{ text: string; isError: boolean } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [savedAddresses, setSavedAddresses] = useState<any[]>([]);
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(false);

  // Load user saved addresses if available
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

  if (!isLocationModalOpen) return null;

  const handleDetectGPS = async () => {
    setFeedback(null);
    const res = await detectCurrentLocation();
    if (res.success) {
      setFeedback({ text: res.message, isError: false });
      setTimeout(() => {
        closeLocationModal();
        setFeedback(null);
      }, 1200);
    } else {
      setFeedback({ text: res.message, isError: true });
    }
  };

  const handleManualPincode = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = pincodeInput.trim();
    if (!/^\d{6}$/.test(clean)) {
      setFeedback({ text: 'Please enter a valid 6-digit pincode.', isError: true });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    const res = await setPincodeLocation(clean);
    setIsSubmitting(false);

    if (res.isServiceable) {
      setFeedback({ text: res.message, isError: false });
      setTimeout(() => {
        closeLocationModal();
        setFeedback(null);
        setPincodeInput('');
      }, 1000);
    } else {
      setFeedback({ text: res.message, isError: true });
    }
  };

  const handleQuickSelect = async (code: string, area: string) => {
    setIsSubmitting(true);
    const res = await setPincodeLocation(code, area);
    setIsSubmitting(false);
    if (res.isServiceable) {
      setFeedback({ text: `Selected ${area} (${code})`, isError: false });
      setTimeout(() => {
        closeLocationModal();
        setFeedback(null);
      }, 700);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-surface/50 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={closeLocationModal}
    >
      <div
        className="bg-surface-container-lowest rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-surface-container max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-surface-container">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]">location_on</span>
            </div>
            <div>
              <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                Delivery Location
              </h3>
              <p className="text-xs text-on-surface-variant font-medium">
                Currently delivering to: <strong className="text-primary">{location.pincode}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeLocationModal}
            className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high transition"
            aria-label="Close modal"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* GPS Auto-Detect Button */}
        <div className="mt-5">
          <button
            type="button"
            onClick={handleDetectGPS}
            disabled={isDetecting}
            className="w-full group flex items-center justify-between p-3.5 rounded-2xl bg-surface-container-low hover:bg-primary-fixed/20 border border-surface-container hover:border-primary/40 transition-all text-left shadow-xs"
          >
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center shadow-xs ${isDetecting ? 'animate-pulse' : ''}`}>
                <span className="material-symbols-outlined text-[20px]">
                  {isDetecting ? 'sync' : 'my_location'}
                </span>
              </div>
              <div>
                <span className="font-label-md text-label-md font-bold text-on-surface block group-hover:text-primary">
                  {isDetecting ? 'Detecting your location...' : 'Use Current Location'}
                </span>
                <span className="text-xs text-on-surface-variant block">
                  Using device GPS for precise 30-45 min delivery
                </span>
              </div>
            </div>
            <span className="material-symbols-outlined text-primary text-[20px] group-hover:translate-x-0.5 transition-transform">
              arrow_forward
            </span>
          </button>
        </div>

        {/* Feedback / Error Message */}
        {(feedback || locationError) && (
          <div
            className={`mt-3.5 p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
              feedback && !feedback.isError
                ? 'bg-secondary-container text-on-secondary-container'
                : 'bg-error-container text-on-error-container'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">
              {feedback && !feedback.isError ? 'check_circle' : 'error'}
            </span>
            <span>{feedback ? feedback.text : locationError}</span>
          </div>
        )}

        {/* Divider */}
        <div className="flex items-center gap-3 my-5">
          <div className="flex-1 h-[1px] bg-surface-container" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-outline">
            Or Enter Pincode
          </span>
          <div className="flex-1 h-[1px] bg-surface-container" />
        </div>

        {/* Manual Pincode Form */}
        <form onSubmit={handleManualPincode} className="space-y-3">
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 material-symbols-outlined text-[20px] text-outline">
              pin_drop
            </span>
            <input
              type="text"
              maxLength={6}
              value={pincodeInput}
              onChange={(e) => setPincodeInput(e.target.value.replace(/\D/g, ''))}
              placeholder="Enter 6-digit pincode (e.g. 302026)"
              className="w-full pl-10 pr-24 py-3 bg-surface-container-low rounded-2xl border border-surface-container text-on-surface font-label-md text-label-md tracking-wider placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest"
            />
            <button
              type="submit"
              disabled={isSubmitting || pincodeInput.length < 6}
              className="absolute right-1.5 top-1.5 bottom-1.5 px-4 rounded-xl bg-primary text-on-primary font-label-sm text-label-sm font-bold hover:bg-primary-container disabled:opacity-40 transition"
            >
              {isSubmitting ? 'Checking...' : 'Apply'}
            </button>
          </div>
        </form>

        {/* Saved Addresses Section (if logged in) */}
        {user && savedAddresses.length > 0 && (
          <div className="mt-5 pt-4 border-t border-surface-container">
            <h4 className="font-label-sm text-label-sm text-on-surface-variant font-bold uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px] text-primary">bookmark</span>
              Your Saved Addresses
            </h4>
            <div className="space-y-2">
              {savedAddresses.map((addr) => {
                const isSelected = location.pincode === addr.pincode;
                return (
                  <div
                    key={addr._id}
                    onClick={() => selectSavedAddress(addr)}
                    className={`p-3 rounded-2xl border cursor-pointer transition text-left flex items-start justify-between gap-2 ${
                      isSelected
                        ? 'border-primary bg-primary-fixed/20 shadow-xs'
                        : 'border-surface-container hover:bg-surface-container-low'
                    }`}
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-label-md text-label-md font-bold text-on-surface">
                          {addr.recipientName}
                        </span>
                        {addr.isDefault && (
                          <span className="text-[10px] font-bold bg-primary text-on-primary px-1.5 py-0.5 rounded-full">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-on-surface-variant line-clamp-1">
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

        {/* Popular Delivery Hubs */}
        <div className="mt-5 pt-4 border-t border-surface-container">
          <h4 className="font-label-sm text-label-sm text-on-surface-variant font-bold uppercase tracking-wider mb-2.5">
            Popular Delivery Zones
          </h4>
          <div className="flex flex-wrap gap-2">
            {POPULAR_PINCODES.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => handleQuickSelect(item.code, item.area)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                  location.pincode === item.code
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface-container-low text-on-surface border-surface-container hover:bg-surface-container'
                }`}
              >
                {item.code} ({item.area})
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
