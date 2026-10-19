'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import { AccountPageLayout } from '../../components/account/AccountPageLayout';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [recentOrderCount, setRecentOrderCount] = useState<number | null>(null);
  const [addressCount, setAddressCount] = useState<number | null>(null);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
    }
  }, [user]);

  // Load actual account counts for overview shortcuts
  useEffect(() => {
    if (user) {
      api.getMyOrders()
        .then((res) => {
          if (res.success && res.orders) {
            setRecentOrderCount(res.orders.length);
          }
        })
        .catch(() => {});

      api.getAddresses()
        .then((res) => {
          if (res.success && res.addresses) {
            setAddressCount(res.addresses.length);
          }
        })
        .catch(() => {});
    }
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    if (!trimmedName || trimmedName.length < 2) {
      setError('Please provide a valid name (at least 2 characters).');
      return;
    }

    const cleanPhone = phone.trim().replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setIsSaving(true);
    try {
      const res = await api.updateProfile({ name: trimmedName, phone: cleanPhone });
      if (res.success) {
        showToast('Profile updated successfully!', 'success');
        setIsEditing(false);
        await refreshUser();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to update profile. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEdit = () => {
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
    }
    setError(null);
    setIsEditing(false);
  };

  return (
    <AccountPageLayout
      title="Customer Profile & Overview"
      description="Manage your account details and access grocery shortcuts."
      activeTab="profile"
      rightAction={
        !isEditing ? (
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary hover:bg-primary-container text-xs sm:text-sm font-semibold shadow-2xs transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">edit</span>
            <span>Edit Profile</span>
          </button>
        ) : null
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left / Primary Column: Personal Information & Edit Form */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <section className="bg-surface-container-lowest rounded-3xl border border-surface-container p-6 sm:p-7 shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-surface-container">
              <div>
                <h3 className="font-headline-sm text-lg font-bold text-on-surface">
                  Personal Information
                </h3>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Your registered contact credentials for orders and delivery updates.
                </p>
              </div>
              <span className="material-symbols-outlined text-primary text-[24px]">
                badge
              </span>
            </div>

            {error && (
              <div className="mt-4 p-3.5 rounded-2xl bg-error-container/20 border border-error/30 text-error text-xs flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] shrink-0">error</span>
                <span>{error}</span>
              </div>
            )}

            {!isEditing ? (
              /* Read-only view */
              <div className="mt-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-surface-container-low/70 border border-surface-container/60">
                    <span className="text-[11px] font-label-sm text-on-surface-variant uppercase tracking-wider block font-semibold">
                      Full Name
                    </span>
                    <span className="font-label-md text-sm font-bold text-on-surface mt-1 block">
                      {user?.name || 'Not provided'}
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-surface-container-low/70 border border-surface-container/60">
                    <span className="text-[11px] font-label-sm text-on-surface-variant uppercase tracking-wider block font-semibold">
                      Registered Email
                    </span>
                    <span className="font-label-md text-sm font-bold text-on-surface mt-1 block truncate">
                      {user?.email}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-surface-container-low/70 border border-surface-container/60">
                    <span className="text-[11px] font-label-sm text-on-surface-variant uppercase tracking-wider block font-semibold">
                      Contact Mobile Number
                    </span>
                    <span className="font-label-md text-sm font-bold text-on-surface mt-1 block">
                      {user?.phone ? `+91 ${user.phone}` : 'Not provided'}
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-surface-container-low/70 border border-surface-container/60">
                    <span className="text-[11px] font-label-sm text-on-surface-variant uppercase tracking-wider block font-semibold">
                      Account Type
                    </span>
                    <span className="font-label-md text-sm font-bold text-primary mt-1 flex items-center gap-1">
                      <span className="material-symbols-outlined text-[16px]">verified</span>
                      <span className="capitalize">{user?.role || 'Customer'} Account</span>
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              /* Inline Edit Form */
              <form onSubmit={handleSaveProfile} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1.5">
                    Full Name <span className="text-error">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full px-4 py-2.5 rounded-xl bg-surface text-on-surface text-sm border border-surface-container focus:outline-none focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    disabled
                    value={user?.email || ''}
                    className="w-full px-4 py-2.5 rounded-xl bg-surface-container-high/60 text-on-surface-variant text-sm border border-surface-container cursor-not-allowed"
                    title="Email address is your primary login credential and cannot be changed here."
                  />
                  <span className="text-[11px] text-on-surface-variant mt-1 block">
                    Email is locked for account security.
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1.5">
                    Contact Mobile Number (10 Digits) <span className="text-error">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-on-surface-variant">
                      +91
                    </span>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                      placeholder="9876543210"
                      className="w-full pl-12 pr-4 py-2.5 rounded-xl bg-surface text-on-surface text-sm border border-surface-container focus:outline-none focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest"
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={handleCancelEdit}
                    className="px-4 py-2 rounded-xl border border-surface-container hover:bg-surface-container text-on-surface text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-primary text-on-primary hover:bg-primary-container text-xs font-bold shadow-2xs transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {isSaving ? (
                      <>
                        <span className="inline-block w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <span>Save Changes</span>
                    )}
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* Eco Impact & Delivery Guarantee Card */}
          <section className="bg-surface-container-lowest rounded-3xl border border-surface-container p-6 shadow-xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-secondary/10 text-secondary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[28px]">eco</span>
            </div>
            <div>
              <h4 className="font-label-md text-sm font-bold text-on-surface">
                Farm Fresh &amp; Eco-Friendly Deliveries
              </h4>
              <p className="text-xs text-on-surface-variant mt-0.5">
                Every order at Bhomji Mart is dispatched in recyclable bio-crates, supporting local farms and reducing urban food miles.
              </p>
            </div>
          </section>
        </div>

        {/* Right Column: Account Overview Shortcuts */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="bg-surface-container-lowest rounded-3xl border border-surface-container p-5 sm:p-6 shadow-xs">
            <h3 className="font-headline-sm text-base font-bold text-on-surface mb-3 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">explore</span>
              <span>Account Shortcuts</span>
            </h3>

            <div className="grid grid-cols-1 gap-2.5">
              <Link
                href="/orders"
                className="flex items-center justify-between p-3.5 rounded-2xl bg-surface-container-low hover:bg-surface-container transition-colors group cursor-pointer border border-surface-container/60"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center group-hover:scale-105 transition-transform">
                    <span className="material-symbols-outlined text-[20px]">receipt_long</span>
                  </div>
                  <div>
                    <span className="font-label-md text-xs sm:text-sm font-bold text-on-surface group-hover:text-primary transition-colors block">
                      My Orders &amp; Invoices
                    </span>
                    <span className="text-[11px] text-on-surface-variant">
                      {recentOrderCount !== null ? `${recentOrderCount} orders recorded` : 'View order tracking'}
                    </span>
                  </div>
                </div>
                <span className="material-symbols-outlined text-outline text-[18px] group-hover:text-primary transition-colors">
                  chevron_right
                </span>
              </Link>

              <Link
                href="/buy-again"
                className="flex items-center justify-between p-3.5 rounded-2xl bg-surface-container-low hover:bg-surface-container transition-colors group cursor-pointer border border-surface-container/60"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-secondary/15 text-secondary flex items-center justify-center group-hover:scale-105 transition-transform">
                    <span className="material-symbols-outlined text-[20px]">repeat</span>
                  </div>
                  <div>
                    <span className="font-label-md text-xs sm:text-sm font-bold text-on-surface group-hover:text-primary transition-colors block">
                      Buy Again &amp; Daily Staples
                    </span>
                    <span className="text-[11px] text-on-surface-variant">
                      Quick 1-click reorder of past groceries
                    </span>
                  </div>
                </div>
                <span className="material-symbols-outlined text-outline text-[18px] group-hover:text-primary transition-colors">
                  chevron_right
                </span>
              </Link>

              <Link
                href="/addresses"
                className="flex items-center justify-between p-3.5 rounded-2xl bg-surface-container-low hover:bg-surface-container transition-colors group cursor-pointer border border-surface-container/60"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center group-hover:scale-105 transition-transform">
                    <span className="material-symbols-outlined text-[20px]">home_pin</span>
                  </div>
                  <div>
                    <span className="font-label-md text-xs sm:text-sm font-bold text-on-surface group-hover:text-primary transition-colors block">
                      Saved Delivery Addresses
                    </span>
                    <span className="text-[11px] text-on-surface-variant">
                      {addressCount !== null ? `${addressCount} saved locations` : 'Manage home & office'}
                    </span>
                  </div>
                </div>
                <span className="material-symbols-outlined text-outline text-[18px] group-hover:text-primary transition-colors">
                  chevron_right
                </span>
              </Link>

              <Link
                href="/notifications"
                className="flex items-center justify-between p-3.5 rounded-2xl bg-surface-container-low hover:bg-surface-container transition-colors group cursor-pointer border border-surface-container/60"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                    <span className="material-symbols-outlined text-[20px]">notifications</span>
                  </div>
                  <div>
                    <span className="font-label-md text-xs sm:text-sm font-bold text-on-surface group-hover:text-primary transition-colors block">
                      Customer Notifications
                    </span>
                    <span className="text-[11px] text-on-surface-variant">
                      Status updates and delivery alerts
                    </span>
                  </div>
                </div>
                <span className="material-symbols-outlined text-outline text-[18px] group-hover:text-primary transition-colors">
                  chevron_right
                </span>
              </Link>

              <Link
                href="/account/settings"
                className="flex items-center justify-between p-3.5 rounded-2xl bg-surface-container-low hover:bg-surface-container transition-colors group cursor-pointer border border-surface-container/60"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-surface-container-high text-on-surface flex items-center justify-center group-hover:scale-105 transition-transform">
                    <span className="material-symbols-outlined text-[20px]">settings</span>
                  </div>
                  <div>
                    <span className="font-label-md text-xs sm:text-sm font-bold text-on-surface group-hover:text-primary transition-colors block">
                      Account &amp; Security Settings
                    </span>
                    <span className="text-[11px] text-on-surface-variant">
                      Change password and manage account
                    </span>
                  </div>
                </div>
                <span className="material-symbols-outlined text-outline text-[18px] group-hover:text-primary transition-colors">
                  chevron_right
                </span>
              </Link>

              <Link
                href="/help"
                className="flex items-center justify-between p-3.5 rounded-2xl bg-surface-container-low hover:bg-surface-container transition-colors group cursor-pointer border border-surface-container/60"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-secondary/15 text-secondary flex items-center justify-center group-hover:scale-105 transition-transform">
                    <span className="material-symbols-outlined text-[20px]">support_agent</span>
                  </div>
                  <div>
                    <span className="font-label-md text-xs sm:text-sm font-bold text-on-surface group-hover:text-primary transition-colors block">
                      Help Center &amp; Support
                    </span>
                    <span className="text-[11px] text-on-surface-variant">
                      FAQs, toll-free helpline &amp; policies
                    </span>
                  </div>
                </div>
                <span className="material-symbols-outlined text-outline text-[18px] group-hover:text-primary transition-colors">
                  chevron_right
                </span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </AccountPageLayout>
  );
}
