'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import { Address } from '../../lib/types';

export default function ProfilePage() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading, openAuthModal, refreshUser, logout } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'profile' | 'addresses' | 'security'>('profile');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [newAddr, setNewAddr] = useState({
    recipientName: '',
    phone: '',
    streetAddress: '',
    landmark: '',
    pincode: '560038',
    city: 'Bengaluru',
    state: 'Karnataka',
  });

  useEffect(() => {
    if (!isAuthLoading && !user) {
      openAuthModal('login');
      return;
    }
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
      loadAddresses();
    }
  }, [user, isAuthLoading, openAuthModal]);

  const loadAddresses = async () => {
    try {
      const res = await api.getAddresses();
      if (res.success && res.addresses) {
        setAddresses(res.addresses);
      }
    } catch (err) {
      console.error('Failed to fetch addresses:', err);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdatingProfile(true);
    try {
      const res = await api.updateProfile({ name, phone });
      if (res.success) {
        showToast('Profile updated successfully', 'success');
        setIsEditingProfile(false);
        await refreshUser();
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to update profile', 'error');
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleCreateAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.createAddress({ ...newAddr, isDefault: addresses.length === 0 });
      if (res.success) {
        showToast('Address saved successfully', 'success');
        setIsAddingAddress(false);
        loadAddresses();
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to save address', 'error');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    try {
      const res = await api.deleteAddress(id);
      if (res.success) {
        showToast('Address removed', 'info');
        setAddresses((prev) => prev.filter((a) => a._id !== id));
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to delete address', 'error');
    }
  };

  if (isAuthLoading || !user) {
    return (
      <div className="py-28 flex flex-col items-center justify-center text-on-surface-variant">
        <span className="material-symbols-outlined text-[36px] text-primary animate-spin mb-2">
          progress_activity
        </span>
        <p className="font-label-md text-label-md">Loading account...</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 py-space-sm space-y-space-md">
      {/* Breadcrumbs & Account Header */}
      <section className="w-full pt-space-xs pb-space-sm">
        <div className="flex flex-col gap-space-sm">
          <nav aria-label="Breadcrumb" className="flex items-center gap-space-xs text-on-surface-variant font-label-md text-label-md">
            <Link href="/" className="hover:text-primary transition-colors flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">storefront</span>
              <span>Shop</span>
            </Link>
            <span className="material-symbols-outlined text-[14px] text-outline">chevron_right</span>
            <span className="text-on-surface font-semibold">My Account</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-space-md pt-1">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-3">
                <h1 className="font-headline-lg text-headline-lg text-primary tracking-tight font-bold">
                  My Account
                </h1>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary font-label-sm text-label-sm font-bold">
                  <span className="material-symbols-outlined text-[15px]">verified</span>
                  <span>Verified Customer</span>
                </span>
              </div>
              <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
                Manage your personal details, saved addresses, orders, and delivery preferences.
              </p>
            </div>

            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-surface-container shadow-xs self-start md:self-auto border border-surface-container-high/60">
              <div className="w-7 h-7 rounded-full bg-secondary-fixed flex items-center justify-center text-on-secondary-fixed shrink-0">
                <span className="material-symbols-outlined text-[16px]">loyalty</span>
              </div>
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-on-surface-variant leading-none">
                  Club Membership
                </span>
                <span className="font-label-md text-label-md font-bold text-on-surface">
                  Farm Direct Member • Grocery Mart Club
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Grid: Left Sidebar + Right Content */}
      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
        {/* LEFT SIDEBAR (4 Cols) */}
        <aside className="lg:col-span-4 w-full flex flex-col gap-space-md lg:sticky lg:top-36">
          {/* Profile Card */}
          <div className="w-full bg-surface-container-lowest rounded-2xl shadow-xs border border-surface-container overflow-hidden">
            {/* Identity Summary Box */}
            <div className="p-space-lg bg-surface-container-low flex items-center gap-space-md border-b border-surface-container">
              <div className="relative shrink-0">
                <div className="w-16 h-16 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center font-bold text-2xl uppercase shadow-xs">
                  {user.name?.charAt(0) || 'U'}
                </div>
                <span className="absolute bottom-0 right-0 w-4 h-4 bg-secondary rounded-full ring-2 ring-surface-container-lowest flex items-center justify-center">
                  <span className="material-symbols-outlined text-[10px] text-on-secondary">check</span>
                </span>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-headline-sm text-headline-sm text-on-surface font-bold truncate">
                  {user.name}
                </span>
                <span className="font-body-sm text-body-sm text-on-surface-variant truncate">
                  {user.phone || 'No phone added'}
                </span>
                <span className="font-body-sm text-body-sm text-on-surface-variant truncate">
                  {user.email}
                </span>
              </div>
            </div>

            {/* Navigation Tabs List */}
            <nav aria-label="Account Tabs" className="p-space-sm flex flex-col gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className={`flex items-center justify-between px-space-md py-3 rounded-xl font-label-md text-label-md transition-all text-left ${
                  activeTab === 'profile'
                    ? 'bg-primary text-on-primary shadow-xs font-bold'
                    : 'text-on-surface hover:bg-surface-container-low'
                }`}
              >
                <div className="flex items-center gap-space-sm">
                  <span className="material-symbols-outlined text-[20px]">person</span>
                  <span>Profile &amp; Details</span>
                </div>
                <span className="material-symbols-outlined text-[18px]">chevron_right</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('addresses')}
                className={`flex items-center justify-between px-space-md py-3 rounded-xl font-label-md text-label-md transition-all text-left ${
                  activeTab === 'addresses'
                    ? 'bg-primary text-on-primary shadow-xs font-bold'
                    : 'text-on-surface hover:bg-surface-container-low'
                }`}
              >
                <div className="flex items-center gap-space-sm">
                  <span className="material-symbols-outlined text-[20px]">pin_drop</span>
                  <span>Saved Addresses</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm">
                  {addresses.length} saved
                </span>
              </button>

              <Link
                href="/orders"
                className="flex items-center justify-between px-space-md py-3 rounded-xl text-on-surface hover:bg-surface-container-low font-label-md text-label-md transition-colors"
              >
                <div className="flex items-center gap-space-sm">
                  <span className="material-symbols-outlined text-[20px]">receipt_long</span>
                  <span>My Orders</span>
                </div>
                <span className="material-symbols-outlined text-[18px]">chevron_right</span>
              </Link>
            </nav>

            {/* Sign Out Action */}
            <div className="p-space-sm border-t border-surface-container-low">
              <button
                type="button"
                onClick={logout}
                className="w-full flex items-center justify-between px-space-md py-2.5 rounded-xl text-error hover:bg-error-container/20 font-label-md text-label-md transition-colors font-semibold"
              >
                <div className="flex items-center gap-space-sm">
                  <span className="material-symbols-outlined text-[20px]">logout</span>
                  <span>Log Out</span>
                </div>
                <span className="font-body-sm text-body-sm text-on-surface-variant">Sign out</span>
              </button>
            </div>
          </div>

          {/* Quick Metrics Mini Banner */}
          <div className="w-full bg-surface-container-lowest rounded-2xl p-space-md flex flex-col gap-3 border border-surface-container shadow-xs">
            <div className="flex items-center justify-between">
              <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider font-semibold">
                Eco &amp; Delivery Impact
              </span>
              <span className="material-symbols-outlined text-secondary text-[18px]">nest_eco_leaf</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="p-3 bg-surface-container-low rounded-xl">
                <span className="font-headline-sm text-headline-sm text-primary font-bold">100%</span>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">Cold-chain clean</p>
              </div>
              <div className="p-3 bg-surface-container-low rounded-xl">
                <span className="font-headline-sm text-headline-sm text-primary font-bold">14.2 kg</span>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">CO₂ offset saved</p>
              </div>
            </div>
          </div>
        </aside>

        {/* RIGHT MAIN CONTENT (8 Cols) */}
        <main className="lg:col-span-8 w-full flex flex-col gap-space-lg">
          {/* SECTION 1: PERSONAL INFORMATION */}
          {activeTab === 'profile' && (
            <section className="w-full bg-surface-container-lowest rounded-2xl shadow-xs border border-surface-container p-space-lg flex flex-col gap-space-md">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm pb-space-sm border-b border-surface-container-low">
                <div>
                  <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                    Personal Information
                  </h2>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Update your personal details and contact identities.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditingProfile(!isEditingProfile)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-primary font-label-md text-label-md transition-colors self-start sm:self-auto font-bold"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {isEditingProfile ? 'close' : 'edit'}
                  </span>
                  <span>{isEditingProfile ? 'Cancel' : 'Edit Profile'}</span>
                </button>
              </div>

              {isEditingProfile ? (
                <form onSubmit={handleUpdateProfile} className="space-y-4 pt-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
                    <div>
                      <label className="block font-label-sm text-label-sm text-on-surface font-semibold mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        className="w-full px-space-md py-2.5 bg-surface-container-low rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                    <div>
                      <label className="block font-label-sm text-label-sm text-on-surface font-semibold mb-1">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="10-digit mobile number"
                        className="w-full px-space-md py-2.5 bg-surface-container-low rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-label-sm text-label-sm text-on-surface font-semibold mb-1">
                      Email Address (Read-only)
                    </label>
                    <input
                      type="email"
                      readOnly
                      value={user.email}
                      className="w-full px-space-md py-2.5 bg-surface-container rounded-xl text-outline font-body-md text-body-md focus:outline-none cursor-not-allowed"
                    />
                  </div>

                  <div className="flex items-center gap-space-md pt-2">
                    <button
                      type="submit"
                      disabled={isUpdatingProfile}
                      className="px-6 py-2.5 rounded-xl bg-primary text-on-primary font-label-md text-label-md font-bold hover:bg-primary-container transition shadow-sm"
                    >
                      {isUpdatingProfile ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md pt-space-xs">
                  <div className="p-space-md rounded-xl bg-surface-container-low/50 flex flex-col gap-1 border border-surface-container">
                    <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider font-semibold">
                      Full Name
                    </span>
                    <span className="font-title-md text-title-md text-on-surface font-semibold">
                      {user.name}
                    </span>
                  </div>

                  <div className="p-space-md rounded-xl bg-surface-container-low/50 flex flex-col gap-1 border border-surface-container">
                    <div className="flex items-center justify-between">
                      <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider font-semibold">
                        Phone Number
                      </span>
                      <span className="inline-flex items-center gap-1 text-secondary font-label-sm text-label-sm font-bold">
                        <span className="material-symbols-outlined text-[15px]">check_circle</span>
                        Verified
                      </span>
                    </div>
                    <span className="font-title-md text-title-md text-on-surface font-semibold">
                      {user.phone || 'Not added yet'}
                    </span>
                  </div>

                  <div className="p-space-md rounded-xl bg-surface-container-low/50 flex flex-col gap-1 border border-surface-container">
                    <div className="flex items-center justify-between">
                      <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider font-semibold">
                        Email Address
                      </span>
                      <span className="inline-flex items-center gap-1 text-secondary font-label-sm text-label-sm font-bold">
                        <span className="material-symbols-outlined text-[15px]">check_circle</span>
                        Verified
                      </span>
                    </div>
                    <span className="font-title-md text-title-md text-on-surface font-semibold">
                      {user.email}
                    </span>
                  </div>

                  <div className="p-space-md rounded-xl bg-surface-container-low/50 flex flex-col gap-1 border border-surface-container">
                    <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider font-semibold">
                      Role &amp; Permissions
                    </span>
                    <span className="font-title-md text-title-md text-primary font-bold uppercase">
                      {user.role} Account
                    </span>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* SECTION 2: SAVED ADDRESSES */}
          {(activeTab === 'addresses' || activeTab === 'profile') && (
            <section className="w-full bg-surface-container-lowest rounded-2xl shadow-xs border border-surface-container p-space-lg flex flex-col gap-space-md">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm pb-space-xs border-b border-surface-container-low">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                      Saved Addresses
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-surface-container-high text-on-surface font-label-sm text-label-sm font-bold">
                      {addresses.length}
                    </span>
                  </div>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Manage delivery destinations for rapid, one-tap checkout.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddingAddress(!isAddingAddress)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-bold transition-colors self-start sm:self-auto shadow-sm"
                >
                  <span className="material-symbols-outlined text-[18px]">add</span>
                  <span>{isAddingAddress ? 'Cancel' : 'Add New Address'}</span>
                </button>
              </div>

              {/* Add Address Form */}
              {isAddingAddress && (
                <form onSubmit={handleCreateAddress} className="space-y-4 pt-2 bg-surface-container-low/60 p-4 rounded-xl border border-surface-container">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
                    <div>
                      <label className="block font-label-sm text-label-sm text-on-surface font-semibold mb-1">
                        Receiver Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={newAddr.recipientName}
                        onChange={(e) => setNewAddr({ ...newAddr, recipientName: e.target.value })}
                        placeholder="e.g. Rahul Sharma"
                        className="w-full px-space-md py-2.5 bg-surface-container-lowest rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                    <div>
                      <label className="block font-label-sm text-label-sm text-on-surface font-semibold mb-1">
                        Phone *
                      </label>
                      <input
                        type="tel"
                        required
                        maxLength={10}
                        value={newAddr.phone}
                        onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
                        placeholder="10-digit mobile"
                        className="w-full px-space-md py-2.5 bg-surface-container-lowest rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
                    <div>
                      <label className="block font-label-sm text-label-sm text-on-surface font-semibold mb-1">
                        Street Address *
                      </label>
                      <input
                        type="text"
                        required
                        value={newAddr.streetAddress}
                        onChange={(e) => setNewAddr({ ...newAddr, streetAddress: e.target.value })}
                        placeholder="Flat / House / Street"
                        className="w-full px-space-md py-2.5 bg-surface-container-lowest rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                    <div>
                      <label className="block font-label-sm text-label-sm text-on-surface font-semibold mb-1">
                        Landmark
                      </label>
                      <input
                        type="text"
                        value={newAddr.landmark}
                        onChange={(e) => setNewAddr({ ...newAddr, landmark: e.target.value })}
                        placeholder="e.g. Opposite Cult Fitness"
                        className="w-full px-space-md py-2.5 bg-surface-container-lowest rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-space-md">
                    <div>
                      <label className="block font-label-sm text-label-sm text-on-surface font-semibold mb-1">
                        City
                      </label>
                      <input
                        type="text"
                        required
                        value={newAddr.city}
                        onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                        className="w-full px-space-md py-2.5 bg-surface-container-lowest rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-label-sm text-label-sm text-on-surface font-semibold mb-1">
                        State
                      </label>
                      <input
                        type="text"
                        required
                        value={newAddr.state}
                        onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })}
                        className="w-full px-space-md py-2.5 bg-surface-container-lowest rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-label-sm text-label-sm text-on-surface font-semibold mb-1">
                        Pincode
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={6}
                        value={newAddr.pincode}
                        onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value })}
                        className="w-full px-space-md py-2.5 bg-surface-container-lowest rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-xl bg-primary text-on-primary font-label-md text-label-md font-bold hover:bg-primary-container transition shadow-sm"
                    >
                      Save Address
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsAddingAddress(false)}
                      className="px-4 py-2.5 rounded-xl bg-surface-container text-on-surface font-label-md text-label-md font-medium"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {/* Address Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
                {addresses.length === 0 ? (
                  <p className="text-body-md text-on-surface-variant col-span-2 py-4">
                    No addresses saved yet. Click &quot;Add New Address&quot; above to store a delivery location.
                  </p>
                ) : (
                  addresses.map((addr) => (
                    <div
                      key={addr._id}
                      className="flex flex-col justify-between p-space-md rounded-2xl bg-surface-container-low border border-surface-container relative"
                    >
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary text-on-primary font-label-sm text-label-sm font-bold">
                            <span className="material-symbols-outlined text-[14px]">home</span>
                            Home
                          </span>
                          {addr.isDefault && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-label-sm font-bold">
                              Default
                            </span>
                          )}
                        </div>
                        <div className="pt-2">
                          <span className="font-title-md text-title-md text-on-surface font-bold block">
                            {addr.recipientName}
                          </span>
                          <span className="font-body-sm text-body-sm text-on-surface-variant block">
                            {addr.phone}
                          </span>
                        </div>
                        <p className="font-body-sm text-body-sm text-on-surface leading-relaxed pt-1">
                          {addr.streetAddress}, {addr.city}, {addr.state} – {addr.pincode}
                        </p>
                        {addr.landmark && (
                          <div className="flex items-start gap-1 text-on-surface-variant font-body-sm text-body-sm pt-1">
                            <span className="material-symbols-outlined text-[16px] text-secondary shrink-0 mt-0.5">
                              near_me
                            </span>
                            <span className="text-[13px]">{addr.landmark}</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-4 mt-4 border-t border-surface-container">
                        <div className="flex items-center gap-1 text-secondary font-label-sm text-label-sm font-semibold">
                          <span className="material-symbols-outlined text-[16px]">verified</span>
                          <span>Verified Hub Serviceable</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteAddress(addr._id)}
                          className="text-error hover:underline font-label-sm text-label-sm font-bold"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
