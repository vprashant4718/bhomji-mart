'use client';

import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { StoreSettings } from '../../lib/types';
import { useToast } from '../../context/ToastContext';

interface FAQItem {
  id: string;
  category: string;
  question: string;
  answer: string;
}

const FAQ_DATA: FAQItem[] = [
  {
    id: 'f1',
    category: 'Delivery',
    question: 'How fast will my grocery order be delivered?',
    answer:
      'We operate dedicated local fulfillment hubs ensuring delivery within 45 minutes for express orders, or during your chosen 2-hour delivery slot. Minimum orders over our free delivery threshold receive free delivery automatically.',
  },
  {
    id: 'f2',
    category: 'Delivery',
    question: 'What pincodes do you deliver to?',
    answer:
      'We service designated pincodes across the city. You can enter or detect your delivery pincode in the top navigation bar at any time to verify real-time coverage for your address.',
  },
  {
    id: 'f3',
    category: 'Orders',
    question: 'Can I cancel an order after placing it?',
    answer:
      'Yes. If your order is in "Pending" or "Confirmed" status, you can cancel it directly with 1 click from your "My Orders" or "Order Details" page. Once an order enters "Preparing" or "Out for Delivery", please reach out to our support team.',
  },
  {
    id: 'f4',
    category: 'Payments',
    question: 'What payment methods are supported?',
    answer:
      'We accept Cash on Delivery (COD) as well as online digital payments including UPI (Google Pay, PhonePe, Paytm), debit/credit cards, and netbanking powered securely by Razorpay.',
  },
  {
    id: 'f5',
    category: 'Refunds',
    question: 'What is your refund and return policy for fresh produce?',
    answer:
      'If any fresh dairy, vegetable, or bakery staple does not meet your quality expectations, you can request an instant replacement or refund within 24 hours of delivery. Refunds for online payments are credited back to your original source account.',
  },
  {
    id: 'f6',
    category: 'Orders',
    question: 'How do I download tax invoices for my purchases?',
    answer:
      'You can view and print full tax invoice breakdowns for any completed order by navigating to My Orders -> Order Details.',
  },
];

export default function HelpCenterPage() {
  const { showToast } = useToast();
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [openFaqId, setOpenFaqId] = useState<string | null>('f1');
  const [activeCategory, setActiveCategory] = useState<string>('All');

  // Support inquiry state
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [inquirySuccess, setInquirySuccess] = useState<string | null>(null);

  useEffect(() => {
    api.getSettings()
      .then((res) => {
        if (res.success && res.settings) {
          setSettings(res.settings);
        }
      })
      .catch(() => {});
  }, []);

  const categories = ['All', 'Delivery', 'Orders', 'Payments', 'Refunds'];

  const filteredFaqs =
    activeCategory === 'All'
      ? FAQ_DATA
      : FAQ_DATA.filter((f) => f.category === activeCategory);

  const handleSendInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) {
      showToast('Please fill in both subject and description', 'error');
      return;
    }

    setIsSubmitting(true);
    // Simulate support ticket creation
    setTimeout(() => {
      setIsSubmitting(false);
      const ticketNum = 'TKT-' + Math.floor(100000 + Math.random() * 900000);
      setInquirySuccess(ticketNum);
      showToast(`Support inquiry registered (#${ticketNum})`, 'success');
      setSubject('');
      setMessage('');
      setContactEmail('');
    }, 600);
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-8">
      {/* Top Hero Banner */}
      <section className="w-full bg-surface-container-lowest rounded-3xl border border-surface-container p-6 sm:p-10 shadow-xs relative overflow-hidden">
        <div className="max-w-2xl relative z-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold mb-3">
            <span className="material-symbols-outlined text-[16px]">support_agent</span>
            <span>24x7 Customer Care</span>
          </span>
          <h1 className="text-2xl sm:text-4xl font-headline-lg font-bold text-primary tracking-tight">
            How can we assist you today?
          </h1>
          <p className="text-sm sm:text-base text-on-surface-variant mt-2 leading-relaxed">
            Find answers to common questions about grocery delivery, order tracking, instant refunds, or reach our customer care team directly.
          </p>
        </div>

        {/* Decorative background shape */}
        <div className="absolute -right-12 -bottom-12 w-64 h-64 rounded-full bg-secondary-container/20 pointer-events-none blur-2xl" />
      </section>

      {/* Main Grid: FAQs + Official Store Contact Channels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 8 Cols: FAQs */}
        <div className="lg:col-span-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-xl font-headline-sm font-bold text-on-surface">
              Frequently Asked Questions
            </h2>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    activeCategory === cat
                      ? 'bg-primary text-on-primary shadow-2xs'
                      : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* FAQ Accordion */}
          <div className="space-y-3">
            {filteredFaqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div
                  key={faq.id}
                  className="bg-surface-container-lowest rounded-2xl border border-surface-container overflow-hidden transition-all shadow-xs"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 hover:bg-surface-container-low/60 transition-colors cursor-pointer"
                  >
                    <span className="font-label-md text-sm sm:text-base font-bold text-on-surface">
                      {faq.question}
                    </span>
                    <span
                      className={`material-symbols-outlined text-[20px] text-primary transition-transform duration-200 shrink-0 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    >
                      expand_more
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-4 sm:px-5 pb-5 pt-1 text-xs sm:text-sm text-on-surface-variant leading-relaxed border-t border-surface-container/40">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Quick Support Ticket Form */}
          <div className="bg-surface-container-lowest rounded-3xl border border-surface-container p-6 sm:p-7 shadow-xs">
            <h3 className="font-headline-sm text-lg font-bold text-on-surface mb-1">
              Have a specific question?
            </h3>
            <p className="text-xs text-on-surface-variant mb-5">
              Send an inquiry to our store support desk and we&apos;ll reply within 2 working hours.
            </p>

            {inquirySuccess ? (
              <div className="p-4 rounded-2xl bg-secondary-container/30 border border-secondary/40 text-on-secondary-container text-xs flex items-center gap-3">
                <span className="material-symbols-outlined text-[24px] text-secondary">
                  check_circle
                </span>
                <div>
                  <span className="font-bold block">Inquiry received!</span>
                  <span>
                    Your ticket reference is <strong>#{inquirySuccess}</strong>. Our care representative will get back to you shortly.
                  </span>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSendInquiry} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-on-surface mb-1">
                      Subject / Issue Type <span className="text-error">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="e.g. Order Delivery Timing, Missing item"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-surface text-on-surface text-xs sm:text-sm border border-surface-container focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-on-surface mb-1">
                      Reply Email
                    </label>
                    <input
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="your@email.com (optional)"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-surface text-on-surface text-xs sm:text-sm border border-surface-container focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Message Details <span className="text-error">*</span>
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Describe how we can assist you..."
                    className="w-full px-3.5 py-2 rounded-xl bg-surface text-on-surface text-xs sm:text-sm border border-surface-container focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest outline-none resize-none"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-container text-xs sm:text-sm font-bold shadow-2xs transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <span className="inline-block w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <>
                        <span>Submit Inquiry</span>
                        <span className="material-symbols-outlined text-[16px]">send</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Right 4 Cols: Real Store Information & Help Channels */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-surface-container-lowest rounded-3xl border border-surface-container p-6 shadow-xs space-y-5">
            <h3 className="font-headline-sm text-base font-bold text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[22px]">contact_phone</span>
              <span>Contact Channels</span>
            </h3>

            {/* Helpline */}
            <div className="p-4 rounded-2xl bg-surface-container-low/70 border border-surface-container/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">call</span>
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-on-surface-variant block uppercase tracking-wider">
                    Customer Helpline
                  </span>
                  <a
                    href={`tel:${settings?.phone || '1800-123-4567'}`}
                    className="text-sm font-bold text-primary hover:underline"
                  >
                    {settings?.phone || '+91 98765 43210'}
                  </a>
                </div>
              </div>
            </div>

            {/* Email Support */}
            <div className="p-4 rounded-2xl bg-surface-container-low/70 border border-surface-container/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-secondary/15 text-secondary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">mail</span>
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-on-surface-variant block uppercase tracking-wider">
                    Email Support
                  </span>
                  <a
                    href={`mailto:${settings?.email || 'support@bhomjimart.com'}`}
                    className="text-sm font-bold text-primary hover:underline break-all"
                  >
                    {settings?.email || 'support@bhomjimart.com'}
                  </a>
                </div>
              </div>
            </div>

            {/* Operational Hours */}
            <div className="p-4 rounded-2xl bg-surface-container-low/70 border border-surface-container/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">schedule</span>
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-on-surface-variant block uppercase tracking-wider">
                    Operating Hours
                  </span>
                  <span className="text-xs font-bold text-on-surface">
                    {settings?.supportHours || '7:00 AM – 10:00 PM (Daily)'}
                  </span>
                </div>
              </div>
            </div>

            {/* Fulfillment Hub Address */}
            {settings?.address && (
              <div className="p-4 rounded-2xl bg-surface-container-low/70 border border-surface-container/60">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-surface-container-high text-on-surface flex items-center justify-center shrink-0 mt-0.5">
                    <span className="material-symbols-outlined text-[20px]">store</span>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-on-surface-variant block uppercase tracking-wider">
                      Fulfillment Hub
                    </span>
                    <span className="text-xs text-on-surface leading-relaxed block mt-0.5">
                      {settings.address}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
