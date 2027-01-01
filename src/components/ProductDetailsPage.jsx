import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Heart, MessageCircle, ShoppingBag, ShieldCheck, Truck } from 'lucide-react'
import { PRODUCTS, SIZES } from '../data/storeData'
import { buildWhatsAppProductUrl, loadProducts } from '../services/storeStorage'
import ProductCard from './ProductCard'
import SeoHead from './common/SeoHead'

export default function ProductDetailsPage({
  product,
  products: propProducts,
  onBack,
  onAddToCart,
  onSelectProduct,
  wishlist,
  onToggleWishlist,
}) {
  const availableSizes = Array.isArray(product.sizes) && product.sizes.length ? product.sizes : SIZES
  const [size, setSize] = useState(availableSizes[0] || 'M')
  const [qty, setQty] = useState(1)
  const colors = product.colors || ['#111111', '#D9D9D9', '#F4D500']
  const [selectedColor, setSelectedColor] = useState(colors[0])
  const gallery = useMemo(
    () => (Array.isArray(product.images) && product.images.length ? product.images : [product.image]).filter(Boolean),
    [product.images, product.image]
  )
  const [activeImage, setActiveImage] = useState(gallery[0] || product.image)
  const isWishlisted = wishlist.includes(product.id)
  const stockCount = product.stock ?? 20
  const isOutOfStock = stockCount <= 0

  useEffect(() => {
    const nextColors = product.colors || ['#111111', '#D9D9D9', '#F4D500']
    const nextSizes = Array.isArray(product.sizes) && product.sizes.length ? product.sizes : SIZES
    setSize(nextSizes[0] || 'M')
    setQty(1)
    setSelectedColor(nextColors[0])
    setActiveImage(gallery[0] || product.image)
  }, [product.id, product.colors, product.sizes, product.image, gallery])

  const discountPct =
    product.discountPercentage ||
    (product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0)

  const productSchema = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      image: gallery,
      description: product.description,
      sku: product.sku || product.id,
      brand: { '@type': 'Brand', name: 'VIP Menswear' },
      offers: {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: product.price,
        availability: isOutOfStock ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
      },
    }),
    [product, gallery, isOutOfStock]
  )

  const related = useMemo(
    () =>
      (propProducts && propProducts.length ? propProducts : loadProducts(PRODUCTS))
        .filter((p) => p.id !== product.id && p.status !== 'inactive')
        .slice(0, 4),
    [propProducts, product.id]
  )

  return (
    <section className="vip-section">
      <SeoHead
        title={`${product.name} (${product.priceLabel}) | VIP Menswear Chennai`}
        description={product.description || `Buy ${product.name} at VIP Menswear, Mylapore, Chennai.`}
        path={`/product/${product.id}`}
        image={activeImage}
        structuredData={productSchema}
      />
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
        <div style={{ display: 'grid', gap: 12 }}>
          <div
            style={{
              borderRadius: 16,
              overflow: 'hidden',
              border: '2px solid #111111',
              background: '#F5F5F5',
              aspectRatio: '4 / 5',
            }}
          >
            <img
              src={activeImage}
              alt={product.name}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
          {gallery.length > 1 && (
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {gallery.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImage(imgUrl)}
                  style={{
                    width: 68,
                    height: 82,
                    padding: 0,
                    borderRadius: 10,
                    overflow: 'hidden',
                    border: activeImage === imgUrl ? '2.5px solid #111111' : '1px solid #D9D9D9',
                    cursor: 'pointer',
                  }}
                >
                  <img
                    src={imgUrl}
                    alt={`${product.name} view ${idx + 1}`}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </button>
              ))}
            </div>
          )}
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
            {discountPct > 0 && (
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  padding: '3px 8px',
                  borderRadius: 6,
                  background: '#F4D500',
                  color: '#111111',
                }}
              >
                {discountPct}% OFF
              </span>
            )}
          </div>

          <div style={{ fontSize: 12, fontWeight: 700, color: isOutOfStock ? '#c62828' : '#1b5e20' }}>
            {isOutOfStock
              ? 'Out of Stock — Enquire on WhatsApp for restock'
              : stockCount <= 5
                ? `Only ${stockCount} left in stock`
                : `In Stock (${stockCount} available)`}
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
              {availableSizes.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => setSize(sz)}
                  style={{
                    minWidth: 46,
                    height: 40,
                    borderRadius: 8,
                    border: '1.5px solid #111111',
                    background: size === sz ? '#111111' : '#FFFFFF',
                    color: size === sz ? '#FFFFFF' : '#111111',
                    fontWeight: 700,
                    opacity: isOutOfStock ? 0.5 : 1,
                    cursor: isOutOfStock ? 'not-allowed' : 'pointer',
                  }}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8, flexWrap: 'wrap' }}>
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
                disabled={isOutOfStock}
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                style={{ padding: '10px 14px', border: 0, background: '#FFFFFF', fontWeight: 700 }}
              >
                -
              </button>
              <span style={{ padding: '0 12px', fontWeight: 700 }}>{qty}</span>
              <button
                type="button"
                disabled={isOutOfStock || qty >= stockCount}
                onClick={() => setQty((q) => Math.min(stockCount, q + 1))}
                style={{ padding: '10px 14px', border: 0, background: '#FFFFFF', fontWeight: 700 }}
              >
                +
              </button>
            </div>

            <button
              type="button"
              className="btn-primary-yellow"
              style={{ flex: 1, minWidth: 160 }}
              disabled={isOutOfStock}
              onClick={() => onAddToCart(product, size, qty)}
            >
              <ShoppingBag size={16} /> {isOutOfStock ? 'Out of Stock' : 'Add to Cart'}
            </button>

            <a
              href={buildWhatsAppProductUrl(product, size)}
              target="_blank"
              rel="noreferrer"
              className="btn-outline-black"
              style={{ textDecoration: 'none' }}
            >
              <MessageCircle size={16} /> WhatsApp Enquiry
            </a>

            <button
              type="button"
              className="vip-icon-btn"
              aria-label="Toggle wishlist"
              onClick={() => onToggleWishlist(product.id)}
            >
              <Heart
                size={18}
                fill={isWishlisted ? '#F4D500' : 'none'}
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
