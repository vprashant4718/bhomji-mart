'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { Banner } from '../../lib/types';
import { optimizeImageUrl } from '../../lib/image';

interface HeroCarouselProps {
  banners?: Banner[];
}

export const HeroCarousel: React.FC<HeroCarouselProps> = ({ banners = [] }) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartXRef = useRef<number | null>(null);
  const touchEndXRef = useRef<number | null>(null);

  // Filter to active banners only and sort by displayOrder
  const activeBanners = (banners || [])
    .filter((b) => b && b.isActive !== false && b.image)
    .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));

  const totalSlides = activeBanners.length;

  const goToNextSlide = useCallback(() => {
    if (totalSlides <= 1) return;
    setCurrentSlide((prev) => (prev + 1) % totalSlides);
  }, [totalSlides]);

  const goToPrevSlide = useCallback(() => {
    if (totalSlides <= 1) return;
    setCurrentSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
  }, [totalSlides]);

  // Autoplay with pause on hover/touch
  useEffect(() => {
    if (isPaused || totalSlides <= 1) return;
    const timer = setInterval(() => {
      goToNextSlide();
    }, 5000);
    return () => clearInterval(timer);
  }, [isPaused, goToNextSlide, totalSlides]);

  // Reset index if slides change
  useEffect(() => {
    if (currentSlide >= totalSlides && totalSlides > 0) {
      setCurrentSlide(0);
    }
  }, [currentSlide, totalSlides]);

  if (totalSlides === 0) {
    return null;
  }

  // Touch Swipe handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndXRef.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (touchStartXRef.current === null || touchEndXRef.current === null) return;
    const distance = touchStartXRef.current - touchEndXRef.current;
    const minSwipeDistance = 45;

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
      className="w-full py-1.5 sm:py-2 select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      aria-label="Promotional grocery banners"
    >
      <div className="relative w-full aspect-[16/5] rounded-2xl sm:rounded-3xl overflow-hidden shadow-xs border border-surface-container/60 bg-surface-container-low group">
        {/* Banner Slides Track */}
        {activeBanners.map((banner, index) => {
          const isActive = index === currentSlide;
          const destinationLink = banner.link || banner.primaryCtaLink || '/products';

          return (
            <div
              key={banner._id || `banner-${index}`}
              className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                isActive
                  ? 'opacity-100 z-10 pointer-events-auto'
                  : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              <Link
                href={destinationLink}
                className="block w-full h-full relative cursor-pointer"
                title={banner.title || 'Promotional Offer'}
              >
                <img
                  src={optimizeImageUrl(banner.image, 1280, 75)}
                  alt={banner.imageAlt || banner.title || 'Bhomji Mart Promotional Banner'}
                  width={1280}
                  height={400}
                  className="w-full h-full object-cover object-center select-none"
                  loading={index === 0 ? 'eager' : 'lazy'}
                  fetchPriority={index === 0 ? 'high' : 'auto'}
                  decoding={index === 0 ? 'sync' : 'async'}
                  draggable={false}
                />
              </Link>
            </div>
          );
        })}

        {/* Navigation Arrows (Shown only when there are multiple slides) */}
        {totalSlides > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goToPrevSlide();
              }}
              aria-label="Previous promotional banner"
              className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-surface-container-lowest/85 backdrop-blur-md text-on-surface hover:text-primary flex items-center justify-center shadow-md hover:bg-surface-container-lowest transition-all hover:scale-105 border border-surface-container/80 opacity-0 group-hover:opacity-100 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px] sm:text-[22px]">chevron_left</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goToNextSlide();
              }}
              aria-label="Next promotional banner"
              className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-surface-container-lowest/85 backdrop-blur-md text-on-surface hover:text-primary flex items-center justify-center shadow-md hover:bg-surface-container-lowest transition-all hover:scale-105 border border-surface-container/80 opacity-0 group-hover:opacity-100 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px] sm:text-[22px]">chevron_right</span>
            </button>

            {/* Slide Indicators (Pills / Dots) */}
            <div className="absolute bottom-2 sm:bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 bg-surface-container-lowest/80 backdrop-blur-md px-2 py-0.5 rounded-full border border-surface-container/80 shadow-xs">
              {activeBanners.map((_, index) => {
                const isActive = index === currentSlide;
                return (
                  <button
                    key={index}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCurrentSlide(index);
                    }}
                    aria-label={`Go to slide ${index + 1}`}
                    className="p-1.5 flex items-center justify-center cursor-pointer"
                  >
                    <span
                      className={`block transition-all duration-300 rounded-full ${
                        isActive
                          ? 'w-5 sm:w-7 h-1.5 sm:h-2 bg-primary'
                          : 'w-1.5 sm:w-2 h-1.5 sm:h-2 bg-outline/50 hover:bg-outline/80'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </section>
  );
};
