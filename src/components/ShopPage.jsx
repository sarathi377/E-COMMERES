import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Search } from 'lucide-react'
import { PRODUCTS, STREETWEAR_CATEGORIES } from '../data/storeData'
import { loadProducts } from '../services/storeStorage'
import ProductCard from './ProductCard'

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
]

function matchesStreetCategory(product, selectedCat) {
  if (selectedCat === 'All') return true
  if (product.streetCategory === selectedCat) return true
  if (selectedCat === 'Baggy Pants' && product.id === 'super-baggy') return true
  if (selectedCat === 'Oversized T-Shirts' && product.category === 'T-Shirt') return true
  if (
    selectedCat === 'Casual Shirts' &&
    ['imp-baggy-shirt', 'imp-flannels', 'polo-plain'].includes(product.id)
  ) {
    return true
  }
  if (
    selectedCat === 'Premium Shirts' &&
    ['imp-star-shirt', 'premium-plain', 'embroidery-shirt', 'premium-printed'].includes(product.id)
  ) {
    return true
  }
  if (selectedCat === 'Combos' && product.category === 'Combo') return true
  return false
}

export default function ShopPage({
  products: propProducts,
  selectedCategory,
  onSelectCategory,
  onSelectProduct,
  onAddToCart,
  wishlist,
  onToggleWishlist,
}) {
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('featured')
  const [sortOpen, setSortOpen] = useState(false)
  const sortRef = useRef(null)
  const products = useMemo(
    () => (propProducts && propProducts.length ? propProducts : loadProducts(PRODUCTS)),
    [propProducts]
  )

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
        p.description.toLowerCase().includes(q)
      return catOk && qOk
    })
    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price)
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price)
    return list
  }, [products, selectedCategory, search, sortBy])

  return (
    <section className="vip-section">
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

      {/* Category Filter Pills */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          marginBottom: 28,
        }}
      >
        {STREETWEAR_CATEGORIES.map((cat) => {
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
                background: active ? '#FFD400' : '#FFFFFF',
                color: '#111111',
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              {cat}
            </button>
          )
        })}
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
