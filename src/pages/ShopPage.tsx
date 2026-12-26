import { useMemo } from 'react';
import { Search, SlidersHorizontal, Tag, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import type { Category, Product } from '../types';

interface ShopPageProps {
  products: Product[];
  categories: Category[];
  loading: boolean;
  dealsOnly?: boolean;
  searchQuery: string;
  selectedCategory: string;
  sortBy: string;
  wishlist: string[];
  onSearchChange: (q: string) => void;
  onCategoryChange: (cat: string) => void;
  onSortChange: (sort: string) => void;
  onToggleWishlist: (productId: string) => void;
  onNavigate: (path: string) => void;
  onAddToCart: (product: Product, colorName: string, colorHex: string, image: string, qty: number) => void;
  onBuyNow: (product: Product, colorName: string, colorHex: string, image: string, qty: number) => void;
}

export function ShopPage({
  products,
  categories,
  loading,
  dealsOnly = false,
  searchQuery,
  selectedCategory,
  sortBy,
  wishlist,
  onSearchChange,
  onCategoryChange,
  onSortChange,
  onToggleWishlist,
  onNavigate,
  onAddToCart,
  onBuyNow,
}: ShopPageProps) {
  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = [...products];
    if (dealsOnly) {
      list = list.filter((p) => p.compareAtPricePkr && p.compareAtPricePkr > p.pricePkr);
    }
    if (selectedCategory && selectedCategory !== 'all') {
      list = list.filter((p) => p.category.toLowerCase() === selectedCategory.toLowerCase());
    }
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q),
      );
    }
    switch (sortBy) {
      case 'price-asc':
        list.sort((a, b) => a.pricePkr - b.pricePkr);
        break;
      case 'price-desc':
        list.sort((a, b) => b.pricePkr - a.pricePkr);
        break;
      case 'rating':
        list.sort((a, b) => b.rating - a.rating);
        break;
      case 'best-sellers':
        list.sort((a, b) => Number(b.bestSeller) - Number(a.bestSeller));
        break;
      case 'newest':
        list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        break;
      default:
        list.sort((a, b) => Number(b.featured) - Number(a.featured) || Number(b.bestSeller) - Number(a.bestSeller));
    }
    return list;
  }, [products, dealsOnly, selectedCategory, searchQuery, sortBy]);

  const activeCategoryObj = categories.find((c) => c.id === selectedCategory);

  return (
    <main className="bg-[#F5F6F8] min-h-[70vh]">
      {/* Dark Page Banner */}
      <div className="zyvora-hero-bg text-white">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#FF7919] inline-flex items-center gap-1.5">
              {dealsOnly && <Tag className="w-3.5 h-3.5" />}
              <span>{dealsOnly ? 'Special Discounts' : 'ZYVORA Catalog'}</span>
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white">
              {dealsOnly
                ? 'Special Deals'
                : activeCategoryObj
                  ? activeCategoryObj.name
                  : 'All Products'}
            </h1>
            {activeCategoryObj?.description && !dealsOnly && (
              <p className="text-sm text-[#C6CDD9] max-w-xl">{activeCategoryObj.description}</p>
            )}
          </div>
          <p className="text-sm text-[#A5AEBD] tabular-nums">
            Showing <span className="text-white font-semibold">{filtered.length}</span> product{filtered.length === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Filter & Search Toolbar */}
        <div className="bg-white border border-[#E6E8EE] rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onCategoryChange('all')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                selectedCategory === 'all'
                  ? 'bg-[#0B0E14] text-white'
                  : 'bg-[#F5F6F8] text-[#454E5E] hover:bg-[#FFF1E6] hover:text-[#FF7919]'
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onCategoryChange(cat.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  selectedCategory === cat.id
                    ? 'bg-[#FF7919] text-white'
                    : 'bg-[#F5F6F8] text-[#454E5E] hover:bg-[#FFF1E6] hover:text-[#FF7919]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1 sm:w-60">
              <Search className="w-4 h-4 text-[#8E98A8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search products..."
                className="w-full pl-9 pr-8 py-2 rounded-xl bg-[#F5F6F8] border border-transparent focus:border-[#FF7919] focus:bg-white text-sm focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8E98A8] hover:text-[#0B0E14] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="inline-flex items-center gap-2 bg-[#F5F6F8] rounded-xl px-3 py-2">
              <SlidersHorizontal className="w-4 h-4 text-[#FF7919] shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value)}
                aria-label="Sort products"
                className="bg-transparent text-xs font-semibold text-[#0B0E14] focus:outline-none cursor-pointer"
              >
                <option value="featured">Featured</option>
                <option value="best-sellers">Best Sellers</option>
                <option value="newest">Newest Arrivals</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Top Rated</option>
              </select>
            </div>
          </div>
        </div>

        {/* Product Grid: 6 columns desktop, 3 tablet, 2 mobile */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="h-72 rounded-xl bg-white animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-[#E6E8EE] rounded-2xl p-14 text-center space-y-3">
            <h2 className="font-display text-lg font-bold text-[#0B0E14]">No matching products found</h2>
            <p className="text-sm text-[#5B6472]">Try clearing your search or switching category filters.</p>
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onCategoryChange('all');
                if (dealsOnly) onNavigate('/shop');
              }}
              className="mt-2 px-5 py-2.5 rounded-full bg-[#FF7919] hover:bg-[#E5660D] text-white text-sm font-semibold cursor-pointer"
            >
              View All Products
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {filtered.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                compact
                wishlisted={wishlist.includes(product.id)}
                onToggleWishlist={onToggleWishlist}
                onNavigate={onNavigate}
                onAddToCart={onAddToCart}
                onBuyNow={onBuyNow}
              />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
