import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Heart, ShoppingBag, ShieldCheck, Truck } from 'lucide-react'
import { PRODUCTS, SIZES } from '../data/storeData'
import { loadProducts } from '../services/storeStorage'
import ProductCard from './ProductCard'

export default function ProductDetailsPage({
  product,
  products: propProducts,
  onBack,
  onAddToCart,
  onSelectProduct,
  wishlist,
  onToggleWishlist,
}) {
  const [size, setSize] = useState('M')
  const [qty, setQty] = useState(1)
  const colors = product.colors || ['#111111', '#D9D9D9', '#FFD400']
  const [selectedColor, setSelectedColor] = useState(colors[0])
  const isWishlisted = wishlist.includes(product.id)

  useEffect(() => {
    const nextColors = product.colors || ['#111111', '#D9D9D9', '#FFD400']
    setSize('M')
    setQty(1)
    setSelectedColor(nextColors[0])
  }, [product.id, product.colors])

  const related = useMemo(
    () =>
      (propProducts && propProducts.length ? propProducts : loadProducts(PRODUCTS))
        .filter((p) => p.id !== product.id)
        .slice(0, 4),
    [propProducts, product.id]
  )

  return (
    <section className="vip-section">
      <button
        type="button"
        className="btn-outline-black"
        style={{ marginBottom: 24 }}
        onClick={onBack}
      >
        <ArrowLeft size={15} /> Back to Shop
      </button>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 36,
          alignItems: 'start',
        }}
      >
        <div
          style={{
            borderRadius: 16,
            overflow: 'hidden',
            border: '2px solid #111111',
            background: '#F7F7F7',
            aspectRatio: '4 / 5',
          }}
        >
          <img
            src={product.image}
            alt={product.name}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="vip-section-kicker">
              {product.streetCategory || product.category}
            </span>
            {product.badge && (
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '3px 10px',
                  borderRadius: 999,
                  border: '1px solid #111111',
                }}
              >
                {product.badge}
              </span>
            )}
          </div>

          <h1 className="vip-section-title" style={{ fontSize: 40 }}>
            {product.name}
          </h1>

          <div className="vip-product-price-row">
            <span className="vip-price-now" style={{ fontSize: 24 }}>
              {product.priceLabel}
            </span>
            {product.originalPrice && (
              <span className="vip-price-old" style={{ fontSize: 16 }}>
                ₹{product.originalPrice}
              </span>
            )}
          </div>

          <p style={{ color: '#555555', lineHeight: 1.6, margin: 0 }}>
            {product.description}
          </p>

          <div>
            <strong style={{ display: 'block', fontSize: 12, marginBottom: 8 }}>
              COLOUR
            </strong>
            <div style={{ display: 'flex', gap: 10 }}>
              {colors.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Select colour ${hex}`}
                  onClick={() => setSelectedColor(hex)}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    background: hex,
                    border:
                      selectedColor === hex
                        ? '3px solid #FFD400'
                        : '1.5px solid #111111',
                    outline: selectedColor === hex ? '1.5px solid #111111' : 'none',
                  }}
                />
              ))}
            </div>
          </div>

          <div>
            <strong style={{ display: 'block', fontSize: 12, marginBottom: 8 }}>
              SELECT SIZE
            </strong>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {SIZES.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSize(sz)}
                  style={{
                    minWidth: 46,
                    height: 40,
                    borderRadius: 8,
                    border: '1.5px solid #111111',
                    background: size === sz ? '#111111' : '#FFFFFF',
                    color: size === sz ? '#FFFFFF' : '#111111',
                    fontWeight: 700,
                  }}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                border: '1.5px solid #111111',
                borderRadius: 999,
                overflow: 'hidden',
              }}
            >
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                style={{ padding: '10px 14px', border: 0, background: '#FFFFFF', fontWeight: 700 }}
              >
                -
              </button>
              <span style={{ padding: '0 12px', fontWeight: 700 }}>{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => q + 1)}
                style={{ padding: '10px 14px', border: 0, background: '#FFFFFF', fontWeight: 700 }}
              >
                +
              </button>
            </div>

            <button
              type="button"
              className="btn-primary-yellow"
              style={{ flex: 1 }}
              onClick={() => onAddToCart(product, size, qty)}
            >
              <ShoppingBag size={16} /> Add to Cart
            </button>

            <button
              type="button"
              className="vip-icon-btn"
              aria-label="Toggle wishlist"
              onClick={() => onToggleWishlist(product.id)}
            >
              <Heart
                size={18}
                fill={isWishlisted ? '#FFD400' : 'none'}
                stroke="#111111"
              />
            </button>
          </div>

          <div
            style={{
              marginTop: 12,
              padding: 16,
              background: '#F7F7F7',
              borderRadius: 12,
              border: '1px solid #D9D9D9',
              display: 'grid',
              gap: 10,
              fontSize: 13,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldCheck size={16} /> <span>Fabric: {product.quality}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Truck size={16} /> <span>Same-day pickup in Mylapore or fast Chennai delivery</span>
            </div>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 64 }}>
        <h2 className="vip-section-title" style={{ marginBottom: 24 }}>
          You May Also Like
        </h2>
        <div className="vip-product-grid">
          {related.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onSelectProduct={onSelectProduct}
              onAddToCart={onAddToCart}
              isWishlisted={wishlist.includes(p.id)}
              onToggleWishlist={onToggleWishlist}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
