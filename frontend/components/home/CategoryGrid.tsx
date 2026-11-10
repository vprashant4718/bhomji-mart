'use client';

import React from 'react';
import Link from 'next/link';
import { Category } from '../../lib/types';

interface CategoryGridProps {
  categories: Category[];
}

const DEFAULT_CATEGORIES = [
  {
    name: 'Fruits & Veg',
    slug: 'fresh-vegetables',
    count: '140+ Items',
    img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDCMDyaWrv1HjfpJKHM--rMAf5Ld1_qM3lIxGC3atYZ5Pw6GAbsqEzdzzI-fuzN4aKx3mq9PNqFAzywRhNz-Ipd_YncfvXhEDhIJrGvSMvvrAwIYpjVYUi5njFZEiJzxDWbYIl96uSZ1rnxWBtMgg-Iect5zGUlg7mtZA0JjDpZYNcRBh_GIF4PnMm5lwdUmuHInXCXs1AxaqXFQFgy_Z2EAiP4jCq8P7GOwF5C4iaU523ntjetuv8H',
  },
  {
    name: 'Dairy & Bakery',
    slug: 'dairy-and-eggs',
    count: '85+ Items',
    img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA2Fd4DxDdo2SO5vUfG4iWxFq8_lQV1xci8OdN6eyNypuPInYSFFYZglmhtZa53qPo2wBa-1pyFysWUAT8JyEdL6faBgOdy4Xh73ACbDZIhPsovHnTQ4Li0vA1t4tFw1HX2-K8X8JJGeH3OZ9FleIPbSczgGrKzH20zpVA-pv9R9aJYal9oAyjmWNFnIk8196M2TGf-zWCvjNaL_B3CjMRlMa-siP12wBheYmYWT-s1ec6LvtxppPMw',
  },
  {
    name: 'Atta & Rice',
    slug: 'atta-and-rice',
    count: '60+ Items',
    img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCeskp7P0nYiiDwr_Z7_KFZHBwsnmSBJQ2MQ_5sU9LINS7YLLzabwDVQeUjX4W4r6Bnm12j5WPXUQey-6ikHMQ4EDSZT6Ivy209wzqQQZoeb8-vwyQv0GoR_VswYBwdwGapB1RXQv2UkM_71n9UD2yrfgFgfTTqsODvS5JiKCQV8sS4NGOGLxEkModsib8XAoXoxzk6QYtvfTzHtr3BhBbGiJyt2Ft1X1LslR-ujnnB1ARtnRt5b6f-',
  },
  {
    name: 'Dal & Pulses',
    slug: 'dal-and-pulses',
    count: '48+ Items',
    img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBBQnqQ0FVvOKXLOKS49D3FB-yH5S5oNn1z2ncdkTY-ibG6wMREmjg3KnuvIMjv_G-QEXn_nWjzCVtGHQO8ve6VhojpXBAPEhHS1MVcnAiNHSdU0XJjY-hoM04d054qa2ku_0RnNslRQQgLWdTiN1BkBOc-QH0KI6RWn1VQTXtCvDxqJuIP0iGBUAXQPd2W7ualyqTUsM7GSbWOjsLmXkcsc_HALA23u6_GwuyON6i--z0JKa3_JvbN',
  },
  {
    name: 'Oil & Ghee',
    slug: 'oil-and-ghee',
    count: '34+ Items',
    img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuD9rZpUYZgyGurYls7IMYOEZP6gvoz3SyejaE8F8fEw6qWUEqUGbdGoPAuGLNL11iQjYKHT7tK9q44F6kQIaq7VXvEadwIb2SkY_cdJjuYW3hHGRKJ2ogaFnsL0FeT0VWyiRZftDG12U6NqmPBID4_76N4bfHHnrshVlsffZXTOjZU5tr1mqQs3UqrVZcD4KOFzMjPL5o34bOaJ1tNOdyGzs6NCiHrAL5a3kC7WsB2Q9Vb5aGDltkGk',
  },
  {
    name: 'Snacks',
    slug: 'snacks',
    count: '72+ Items',
    img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBD8DE0q6Ug7pc28qZ71KkjMdaxq-DtVjeO6QSEAMC1zDWUGjt-SV5OfXHeb4HCPhjLrcCSFtiX9fpZkIssPZjisVC2E15ML9f4QpV2mJyIf448wNK_BotNA5RO8-fXVcPSFVNv06ovkW7qJHhKnyLMG7pDDK4dqIyJ7CwQv1swBGmWREvY2p4e4R3O99a7uadYMpStnkbr1jI9J2NFXoA941-SImR7FxV024lLmxkVBacq_93FZuJT',
  },
  {
    name: 'Beverages',
    slug: 'beverages',
    count: '50+ Items',
    img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuD2kDkMb2CwbllyczdNS6sLhSlaVEw3sUY0sASp7N6K7gkrYSUf6KnML-4WOBh8lO_oW79kAJIU2Uawz05D8nkfGp7R7QiQsA-0JC9_mcoJUfkdkGAnUA1X1gwKxAR7AbjmB4dcVTN2MvjG30uPO217d3vvJ1uG0jgL2v19hHBIKtPFI7D9mZ8_oz3wZSA-qKK8EB6hEh-6m6dJsM967qCPpO5tr1QnPFEKDAM3uMx4hOXtU2Aw40jq',
  },
  {
    name: 'Personal Care',
    slug: 'personal-care',
    count: '42+ Items',
    img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCckj2kUCbrTK7Yz52r3BHJcY99UvMmn5ruOuXID00x0tdekX80mXceR4Sdy8zUtKnCtImO85Je3hiJIdD0MjJfPmBOTl3hjzTZ37sfbqziCgUltFrOHl3eaRxMHAbcfAi_hsl1sWYhCCr_6bUiJf9INbLJLmbyLpBl6wadojbHDgbRi7kkRuihjpYh2nx8uANOosV7m5t2S6X4uayqlVGM8-UNXZeq4BXNCwAmkIB0bqPQnofhNxrn',
  },
  {
    name: 'Household',
    slug: 'household',
    count: '38+ Items',
    img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCSmI5DaKjLTyWvUkQTNLFnpzZOr8UJPprnF3qn5ZyrgZu7HM4BxQfLVRbqsFSy6F8DRkHuuTPkmXzQMbUc7CoOpMa-9ZBM7pq5I3KeOuaffHCsdUhy7Lh9e9CuYHyAqHcTFIB8IL76CGXZ_dShHUVtwgKXc6oO3CNVSgVxl6nQ8AzMMxWvMcpvUX-aNwTOiaC5e9I7CyzVuyTBsia-rqv0JefT9MJ5RqeI7j9f12amtZK6q4-rcI5u',
  },
];

export const CategoryGrid: React.FC<CategoryGridProps> = ({ categories }) => {
  const displayList = categories && categories.length > 0
    ? categories.map((cat) => ({
        name: cat.name,
        slug: cat.slug,
        count: cat.productCount !== undefined ? `${cat.productCount}+ Items` : 'Explore Aisle',
        img: cat.image || 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=200',
      }))
    : [
        { name: 'Atta, Rice & Dals', slug: 'atta-rice-dals', count: '50+ Items', img: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=200' },
        { name: 'Dairy, Bread & Eggs', slug: 'dairy-bread-eggs', count: '40+ Items', img: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=200' },
        { name: 'Fresh Fruits & Veg', slug: 'fruits-vegetables', count: '60+ Items', img: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=200' },
        { name: 'Oils & Masalas', slug: 'oils-masalas', count: '30+ Items', img: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=200' },
        { name: 'Snacks & Munchies', slug: 'snacks-munchies', count: '45+ Items', img: 'https://images.unsplash.com/photo-1621996346565-e3d5d6281699?w=200' },
        { name: 'Beverages', slug: 'beverages', count: '35+ Items', img: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=200' },
        { name: 'Instant Food', slug: 'instant-food', count: '25+ Items', img: 'https://images.unsplash.com/photo-1612927601601-6638404737ce?w=200' },
        { name: 'Household Care', slug: 'household-care', count: '30+ Items', img: 'https://images.unsplash.com/photo-1583947215259-38e31be8751f?w=200' },
      ];

  return (
    <section className="w-full py-4 sm:py-space-lg">
      <div className="flex items-center justify-between gap-space-sm mb-3 sm:mb-space-md">
        <div>
          <div className="flex items-center gap-space-xs font-label-sm text-[10px] sm:text-xs text-secondary uppercase tracking-widest font-bold">
            <span>Aisle Directory</span>
          </div>
          <h2 className="font-headline text-lg sm:text-2xl lg:text-headline-lg text-on-surface tracking-tight font-extrabold">
            Shop by Category
          </h2>
        </div>
        <Link
          href="/products"
          className="inline-flex items-center gap-1 font-label-md text-xs sm:text-sm text-secondary hover:text-primary transition-colors font-bold group"
        >
          <span>All Aisles</span>
          <span className="material-symbols-outlined text-[16px] sm:text-[18px] group-hover:translate-x-0.5 transition-transform">
            arrow_forward
          </span>
        </Link>
      </div>

      {/* Category Grid - 4 columns on mobile, 4 on sm, 8 on lg */}
      <div className="grid grid-cols-4 sm:grid-cols-4 lg:grid-cols-8 gap-2 sm:gap-space-sm">
        {displayList.map((cat) => (
          <Link
            key={cat.slug}
            href={`/products?category=${cat.slug}`}
            className="group flex flex-col items-center text-center p-2 sm:p-3 rounded-xl sm:rounded-2xl bg-surface-container-lowest hover:bg-surface-container-low transition-all duration-200 shadow-2xs hover:shadow-md border border-surface-container/60 hover:border-primary/40"
          >
            <div className="w-13 h-13 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl bg-surface-container-low group-hover:bg-surface-container-lowest flex items-center justify-center overflow-hidden mb-1.5 shadow-inner p-1">
              <img
                src={cat.img}
                alt={cat.name}
                className="w-full h-full object-cover rounded-lg sm:rounded-xl group-hover:scale-110 transition-transform"
                loading="lazy"
              />
            </div>
            <span className="font-label-md text-[11px] sm:text-xs text-on-surface font-bold group-hover:text-primary line-clamp-1 leading-tight">
              {cat.name}
            </span>
            <span className="font-body-sm text-[9px] sm:text-[11px] text-on-surface-variant mt-0.5 hidden sm:block">
              {cat.count}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
};
