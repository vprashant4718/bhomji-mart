'use client';

import React from 'react';
import { HeroCarousel } from './HeroCarousel';

// Re-export HeroCarousel as HeroBanner for backwards compatibility
export const HeroBanner: React.FC = () => {
  return <HeroCarousel />;
};

export default HeroBanner;
