'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { Banner } from '../../lib/types';

interface HeroCarouselProps {
  banners?: Banner[];
}

interface Slide {
  id: string;
  badgeIcon: string;
  badgeText: string;
  title: string;
  titleHighlight: string;
  subtitle: string;
  primaryCtaText: string;
  primaryCtaLink: string;
  secondaryCtaText: string;
  secondaryCtaLink: string;
  image: string;
  imageAlt: string;
  pills: { icon: string; text: string }[];
  bgGradient: string;
  floatingBadge: {
    icon: string;
    title: string;
    subtitle: string;
    status: string;
  };
}

const CAROUSEL_SLIDES: Slide[] = [
  {
    id: 'slide-1',
    badgeIcon: 'eco',
    badgeText: '100% Certified Organic & Local Growers',
    title: 'Fresh groceries.',
    titleHighlight: 'Delivered in 15 minutes.',
    subtitle:
      'Handpicked at sunrise from regional certified organic growers right to your doorstep. Crisp greens, juicy fruits, and daily kitchen staples.',
    primaryCtaText: 'Shop Fresh Produce',
    primaryCtaLink: '/products?category=fruits-vegetables',
    secondaryCtaText: 'Browse Today’s Deals',
    secondaryCtaLink: '/products?isPopular=true',
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=1000&auto=format&fit=crop&q=80',
    imageAlt: 'Farm fresh produce composition',
    pills: [
      { icon: 'electric_bolt', text: 'Guaranteed 15-Min Local Dispatch' },
      { icon: 'verified_user', text: 'Zero Harmful Pesticides' },
      { icon: 'restart_alt', text: 'Instant Replacement Guarantee' },
    ],
    bgGradient: 'from-primary-container via-primary to-emerald-950',
    floatingBadge: {
      icon: 'local_shipping',
      title: 'Express Local Hub',
      subtitle: 'Live cold-chain dispatching',
      status: 'Ready',
    },
  },
  {
    id: 'slide-2',
    badgeIcon: 'egg_alt',
    badgeText: 'Pure A2 Cow Milk & Sunrise Bakery',
    title: 'Farm dairy & breads.',
    titleHighlight: 'Pure, fresh & unadulterated.',
    subtitle:
      'Pure Desi Cow Milk, golden Bilona Ghee, fresh soft malai paneer, artisanal sandwich breads, and country eggs delivered every morning.',
    primaryCtaText: 'Explore Dairy & Bread',
    primaryCtaLink: '/products?category=dairy-bread-eggs',
    secondaryCtaText: 'Morning Essentials',
    secondaryCtaLink: '/products?category=dairy-bread-eggs',
    image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=1000&auto=format&fit=crop&q=80',
    imageAlt: 'Fresh milk and artisanal bakery products',
    pills: [
      { icon: 'ac_unit', text: '100% Chilled Cold Chain' },
      { icon: 'wb_sunny', text: 'Morning 7 AM Delivery' },
      { icon: 'health_and_safety', text: 'Lab Tested For Purity' },
    ],
    bgGradient: 'from-emerald-900 via-primary to-primary-container',
    floatingBadge: {
      icon: 'local_cafe',
      title: 'Daily Morning Harvest',
      subtitle: 'Pasteurized & cold-packed',
      status: 'In Stock',
    },
  },
  {
    id: 'slide-3',
    badgeIcon: 'grain',
    badgeText: 'Pantry Super Savings • Up to 25% OFF',
    title: 'Atta, rice & dals.',
    titleHighlight: 'Wholesale prices for your kitchen.',
    subtitle:
      'Chakki-fresh whole wheat flour, aged fragrant Basmati rice, unpolished high-protein pulses, and cold-pressed cooking oils for healthy everyday cooking.',
    primaryCtaText: 'Stock Your Pantry',
    primaryCtaLink: '/products?category=atta-rice-dals',
    secondaryCtaText: 'View Staples & Oils',
    secondaryCtaLink: '/products?category=oils-masalas',
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=1000&auto=format&fit=crop&q=80',
    imageAlt: 'High quality grains and pulses staples',
    pills: [
      { icon: 'nature', text: '100% Unpolished Nutrition' },
      { icon: 'scale', text: 'Full Net Weight Verified' },
      { icon: 'savings', text: 'Everyday Super Saver Prices' },
    ],
    bgGradient: 'from-primary via-emerald-950 to-primary-container',
    floatingBadge: {
      icon: 'inventory_2',
      title: 'Bulk Pantry Combos',
      subtitle: 'Extra 5% off on 5kg+ packs',
      status: 'Active',
    },
  },
  {
    id: 'slide-4',
    badgeIcon: 'cookie',
    badgeText: 'Crunchy Munchies & Chilled Refreshments',
    title: 'Snacks & drinks.',
    titleHighlight: 'Instant cravings, right on time.',
    subtitle:
      'Roasted nuts, artisanal namkeens, premium biscuits, chocolates, and cold beverages delivered chilled to your doorstep before the movie starts.',
    primaryCtaText: 'Order Snacks & Drinks',
    primaryCtaLink: '/products?category=snacks-munchies',
    secondaryCtaText: 'Chilled Juices',
    secondaryCtaLink: '/products?category=beverages',
    image: 'https://images.unsplash.com/photo-1621996346565-e3d5d6281699?w=1000&auto=format&fit=crop&q=80',
    imageAlt: 'Variety of crispy snacks and refreshing drinks',
    pills: [
      { icon: 'schedule', text: 'Open Daily Till 10:00 PM' },
      { icon: 'celebration', text: 'Party & Weekend Combos' },
      { icon: 'icecream', text: 'Delivered Chilled & Crispy' },
    ],
    bgGradient: 'from-emerald-950 via-primary-container to-primary',
    floatingBadge: {
      icon: 'sports_bar',
      title: 'Cold Chilled Delivery',
      subtitle: 'Insulated cooler bags',
      status: 'Chilled',
    },
  },
];

export const HeroCarousel: React.FC<HeroCarouselProps> = ({ banners }) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartXRef = useRef<number | null>(null);
  const touchEndXRef = useRef<number | null>(null);

  const slides: Slide[] = useMemo(() => {
    if (banners && banners.length > 0) {
      return banners.map((b, i) => {
        const parts = b.title.split('.');
        const title = parts[0] ? `${parts[0]}.` : b.title;
        const titleHighlight = parts.slice(1).join('.').trim() || '';

        return {
          id: b._id || `banner-${i}`,
          badgeIcon: b.badgeIcon || 'local_offer',
          badgeText: b.badgeText || 'Special Offer',
          title: title,
          titleHighlight: titleHighlight,
          subtitle: b.subtitle || '',
          primaryCtaText: b.primaryCtaText || 'Shop Now',
          primaryCtaLink: b.primaryCtaLink || '/products',
          secondaryCtaText: b.secondaryCtaText || '',
          secondaryCtaLink: b.secondaryCtaLink || '',
          image: b.image,
          imageAlt: b.imageAlt || b.title,
          pills: [
            { icon: 'verified', text: '100% Quality Assurance' },
            { icon: 'local_shipping', text: 'Express Delivery' },
            { icon: 'savings', text: 'Super Saver Pricing' },
          ],
          bgGradient: b.bgGradient || 'from-primary-container via-primary to-emerald-950',
          floatingBadge: {
            icon: 'local_offer',
            title: 'Featured Deal',
            subtitle: 'Live On Bhomji Mart',
            status: 'Active',
          },
        };
      });
    }
    return CAROUSEL_SLIDES;
  }, [banners]);

  const totalSlides = slides.length;

  const goToNextSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev + 1) % totalSlides);
  }, [totalSlides]);

  const goToPrevSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
  }, [totalSlides]);

  // Autoplay with pause on hover
  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      goToNextSlide();
    }, 5500);
    return () => clearInterval(timer);
  }, [isPaused, goToNextSlide]);

  // Touch Swipe handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndXRef.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartXRef.current || !touchEndXRef.current) return;
    const distance = touchStartXRef.current - touchEndXRef.current;
    const minSwipeDistance = 50;

    if (distance > minSwipeDistance) {
      goToNextSlide();
    } else if (distance < -minSwipeDistance) {
      goToPrevSlide();
    }

    touchStartXRef.current = null;
    touchEndXRef.current = null;
  };

  return (
    <section
      className="w-full py-space-sm sm:py-space-md lg:py-space-md select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      aria-label="Promotional grocery carousel"
    >
      <div className="relative overflow-hidden rounded-3xl bg-surface-container-low shadow-sm border border-surface-container/70 group">
        {/* Slides Track */}
        <div className="relative min-h-[260px] sm:min-h-[360px] lg:min-h-[410px]">
          {slides.map((slide, index) => {
            const isActive = index === currentSlide;
            return (
              <div
                key={slide.id}
                className={`absolute inset-0 transition-all duration-700 ease-out ${
                  isActive
                    ? 'opacity-100 z-10 translate-x-0 pointer-events-auto'
                    : 'opacity-0 z-0 translate-x-4 pointer-events-none'
                }`}
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 items-center h-full min-h-[260px] sm:min-h-[360px] lg:min-h-[410px]">
                  {/* Left Column Content */}
                  <div className="lg:col-span-7 p-4 sm:p-space-lg lg:p-space-xl flex flex-col items-start z-10">
                    {/* Category / Offer Tag */}
                    <div className="inline-flex items-center gap-1.5 bg-surface-container-lowest/90 backdrop-blur-xs px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full shadow-xs mb-2 sm:mb-space-sm border border-surface-container">
                      <span className="material-symbols-outlined text-secondary text-[16px] sm:text-[18px]">
                        {slide.badgeIcon}
                      </span>
                      <span className="font-label-sm text-[10px] sm:text-xs text-on-surface uppercase tracking-wider font-extrabold">
                        {slide.badgeText}
                      </span>
                    </div>

                    {/* Headline */}
                    <h1 className="font-headline text-xl sm:text-3xl lg:text-5xl text-primary font-black tracking-tight mb-1.5 sm:mb-3 leading-[1.2]">
                      {slide.title}
                      <br className="hidden sm:inline" />
                      <span className="text-secondary block sm:inline sm:ml-2">
                        {slide.titleHighlight}
                      </span>
                    </h1>

                    {/* Subtitle */}
                    <p className="font-body text-xs sm:text-sm lg:text-base text-on-surface-variant max-w-xl mb-3 sm:mb-5 line-clamp-2 sm:line-clamp-3 leading-relaxed">
                      {slide.subtitle}
                    </p>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
                      <Link
                        href={slide.primaryCtaLink}
                        className="inline-flex items-center justify-center gap-1.5 bg-primary hover:bg-primary-container text-on-primary font-bold text-xs sm:text-sm px-4 sm:px-6 py-2 sm:py-3 rounded-xl sm:rounded-2xl shadow-sm transition-all active:scale-[0.98]"
                      >
                        <span>{slide.primaryCtaText}</span>
                        <span className="material-symbols-outlined text-[16px] sm:text-[18px]">arrow_forward</span>
                      </Link>
                      <Link
                        href={slide.secondaryCtaLink}
                        className="inline-flex items-center justify-center gap-1 bg-surface-container-lowest text-primary hover:bg-surface-container font-bold text-xs sm:text-sm px-3 sm:px-5 py-2 sm:py-3 rounded-xl sm:rounded-2xl shadow-2xs transition-all border border-surface-container"
                      >
                        <span className="material-symbols-outlined text-secondary text-[16px] sm:text-[18px]">
                          local_offer
                        </span>
                        <span>{slide.secondaryCtaText}</span>
                      </Link>
                    </div>

                    {/* Trust Badges */}
                    <div className="mt-3 sm:mt-5 pt-2 sm:pt-3 flex flex-wrap items-center gap-y-1.5 gap-x-3 sm:gap-x-6 text-on-surface-variant font-medium text-[10px] sm:text-xs border-t border-surface-container/70 w-full">
                      {slide.pills.slice(0, 3).map((pill, pIdx) => (
                        <div key={pIdx} className="flex items-center gap-1">
                          <span className="material-symbols-outlined text-secondary text-[14px] sm:text-[18px]">
                            {pill.icon}
                          </span>
                          <span>{pill.text}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right Column Image Mosaic (shown on tablet and desktop) */}
                  <div className="hidden lg:flex lg:col-span-5 relative h-full min-h-[300px] lg:min-h-[410px] p-space-sm sm:p-space-md items-center justify-center overflow-hidden">
                    <div className="relative w-full h-full rounded-2xl overflow-hidden shadow-sm">
                      <img
                        className="w-full h-full object-cover object-center transform hover:scale-105 transition-transform duration-700"
                        alt={slide.imageAlt}
                        src={slide.image}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-primary/70 via-transparent to-transparent" />

                      {/* Floating Dispatch Card */}
                      <div className="absolute bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4 bg-surface-container-lowest/95 backdrop-blur-md p-2.5 sm:p-3 rounded-2xl shadow-lg flex items-center justify-between border border-surface-container">
                        <div className="flex items-center gap-2 sm:gap-3">
                          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-secondary-container/40 flex items-center justify-center text-secondary">
                            <span className="material-symbols-outlined text-[20px] sm:text-[22px]">
                              {slide.floatingBadge.icon}
                            </span>
                          </div>
                          <div className="flex flex-col text-left">
                            <span className="font-bold text-xs sm:text-sm text-on-surface">
                              {slide.floatingBadge.title}
                            </span>
                            <span className="text-[11px] sm:text-xs text-on-surface-variant">
                              {slide.floatingBadge.subtitle}
                            </span>
                          </div>
                        </div>
                        <span className="bg-secondary text-on-secondary text-[10px] sm:text-xs px-2.5 py-1 rounded-full font-bold">
                          {slide.floatingBadge.status}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Carousel Navigation Arrows (Desktop / Hover) */}
        <button
          type="button"
          onClick={goToPrevSlide}
          aria-label="Previous slide"
          className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-surface-container-lowest/80 backdrop-blur-md text-primary flex items-center justify-center shadow-md hover:bg-surface-container-lowest transition-all hover:scale-105 border border-surface-container opacity-0 group-hover:opacity-100 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[22px]">chevron_left</span>
        </button>

        <button
          type="button"
          onClick={goToNextSlide}
          aria-label="Next slide"
          className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-surface-container-lowest/80 backdrop-blur-md text-primary flex items-center justify-center shadow-md hover:bg-surface-container-lowest transition-all hover:scale-105 border border-surface-container opacity-0 group-hover:opacity-100 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[22px]">chevron_right</span>
        </button>

        {/* Carousel Slide Indicators (Dots / Active Pill) */}
        <div className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 sm:gap-2 bg-surface-container-lowest/70 backdrop-blur-md px-3 py-1.5 rounded-full border border-surface-container shadow-xs">
          {slides.map((_, index) => {
            const isActive = index === currentSlide;
            return (
              <button
                key={index}
                type="button"
                onClick={() => setCurrentSlide(index)}
                aria-label={`Jump to slide ${index + 1}`}
                className={`transition-all duration-300 rounded-full cursor-pointer ${
                  isActive
                    ? 'w-6 sm:w-8 h-2 bg-primary'
                    : 'w-2 h-2 bg-outline/40 hover:bg-outline/70'
                }`}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
};
