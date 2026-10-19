import React, { useState, useEffect, useRef } from 'react';
import { apiGetSettings, apiUpdateSettings, apiUploadImage } from '../lib/api';

export const Settings: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'store-profile' | 'delivery-rules' | 'pincodes' | 'payments'>(
    'store-profile'
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form fields matching backend ISettings model
  const [storeName, setStoreName] = useState('Bhomji Mart');
  const [storeLogo, setStoreLogo] = useState('https://res.cloudinary.com/dmhxmwlnq/image/upload/v1789971207/bhomji_mart/branding/bhomji_mart_logo.png');
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const logoFileInputRef = useRef<HTMLInputElement>(null);

  const [phone, setPhone] = useState('+91 98765 43210');
  const [email, setEmail] = useState('support@bhomjimart.com');
  const [address, setAddress] = useState('Bhomji Mart, Main Market, Mahapura, Ajmer Road, Jaipur, Rajasthan 302026');
  const [openingTime, setOpeningTime] = useState('07:00 AM');
  const [closingTime, setClosingTime] = useState('10:00 PM');
  const [isStoreOpen, setIsStoreOpen] = useState(true);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingLogo(true);
      setError(null);
      const res = await apiUploadImage(file, 'branding');
      if (res.success && res.url) {
        setStoreLogo(res.url);
        setSuccessMsg('✅ Logo uploaded to Cloudinary (folder: bhomji_mart/branding)! Click "Save Changes" to apply.');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to upload logo to Cloudinary.');
    } finally {
      setIsUploadingLogo(false);
      if (logoFileInputRef.current) logoFileInputRef.current.value = '';
    }
  };

  const [deliveryFee, setDeliveryFee] = useState('30');
  const [freeDeliveryThreshold, setFreeDeliveryThreshold] = useState('499');
  const [minOrderValue, setMinOrderValue] = useState('150');

  const [serviceablePincodes, setServiceablePincodes] = useState<string[]>([
    '560038',
    '560008',
    '560075',
    '560001',
    '560025',
    '560071',
  ]);
  const [newPincode, setNewPincode] = useState('');

  const [isCodEnabled, setIsCodEnabled] = useState(true);
  const [isRazorpayEnabled, setIsRazorpayEnabled] = useState(true);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await apiGetSettings();
      if (res.success && res.settings) {
        const s = res.settings;
        setStoreName(s.storeName || 'Bhomji Mart');
        if (s.storeLogo) setStoreLogo(s.storeLogo);
        setPhone(s.phone || '');
        setEmail(s.email || '');
        setAddress(s.address || '');
        setOpeningTime(s.openingTime || '07:00 AM');
        setClosingTime(s.closingTime || '10:00 PM');
        setIsStoreOpen(s.isStoreOpen ?? true);

        setDeliveryFee(String(s.deliveryFee ?? 30));
        setFreeDeliveryThreshold(String(s.freeDeliveryThreshold ?? 499));
        setMinOrderValue(String(s.minOrderValue ?? 150));

        if (Array.isArray(s.serviceablePincodes)) {
          setServiceablePincodes(s.serviceablePincodes);
        }
        setIsCodEnabled(s.isCodEnabled ?? true);
        setIsRazorpayEnabled(s.isRazorpayEnabled ?? true);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleAddPincode = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newPincode.trim();
    if (clean && !serviceablePincodes.includes(clean)) {
      setServiceablePincodes([...serviceablePincodes, clean]);
      setNewPincode('');
    }
  };

  const handleRemovePincode = (code: string) => {
    setServiceablePincodes(serviceablePincodes.filter((p) => p !== code));
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSaving(true);

    try {
      const payload = {
        storeName,
        storeLogo,
        phone,
        email,
        address,
        openingTime,
        closingTime,
        isStoreOpen,
        deliveryFee: Number(deliveryFee),
        freeDeliveryThreshold: Number(freeDeliveryThreshold),
        minOrderValue: Number(minOrderValue),
        serviceablePincodes,
        isCodEnabled,
        isRazorpayEnabled,
      };

      const res = await apiUpdateSettings(payload);
      if (res.success) {
        setSuccessMsg('Store configurations saved and synced live to storefront.');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to update store settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center flex flex-col items-center justify-center gap-2 text-on-surface-variant">
        <div className="w-8 h-8 border-3 border-primary-fixed border-t-primary rounded-full animate-spin"></div>
        <span className="font-body-md">Loading store configurations...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full gap-4">
      {/* Top Context Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-surface-container-lowest p-3.5 sm:p-4 rounded-xl shadow-2xs border border-outline-variant/20">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-lg sm:text-xl font-bold text-primary tracking-tight">
              Store Settings &amp; Operations
            </h1>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[10px] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse"></span>
              Bhomji Mart Online • Active
            </span>
          </div>
          <p className="text-xs text-on-surface-variant max-w-2xl">
            Configure store identity, delivery logistics, minimum checkout values, and serviceable pincode regions.
          </p>
        </div>

        <button
          onClick={() => handleSave()}
          disabled={saving}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-on-primary hover:bg-primary-container text-xs font-semibold shadow-xs cursor-pointer transition-all self-start md:self-auto disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-[16px]">save</span>
          <span>{saving ? 'Saving...' : 'Save Changes'}</span>
        </button>
      </div>

      {error && (
        <div className="p-2.5 rounded-lg bg-error-container text-on-error-container text-xs flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px] text-error">error</span>
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-2.5 rounded-lg bg-secondary-container text-on-secondary-container text-xs flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px] text-secondary">check_circle</span>
          <span>{successMsg}</span>
        </div>
      )}

      {/* Main Navigation Tabs */}
      <div className="w-full bg-surface-container-lowest rounded-xl p-1 shadow-2xs border border-outline-variant/20 flex items-center gap-1 overflow-x-auto">
        <button
          onClick={() => setActiveTab('store-profile')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            activeTab === 'store-profile'
              ? 'bg-primary-container text-on-primary font-bold shadow-2xs'
              : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[16px]">store</span>
          <span>Store Identity</span>
        </button>

        <button
          onClick={() => setActiveTab('delivery-rules')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            activeTab === 'delivery-rules'
              ? 'bg-primary-container text-on-primary font-bold shadow-2xs'
              : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[16px]">local_shipping</span>
          <span>Delivery &amp; Logistics</span>
        </button>

        <button
          onClick={() => setActiveTab('pincodes')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            activeTab === 'pincodes'
              ? 'bg-primary-container text-on-primary font-bold shadow-2xs'
              : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[16px]">pin_drop</span>
          <span>Serviceable Pincodes ({serviceablePincodes.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('payments')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            activeTab === 'payments'
              ? 'bg-primary-container text-on-primary font-bold shadow-2xs'
              : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[16px]">payments</span>
          <span>Payment Methods</span>
        </button>
      </div>

      {/* Tab Panels */}
      <form onSubmit={handleSave} className="flex flex-col gap-4">
        {/* 1. STORE PROFILE */}
        {activeTab === 'store-profile' && (
          <div className="bg-surface-container-lowest rounded-xl p-3.5 sm:p-4 shadow-2xs border border-outline-variant/20 flex flex-col gap-3">
            <h2 className="text-xs sm:text-sm font-bold text-on-surface border-b border-outline-variant/20 pb-2">
              Store Profile &amp; Operating Hours
            </h2>

            {/* Store Branding (Logo & Name) */}
            <div className="p-3 rounded-xl bg-surface-container-low/70 border border-outline-variant/30 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="relative w-14 h-14 rounded-xl bg-white border border-outline-variant/40 flex items-center justify-center p-1 shadow-2xs shrink-0 overflow-hidden">
                  <img
                    src={storeLogo || '/images/logo.png'}
                    alt="Store Logo"
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/images/logo.png';
                    }}
                  />
                  {isUploadingLogo && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white">
                      <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>
                    </div>
                  )}
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-on-surface">Store Logo</span>
                  <span className="text-[11px] text-on-surface-variant max-w-sm">
                    Displayed on storefront, invoices, and apps. Cloudinary folder: <code className="bg-surface-container px-1 py-0.5 rounded text-primary text-[10px]">bhomji_mart/branding</code>
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  ref={logoFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => logoFileInputRef.current?.click()}
                  disabled={isUploadingLogo}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-on-primary hover:bg-primary-container text-xs font-bold shadow-2xs cursor-pointer disabled:opacity-50 transition"
                >
                  <span className="material-symbols-outlined text-[16px]">cloud_upload</span>
                  <span>{isUploadingLogo ? 'Uploading...' : 'Upload Logo'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs text-on-surface font-semibold">Store Name</label>
                <input
                  type="text"
                  required
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  placeholder="Bhomji Mart"
                  className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary font-semibold"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs text-on-surface font-medium">Logo Image URL</label>
                <input
                  type="url"
                  value={storeLogo}
                  onChange={(e) => setStoreLogo(e.target.value)}
                  placeholder="https://res.cloudinary.com/..."
                  className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary font-mono text-[11px]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs text-on-surface font-medium">Support Contact Phone</label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs text-on-surface font-medium">Corporate Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="flex flex-col gap-1 sm:col-span-2">
                <label className="text-xs text-on-surface font-medium">Dispatch Hub Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs text-on-surface font-medium">Daily Opening Time</label>
                <input
                  type="text"
                  value={openingTime}
                  onChange={(e) => setOpeningTime(e.target.value)}
                  placeholder="07:00 AM"
                  className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs text-on-surface font-medium">Daily Closing Time</label>
                <input
                  type="text"
                  value={closingTime}
                  onChange={(e) => setClosingTime(e.target.value)}
                  placeholder="10:00 PM"
                  className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low mt-1">
              <div>
                <span className="text-xs text-on-surface font-semibold block">
                  Accept Live Orders
                </span>
                <span className="text-[11px] text-on-surface-variant">
                  When toggled OFF, customers will be prevented from placing new orders
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsStoreOpen(!isStoreOpen)}
                className={`w-11 h-5 flex items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                  isStoreOpen ? 'bg-secondary' : 'bg-outline-variant'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    isStoreOpen ? 'translate-x-6' : 'translate-x-0'
                  }`}
                ></div>
              </button>
            </div>
          </div>
        )}

        {/* 2. DELIVERY & LOGISTICS */}
        {activeTab === 'delivery-rules' && (
          <div className="bg-surface-container-lowest rounded-xl p-3.5 sm:p-4 shadow-2xs border border-outline-variant/20 flex flex-col gap-3">
            <h2 className="text-xs sm:text-sm font-bold text-on-surface border-b border-outline-variant/20 pb-2">
              Delivery Fee &amp; Order Value Thresholds
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs text-on-surface font-medium">Standard Delivery Fee (₹)</label>
                <div className="relative">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 font-bold text-on-surface-variant text-xs">
                    ₹
                  </span>
                  <input
                    type="number"
                    min="0"
                    required
                    value={deliveryFee}
                    onChange={(e) => setDeliveryFee(e.target.value)}
                    className="w-full bg-surface-container-low pl-6 pr-3 py-1.5 rounded-lg text-xs font-bold text-primary outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <span className="text-[10px] text-on-surface-variant">
                  Applied when order is below threshold
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs text-on-surface font-medium">
                  Free Delivery Threshold (₹)
                </label>
                <div className="relative">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 font-bold text-on-surface-variant text-xs">
                    ₹
                  </span>
                  <input
                    type="number"
                    min="0"
                    required
                    value={freeDeliveryThreshold}
                    onChange={(e) => setFreeDeliveryThreshold(e.target.value)}
                    className="w-full bg-surface-container-low pl-6 pr-3 py-1.5 rounded-lg text-xs font-bold text-primary outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <span className="text-[10px] text-on-surface-variant">
                  Orders above this get free delivery
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs text-on-surface font-medium">
                  Minimum Checkout Value (₹)
                </label>
                <div className="relative">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 font-bold text-on-surface-variant text-xs">
                    ₹
                  </span>
                  <input
                    type="number"
                    min="0"
                    required
                    value={minOrderValue}
                    onChange={(e) => setMinOrderValue(e.target.value)}
                    className="w-full bg-surface-container-low pl-6 pr-3 py-1.5 rounded-lg text-xs font-bold text-primary outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <span className="text-[10px] text-on-surface-variant">
                  Cart subtotal minimum required
                </span>
              </div>
            </div>
          </div>
        )}

        {/* 3. SERVICEABLE PINCODES */}
        {activeTab === 'pincodes' && (
          <div className="bg-surface-container-lowest rounded-xl p-3.5 sm:p-4 shadow-2xs border border-outline-variant/20 flex flex-col gap-3">
            <h2 className="text-xs sm:text-sm font-bold text-on-surface border-b border-outline-variant/20 pb-2">
              Serviceable Delivery Pincodes
            </h2>
            <p className="text-xs text-on-surface-variant">
              Only delivery addresses located within these postal codes will be accepted at checkout.
            </p>

            {/* Add Pincode Input */}
            <div className="flex items-center gap-2 max-w-sm">
              <input
                type="text"
                maxLength={6}
                value={newPincode}
                onChange={(e) => setNewPincode(e.target.value)}
                placeholder="Enter 6-digit pincode..."
                className="flex-1 bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary"
              />
              <button
                type="button"
                onClick={handleAddPincode}
                className="px-3 py-1.5 rounded-lg bg-primary text-on-primary hover:bg-primary-container text-xs font-semibold cursor-pointer"
              >
                + Add
              </button>
            </div>

            {/* Pincode Tag Cloud */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {serviceablePincodes.map((code) => (
                <div
                  key={code}
                  className="flex items-center gap-1.5 bg-surface-container-low px-2.5 py-1 rounded-lg border border-outline-variant/30 font-mono text-xs font-semibold text-on-surface"
                >
                  <span>{code}</span>
                  <button
                    type="button"
                    onClick={() => handleRemovePincode(code)}
                    className="text-on-surface-variant hover:text-error cursor-pointer flex items-center"
                  >
                    <span className="material-symbols-outlined text-[14px]">close</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. PAYMENT METHODS */}
        {activeTab === 'payments' && (
          <div className="bg-surface-container-lowest rounded-xl p-3.5 sm:p-4 shadow-2xs border border-outline-variant/20 flex flex-col gap-3">
            <h2 className="text-xs sm:text-sm font-bold text-on-surface border-b border-outline-variant/20 pb-2">
              Payment Gateway Methods
            </h2>

            <div className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary-container text-on-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[18px]">credit_card</span>
                </div>
                <div>
                  <span className="text-xs text-on-surface font-semibold block">
                    Razorpay Online Gateway (UPI, Cards, NetBanking)
                  </span>
                  <span className="text-[11px] text-on-surface-variant">
                    Secured payment processing with instant verification
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsRazorpayEnabled(!isRazorpayEnabled)}
                className={`w-11 h-5 flex items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                  isRazorpayEnabled ? 'bg-secondary' : 'bg-outline-variant'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    isRazorpayEnabled ? 'translate-x-6' : 'translate-x-0'
                  }`}
                ></div>
              </button>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-secondary-container text-on-secondary-container flex items-center justify-center">
                  <span className="material-symbols-outlined text-[18px]">local_shipping</span>
                </div>
                <div>
                  <span className="text-xs text-on-surface font-semibold block">
                    Cash on Delivery (COD)
                  </span>
                  <span className="text-[11px] text-on-surface-variant">
                    Collect physical cash payment from customer upon delivery handoff
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCodEnabled(!isCodEnabled)}
                className={`w-11 h-5 flex items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                  isCodEnabled ? 'bg-secondary' : 'bg-outline-variant'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    isCodEnabled ? 'translate-x-6' : 'translate-x-0'
                  }`}
                ></div>
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
};
