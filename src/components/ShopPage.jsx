import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Search } from 'lucide-react'
import { PRODUCTS, STORE_CATEGORIES } from '../data/storeData'
import { loadProducts } from '../services/storeStorage'
import ProductCard from './ProductCard'
import SeoHead from './common/SeoHead'

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'Newest Arrivals' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'popular', label: 'Popularity' },
]

const PRICE_RANGES = [
  { value: 'all', label: 'All Prices' },
  { value: 'under-400', label: 'Under ₹400' },
  { value: '400-700', label: '₹400 – ₹700' },
  { value: 'above-700', label: 'Above ₹700' },
]

function matchesStreetCategory(product, selectedCat) {
  if (selectedCat === 'All') return true
  if (product.category === selectedCat || product.streetCategory === selectedCat) return true
  if (selectedCat === 'Shirts' && product.category === 'Shirt') return true
  if (selectedCat === 'T-Shirts' && (product.category === 'T-Shirt' || product.streetCategory === 'Oversized T-Shirts')) return true
  if (selectedCat === 'Formal Shirts' && ['premium-plain', 'polo-plain'].includes(product.id)) return true
  if (selectedCat === 'Casual Shirts' && (product.category === 'Shirt' || product.streetCategory === 'Casual Shirts' || product.streetCategory === 'Premium Shirts')) return true
  if (selectedCat === 'Baggy Pants' && (product.id === 'super-baggy' || product.id === 'korean-baggy-pant' || product.streetCategory === 'Korean Baggy Pants')) return true
  if (selectedCat === 'Cargo Pants' && (product.streetCategory === 'Cargo Pants' || product.name.toLowerCase().includes('cargo'))) return true
  if (selectedCat === 'Jeans' && (product.name.toLowerCase().includes('jean') || product.name.toLowerCase().includes('denim') || product.id === 'super-baggy')) return true
  if ((selectedCat === 'Combo Offers' || selectedCat === 'Combos') && product.category === 'Combo') return true
  return false
}

export default function ShopPage({
  products: propProducts,
  orders = [],
  selectedCategory,
  onSelectCategory,
  onSelectProduct,
  onAddToCart,
  wishlist,
  onToggleWishlist,
}) {
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('featured')
  const [priceRange, setPriceRange] = useState('all')
  const [inStockOnly, setInStockOnly] = useState(false)
  const [sortOpen, setSortOpen] = useState(false)
  const sortRef = useRef(null)
  const products = useMemo(
    () =>
      (propProducts && propProducts.length ? propProducts : loadProducts(PRODUCTS)).filter(
        (p) => p.status !== 'inactive'
      ),
    [propProducts]
  )

  const popularityMap = useMemo(() => {
    const counts = new Map()
    for (const o of orders) {
      for (const item of o.items || []) {
        if (item.productId) {
          counts.set(item.productId, (counts.get(item.productId) || 0) + (Number(item.qty) || 1))
        }
      }
    }
    return counts
  }, [orders])

  useEffect(() => {
    function handleOutside(e) {
      if (sortRef.current && !sortRef.current.contains(e.target)) {
        setSortOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const activeSortLabel =
    SORT_OPTIONS.find((opt) => opt.value === sortBy)?.label || 'Featured'

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = products.filter((p) => {
      const catOk = matchesStreetCategory(p, selectedCategory)
      const qOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q)
      const priceOk =
        priceRange === 'all' ||
        (priceRange === 'under-400' && p.price < 400) ||
        (priceRange === '400-700' && p.price >= 400 && p.price <= 700) ||
        (priceRange === 'above-700' && p.price > 700)
      const stockOk = !inStockOnly || (p.stock ?? 20) > 0
      return catOk && qOk && priceOk && stockOk
    })
    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price)
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price)
    if (sortBy === 'newest') {
      return [...list].sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
    }
    if (sortBy === 'popular') {
      return [...list].sort((a, b) => (popularityMap.get(b.id) || 0) - (popularityMap.get(a.id) || 0))
    }
    return list
  }, [products, selectedCategory, search, priceRange, inStockOnly, sortBy, popularityMap])

  return (
    <section className="vip-section">
      <SeoHead
        title={`${selectedCategory === 'All' ? 'Shop All Streetwear' : selectedCategory} | VIP Menswear Chennai`}
        description={`Browse ${selectedCategory === 'All' ? 'shirts, t-shirts, baggy pants, cargos, jeans and combo offers' : selectedCategory} at VIP Menswear, Mylapore, Chennai.`}
        path="/shop"
      />
      <div className="vip-section-head">
        <div>
          <span className="vip-section-kicker">VIP MENSWEAR CATALOG</span>
          <h1 className="vip-section-title">Shop All Streetwear</h1>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              height: 40,
              boxSizing: 'border-box',
              border: '1.5px solid #111111',
              borderRadius: 999,
              padding: '0 14px',
              background: '#FFFFFF',
            }}
          >
            <Search size={15} />
            <input
              type="text"
              placeholder="Search shirts, baggy pants..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                border: 'none',
                outline: 'none',
                fontSize: 13,
                width: 180,
                height: '100%',
                background: 'transparent',
                padding: 0,
              }}
            />
          </div>

          <div ref={sortRef} style={{ position: 'relative' }}>
            <button
              type="button"
              aria-label="Sort products"
              aria-expanded={sortOpen}
              aria-haspopup="listbox"
              onClick={() => setSortOpen((v) => !v)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                height: 40,
                boxSizing: 'border-box',
                border: '1.5px solid #111111',
                borderRadius: 999,
                padding: '0 16px',
                background: '#FFFFFF',
                color: '#111111',
                fontSize: 13,
                fontWeight: 600,
                lineHeight: 1,
                whiteSpace: 'nowrap',
                cursor: 'pointer',
              }}
            >
              <span>{activeSortLabel}</span>
              <ChevronDown
                size={14}
                style={{
                  transform: sortOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.15s ease',
                  flexShrink: 0,
                }}
              />
            </button>

            {sortOpen && (
              <div
                role="listbox"
                aria-label="Sort options"
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  right: 0,
                  minWidth: 190,
                  background: '#FFFFFF',
                  border: '1.5px solid #111111',
                  borderRadius: 12,
                  padding: 6,
                  boxShadow: '0 10px 24px rgba(0,0,0,0.12)',
                  zIndex: 40,
                  display: 'grid',
                  gap: 2,
                }}
              >
                {SORT_OPTIONS.map((opt) => {
                  const selected = opt.value === sortBy
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        setSortBy(opt.value)
                        setSortOpen(false)
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        width: '100%',
                        textAlign: 'left',
                        padding: '8px 10px',
                        borderRadius: 8,
                        border: 'none',
                        background: selected ? '#FFD400' : 'transparent',
                        color: '#111111',
                        fontSize: 13,
                        fontWeight: selected ? 700 : 500,
                        cursor: 'pointer',
                      }}
                    >
                      <span>{opt.label}</span>
                      {selected && <Check size={14} />}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Category Filter Pills + Price & Stock Filters */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          marginBottom: 16,
        }}
      >
        {STORE_CATEGORIES.map((cat) => {
          const active = selectedCategory === cat
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(cat)}
              style={{
                padding: '8px 16px',
                borderRadius: 999,
                border: '1.5px solid #111111',
                background: active ? '#F4D500' : '#FFFFFF',
                color: '#111111',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {cat}
            </button>
          )
        })}
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 10,
          marginBottom: 28,
        }}
      >
        {PRICE_RANGES.map((pr) => (
          <button
            key={pr.value}
            type="button"
            onClick={() => setPriceRange(pr.value)}
            style={{
              padding: '6px 12px',
              borderRadius: 8,
              border: '1px solid #D9D9D9',
              background: priceRange === pr.value ? '#111111' : '#F5F5F5',
              color: priceRange === pr.value ? '#FFFFFF' : '#111111',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {pr.label}
          </button>
        ))}

        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 12,
            fontWeight: 600,
            marginLeft: 'auto',
            cursor: 'pointer',
          }}
        >
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
          />
          In Stock Only
        </label>
      </div>

      {filtered.length === 0 ? (
        <div
          style={{
            padding: 48,
            textAlign: 'center',
            border: '1.5px dashed #D9D9D9',
            borderRadius: 12,
          }}
        >
          <p style={{ margin: '0 0 12px', fontWeight: 600 }}>
            No products matched your filter.
          </p>
          <button
            type="button"
            className="btn-primary-yellow"
            onClick={() => {
              setSearch('')
              onSelectCategory('All')
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="vip-product-grid">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onSelectProduct={onSelectProduct}
              onAddToCart={onAddToCart}
              isWishlisted={wishlist.includes(product.id)}
              onToggleWishlist={onToggleWishlist}
            />
          ))}
        </div>
      )}
    </section>
  )
}
