'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import { Address } from '../../lib/types';
import { AccountPageLayout } from '../../components/account/AccountPageLayout';

export default function AddressesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);

  // Address form fields
  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [houseNo, setHouseNo] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [pincode, setPincode] = useState('');
  const [city, setCity] = useState('Jaipur');
  const [state, setState] = useState('Rajasthan');
  const [label, setLabel] = useState<'Home' | 'Work' | 'Other'>('Home');
  const [isDefault, setIsDefault] = useState(false);
  const [deliveryInstructions, setDeliveryInstructions] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isPincodeChecking, setIsPincodeChecking] = useState(false);
  const [pincodeStatus, setPincodeStatus] = useState<{ isServiceable: boolean; message: string } | null>(null);

  // Delete confirmation modal state
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadAddresses = async () => {
    setIsLoading(true);
    try {
      const res = await api.getAddresses();
      if (res.success && res.addresses) {
        setAddresses(res.addresses);
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to load delivery addresses', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadAddresses();
    }
  }, [user]);

  const openAddModal = () => {
    setEditingAddressId(null);
    setRecipientName(user?.name || '');
    setPhone(user?.phone || '');
    setHouseNo('');
    setStreetAddress('');
    setLandmark('');
    setPincode('');
    setCity('Jaipur');
    setState('Rajasthan');
    setLabel('Home');
    setIsDefault(addresses.length === 0);
    setDeliveryInstructions('');
    setFormError(null);
    setPincodeStatus(null);
    setIsModalOpen(true);
  };

  const openEditModal = (addr: Address) => {
    setEditingAddressId(addr._id);
    setRecipientName(addr.recipientName);
    setPhone(addr.phone);
    setHouseNo(addr.houseNo || '');
    setStreetAddress(addr.streetAddress);
    setLandmark(addr.landmark || '');
    setPincode(addr.pincode);
    setCity(addr.city);
    setState(addr.state);
    setLabel((addr.label as any) || 'Home');
    setIsDefault(addr.isDefault);
    setDeliveryInstructions(addr.deliveryInstructions || '');
    setFormError(null);
    setPincodeStatus(null);
    setIsModalOpen(true);
  };

  const handleVerifyPincode = async (code: string) => {
    if (!/^\d{6}$/.test(code)) {
      setPincodeStatus({ isServiceable: false, message: 'Pincode must be 6 digits' });
      return;
    }
    setIsPincodeChecking(true);
    try {
      const res = await api.validatePincode(code);
      setPincodeStatus({ isServiceable: res.isServiceable, message: res.message });
    } catch {
      setPincodeStatus({ isServiceable: false, message: 'Could not verify delivery availability' });
    } finally {
      setIsPincodeChecking(false);
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!recipientName.trim()) {
      setFormError('Please enter recipient name');
      return;
    }

    const cleanPhone = phone.trim().replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setFormError('Please enter a valid 10-digit mobile number');
      return;
    }

    if (!streetAddress.trim() || streetAddress.trim().length < 5) {
      setFormError('Please enter a complete flat/house & street address');
      return;
    }

    if (!/^\d{6}$/.test(pincode)) {
      setFormError('Please enter a valid 6-digit delivery pincode');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        recipientName: recipientName.trim(),
        phone: cleanPhone,
        houseNo: houseNo.trim() || undefined,
        streetAddress: streetAddress.trim(),
        landmark: landmark.trim() || undefined,
        pincode,
        city: city.trim(),
        state: state.trim(),
        label,
        isDefault,
        deliveryInstructions: deliveryInstructions.trim() || undefined,
      };

      if (editingAddressId) {
        const res = await api.updateAddress(editingAddressId, payload);
        if (res.success) {
          showToast('Address updated successfully', 'success');
          setIsModalOpen(false);
          await loadAddresses();
        }
      } else {
        const res = await api.createAddress(payload);
        if (res.success) {
          showToast('New delivery address added', 'success');
          setIsModalOpen(false);
          await loadAddresses();
        }
      }
    } catch (err: any) {
      setFormError(err.message || 'Failed to save address');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargetId) return;
    setIsDeleting(true);
    try {
      const res = await api.deleteAddress(deleteTargetId);
      if (res.success) {
        showToast('Address removed successfully', 'info');
        setDeleteTargetId(null);
        await loadAddresses();
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to delete address', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSetDefault = async (addr: Address) => {
    try {
      const res = await api.updateAddress(addr._id, { ...addr, isDefault: true });
      if (res.success) {
        showToast(`"${addr.recipientName}" marked as default address`, 'success');
        await loadAddresses();
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to update default address', 'error');
    }
  };

  return (
    <AccountPageLayout
      title="Saved Delivery Addresses"
      description="Manage your home, office, and family delivery locations."
      activeTab="addresses"
      rightAction={
        <button
          type="button"
          onClick={openAddModal}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary hover:bg-primary-container text-xs sm:text-sm font-semibold shadow-2xs transition-all cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">add_location_alt</span>
          <span>Add New Address</span>
        </button>
      }
    >
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center text-on-surface-variant">
          <span className="material-symbols-outlined text-[36px] text-primary animate-spin mb-2">
            progress_activity
          </span>
          <p className="font-label-md text-label-md">Loading your addresses...</p>
        </div>
      ) : addresses.length === 0 ? (
        /* Empty State */
        <div className="bg-surface-container-lowest rounded-3xl border border-surface-container p-12 text-center shadow-xs max-w-lg mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto mb-4">
            <span className="material-symbols-outlined text-[32px]">location_off</span>
          </div>
          <h3 className="font-headline-sm text-lg font-bold text-on-surface">
            No saved addresses found
          </h3>
          <p className="text-sm text-on-surface-variant mt-1.5 mb-6 max-w-sm mx-auto">
            Add your doorstep delivery address to experience 45-minute express grocery deliveries.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary hover:bg-primary-container text-xs sm:text-sm font-bold shadow-xs transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">add_location</span>
            <span>Add Your First Address</span>
          </button>
        </div>
      ) : (
        /* Address Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {addresses.map((addr) => (
            <div
              key={addr._id}
              className={`bg-surface-container-lowest rounded-3xl border p-5 sm:p-6 shadow-xs flex flex-col justify-between transition-all relative ${
                addr.isDefault
                  ? 'border-primary ring-2 ring-primary/20 bg-primary/[0.01]'
                  : 'border-surface-container hover:border-outline-variant/60'
              }`}
            >
              <div>
                {/* Header: Label Badge & Default Pill */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-low text-on-surface text-[11px] font-bold uppercase tracking-wider">
                      <span className="material-symbols-outlined text-[14px] text-primary">
                        {addr.label === 'Work' ? 'business' : addr.label === 'Other' ? 'pin_drop' : 'home'}
                      </span>
                      <span>{addr.label || 'Home'}</span>
                    </span>
                    {addr.isDefault && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary-container/30 text-on-secondary-container text-[11px] font-bold">
                        <span className="material-symbols-outlined text-[13px]">check_circle</span>
                        <span>Default</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(addr)}
                      className="p-1.5 rounded-xl hover:bg-surface-container text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
                      title="Edit Address"
                    >
                      <span className="material-symbols-outlined text-[18px]">edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTargetId(addr._id)}
                      className="p-1.5 rounded-xl hover:bg-error-container/30 text-on-surface-variant hover:text-error transition-colors cursor-pointer"
                      title="Delete Address"
                    >
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                  </div>
                </div>

                {/* Recipient Details */}
                <h4 className="font-headline-sm text-sm sm:text-base font-bold text-on-surface">
                  {addr.recipientName}
                </h4>
                <p className="text-xs text-on-surface-variant mt-0.5 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[14px]">phone</span>
                  <span>+91 {addr.phone}</span>
                </p>

                {/* Address Text */}
                <p className="text-xs text-on-surface leading-relaxed mt-3 text-pretty">
                  {addr.streetAddress}
                  {addr.landmark ? `, Landmark: ${addr.landmark}` : ''}
                </p>
                <p className="text-xs font-semibold text-on-surface-variant mt-1">
                  {addr.city}, {addr.state} — <strong>{addr.pincode}</strong>
                </p>
              </div>

              {/* Bottom Actions */}
              <div className="mt-5 pt-3 border-t border-surface-container flex items-center justify-between">
                {!addr.isDefault ? (
                  <button
                    type="button"
                    onClick={() => handleSetDefault(addr)}
                    className="text-xs font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">radio_button_unchecked</span>
                    <span>Set as Default</span>
                  </button>
                ) : (
                  <span className="text-[11px] font-medium text-secondary flex items-center gap-1">
                    <span className="material-symbols-outlined text-[15px]">verified</span>
                    <span>Primary delivery destination</span>
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Address Modal Dialog */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isSubmitting) setIsModalOpen(false);
          }}
        >
          <div className="relative w-full max-w-lg bg-surface-container-lowest rounded-3xl shadow-2xl border border-surface-container overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-surface-container flex items-center justify-between bg-surface-container-low/50">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]">
                    {editingAddressId ? 'edit_location' : 'add_location'}
                  </span>
                </div>
                <div>
                  <h3 className="font-headline-sm text-base font-bold text-on-surface">
                    {editingAddressId ? 'Edit Delivery Address' : 'Add New Delivery Address'}
                  </h3>
                  <p className="text-[11px] text-on-surface-variant">
                    Please provide accurate location details for doorstep grocery delivery.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-xl text-on-surface-variant hover:bg-surface-container cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveAddress} className="p-6 space-y-4 overflow-y-auto">
              {formError && (
                <div className="p-3 rounded-2xl bg-error-container/20 border border-error/30 text-error text-xs flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] shrink-0">error</span>
                  <span>{formError}</span>
                </div>
              )}

              {/* Address Label Pills */}
              <div>
                <label className="block text-xs font-semibold text-on-surface mb-2">
                  Address Type
                </label>
                <div className="flex items-center gap-2">
                  {(['Home', 'Work', 'Other'] as const).map((lbl) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => setLabel(lbl)}
                      className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer border ${
                        label === lbl
                          ? 'bg-primary text-on-primary border-primary shadow-2xs'
                          : 'bg-surface-container-low border-surface-container text-on-surface hover:bg-surface-container'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[16px]">
                        {lbl === 'Work' ? 'business' : lbl === 'Other' ? 'pin_drop' : 'home'}
                      </span>
                      <span>{lbl}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Recipient & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Recipient Full Name <span className="text-error">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface text-on-surface text-xs sm:text-sm border border-surface-container focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Contact Mobile (10 Digits) <span className="text-error">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-on-surface-variant">
                      +91
                    </span>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                      placeholder="9876543210"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-surface text-on-surface text-xs sm:text-sm border border-surface-container focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Street Address */}
              <div>
                <label className="block text-xs font-semibold text-on-surface mb-1">
                  House / Flat / Block &amp; Street Address <span className="text-error">*</span>
                </label>
                <textarea
                  rows={2}
                  required
                  value={streetAddress}
                  onChange={(e) => setStreetAddress(e.target.value)}
                  placeholder="e.g. Flat 304, Green Valley Apartments, 12th Main Road"
                  className="w-full px-3.5 py-2 rounded-xl bg-surface text-on-surface text-xs sm:text-sm border border-surface-container focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest outline-none resize-none"
                />
              </div>

              {/* Landmark & Pincode */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Landmark (Optional)
                  </label>
                  <input
                    type="text"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder="Near Community Park / Metro"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface text-on-surface text-xs sm:text-sm border border-surface-container focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-on-surface">
                      6-Digit Pincode <span className="text-error">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => handleVerifyPincode(pincode)}
                      className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
                    >
                      {isPincodeChecking ? 'Verifying...' : 'Check Delivery'}
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '');
                      setPincode(val);
                      if (val.length === 6) handleVerifyPincode(val);
                    }}
                    placeholder="302026"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface text-on-surface text-xs sm:text-sm border border-surface-container focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest outline-none"
                  />
                  {pincodeStatus && (
                    <span
                      className={`text-[10px] font-semibold mt-1 block ${
                        pincodeStatus.isServiceable ? 'text-secondary' : 'text-error'
                      }`}
                    >
                      {pincodeStatus.message}
                    </span>
                  )}
                </div>
              </div>

              {/* City & State */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    City <span className="text-error">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Bengaluru"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface text-on-surface text-xs sm:text-sm border border-surface-container focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    State <span className="text-error">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    placeholder="e.g. Karnataka"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface text-on-surface text-xs sm:text-sm border border-surface-container focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest outline-none"
                  />
                </div>
              </div>

              {/* Default checkbox */}
              <label className="flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                  className="rounded text-primary focus:ring-primary w-4 h-4 cursor-pointer"
                />
                <span className="text-xs font-medium text-on-surface">
                  Make this my default grocery delivery address
                </span>
              </label>

              {/* Modal footer */}
              <div className="pt-3 border-t border-surface-container flex items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-surface-container hover:bg-surface-container text-on-surface text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-primary text-on-primary hover:bg-primary-container text-xs font-bold shadow-2xs transition-all disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <span className="inline-block w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Saving Address...</span>
                    </>
                  ) : (
                    <span>Save Delivery Address</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal Dialog */}
      {deleteTargetId && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isDeleting) setDeleteTargetId(null);
          }}
        >
          <div className="relative w-full max-w-sm bg-surface-container-lowest rounded-3xl shadow-2xl border border-surface-container p-6 text-center">
            <div className="w-12 h-12 rounded-2xl bg-error-container/40 text-error flex items-center justify-center mx-auto mb-3">
              <span className="material-symbols-outlined text-[26px]">delete</span>
            </div>
            <h4 className="font-headline-sm text-base font-bold text-on-surface">
              Remove Saved Address?
            </h4>
            <p className="text-xs text-on-surface-variant mt-1.5 mb-5 leading-relaxed">
              Are you sure you want to remove this delivery address? You can always add it again later.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTargetId(null)}
                className="px-4 py-2 rounded-xl border border-surface-container hover:bg-surface-container text-on-surface text-xs font-semibold cursor-pointer"
              >
                Keep Address
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-5 py-2 rounded-xl bg-error text-white hover:bg-error/90 text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
              >
                {isDeleting ? (
                  <>
                    <span className="inline-block w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Removing...</span>
                  </>
                ) : (
                  <span>Remove</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </AccountPageLayout>
  );
}
