'use client';

import React, { useState } from 'react';

interface SupportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const FAQS = [
  {
    q: 'How fast is 45-Minute Express Delivery?',
    a: 'All orders are dispatched immediately from your nearest local Bhomji Mart micro-fulfillment dark store. Average delivery time is 30–45 minutes with live GPS order tracking.',
  },
  {
    q: 'What is the Instant 60-Second Refund policy?',
    a: 'We guarantee 100% freshness on all farm produce, dairy, and grocery items. If you are not satisfied with any item, simply tap "Report Issue" in My Orders for an instant 60-second replacement or full refund without return hassle.',
  },
  {
    q: 'What payment methods do you accept?',
    a: 'We accept all major UPI apps (Google Pay, PhonePe, Paytm, BHIM), Credit/Debit Cards (Visa, Mastercard, RuPay), NetBanking, and Cash / UPI on Delivery.',
  },
  {
    q: 'Are fruits and vegetables certified organic?',
    a: 'Yes, our fresh harvests are sourced directly from verified organic farmer co-operatives, harvested at sunrise and maintained under temperature-controlled cold-chain protocols.',
  },
  {
    q: 'Can I schedule a delivery for later?',
    a: 'Yes, during checkout you can choose Express Delivery (within 45 mins) or pick a preferred delivery slot for today or tomorrow.',
  },
];

export const SupportModal: React.FC<SupportModalProps> = ({ isOpen, onClose }) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-surface-container-lowest w-full max-w-xl rounded-3xl shadow-2xl border border-surface-container overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-primary to-primary-container text-on-primary flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center text-white shadow-inner">
              <span className="material-symbols-outlined text-[26px]">support_agent</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold tracking-tight">24x7 Customer Care</h3>
                <span className="px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[11px] font-bold">
                  Online
                </span>
              </div>
              <p className="text-xs text-on-primary-variant mt-0.5">
                Bhomji Mart Express Support &amp; Quality Guarantee
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* Quick Contact Action Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
              href="https://wa.me/919876543210?text=Hello%20Bhomji%20Mart%20Support%2C%20I%20need%20help%20with%20my%20order"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-3.5 rounded-2xl bg-secondary-container/20 hover:bg-secondary-container/40 border border-secondary/30 transition-all group cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-secondary/15 text-secondary flex items-center justify-center group-hover:scale-110 transition-transform">
                <span className="material-symbols-outlined text-[22px]">chat</span>
              </div>
              <div>
                <span className="text-xs font-bold text-on-surface block">WhatsApp Support</span>
                <span className="text-[11px] text-secondary font-semibold">Instant reply in 2 mins</span>
              </div>
            </a>

            <a
              href="tel:1800246654"
              className="flex items-center gap-3 p-3.5 rounded-2xl bg-surface-container-low hover:bg-surface-container border border-surface-container transition-all group cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center group-hover:scale-110 transition-transform">
                <span className="material-symbols-outlined text-[22px]">call</span>
              </div>
              <div>
                <span className="text-xs font-bold text-on-surface block">Toll-Free Helpline</span>
                <span className="text-[11px] text-on-surface-variant font-medium">1800-246-654 (7 AM - 10 PM)</span>
              </div>
            </a>
          </div>

          {/* Instant 60-Sec Refund Guarantee Banner */}
          <div className="p-4 rounded-2xl bg-primary/5 border border-primary/20 flex items-start gap-3">
            <span className="material-symbols-outlined text-primary text-[24px] shrink-0 mt-0.5">
              published_with_changes
            </span>
            <div className="text-xs space-y-1">
              <span className="font-bold text-primary block">
                Instant 60-Sec Refund &amp; No-Questions Replacement
              </span>
              <p className="text-on-surface-variant leading-relaxed">
                Damaged packaging or unsatisfied with freshness? Tap your order in <strong>My Orders</strong> to claim an instant replacement or direct bank/UPI refund within 60 seconds.
              </p>
            </div>
          </div>

          {/* Frequently Asked Questions */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-2.5">
              Frequently Asked Questions
            </h4>
            <div className="divide-y divide-surface-container border border-surface-container rounded-2xl overflow-hidden">
              {FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={idx} className="bg-surface-container-lowest">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full p-3.5 text-left flex items-center justify-between gap-3 hover:bg-surface-container-low/50 transition-colors cursor-pointer"
                    >
                      <span className="text-xs font-semibold text-on-surface">{faq.q}</span>
                      <span className={`material-symbols-outlined text-[18px] text-outline transition-transform ${isOpen ? 'rotate-180' : ''}`}>
                        expand_more
                      </span>
                    </button>
                    {isOpen && (
                      <div className="px-3.5 pb-3.5 text-xs text-on-surface-variant leading-relaxed animate-in fade-in">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-surface-container-low border-t border-surface-container flex items-center justify-between text-xs text-on-surface-variant">
          <span>Official Bhomji Mart Care Helpdesk</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-bold text-xs transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
