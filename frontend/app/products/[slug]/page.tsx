import ProductDetailPage from './ProductDetailClient';

export const dynamicParams = false;

export async function generateStaticParams() {
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
    const res = await fetch(`${apiUrl}/products?limit=100`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      const products = data?.data?.products || data?.products;
      if (Array.isArray(products) && products.length > 0) {
        return products.map((p: any) => ({ slug: p.slug }));
      }
    }
  } catch (_err) {
    // Backend offline during build phase
  }

  // Fallback initial routes for pre-rendering
  return [
    { slug: 'amul-taaza-toned-milk-1l' },
    { slug: 'fresh-organic-bananas-1kg' },
    { slug: 'fortune-sunflower-oil-1l' },
    { slug: 'aashirvaad-shudh-chakki-atta-5kg' },
    { slug: 'preview' },
  ];
}

export default function Page() {
  return <ProductDetailPage />;
}
