import { useState } from 'react'
import { Heart, ShoppingBag } from 'lucide-react'
import { SIZES } from '../data/storeData'

export default function ProductCard({
  product,
  onSelectProduct,
  onAddToCart,
  isWishlisted = false,
  onToggleWishlist,
}) {
  const [selectedSize, setSelectedSize] = useState('M')
  const colors = product.colors || ['#111111', '#D9D9D9', '#FFB000']
  const displayCategory = product.streetCategory || product.category
  const stockCount = product.stock ?? 20
  const isOutOfStock = stockCount <= 0

  return (
    <article className="vip-product-card">
      <div
        className="vip-product-img-wrap"
        onClick={() => onSelectProduct(product)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') onSelectProduct(product)
        }}
      >
        <img src={product.image} alt={product.name} loading="lazy" />
        {(product.discountLabel || product.badge) && (
          <span className="vip-discount-badge">
            {product.discountLabel || product.badge}
          </span>
        )}
        <button
          type="button"
          className={isWishlisted ? 'vip-wishlist-btn active' : 'vip-wishlist-btn'}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          onClick={(e) => {
            e.stopPropagation()
            onToggleWishlist?.(product.id)
          }}
        >
          <Heart
            size={16}
            fill={isWishlisted ? '#111111' : 'none'}
            stroke="#111111"
          />
        </button>
      </div>

      <div className="vip-product-body">
        <span className="vip-product-cat">{displayCategory}</span>
        <h3
          className="vip-product-title"
          onClick={() => onSelectProduct(product)}
        >
          {product.name}
        </h3>

        <div className="vip-product-price-row">
          <span className="vip-price-now">{product.priceLabel}</span>
          {product.originalPrice && (
            <span className="vip-price-old">₹{product.originalPrice}</span>
          )}
        </div>

        <div className="vip-color-dots" aria-label="Available colours">
          {colors.map((hex) => (
            <span
              key={hex}
              className="vip-color-dot"
              style={{ backgroundColor: hex }}
              title={hex}
            />
          ))}
        </div>

        <div className="vip-size-pills" aria-label="Select size">
          {SIZES.slice(0, 4).map((sz) => (
            <button
              key={sz}
              type="button"
              className={
                selectedSize === sz ? 'vip-size-pill active' : 'vip-size-pill'
              }
              onClick={() => setSelectedSize(sz)}
            >
              {sz}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="btn-secondary-black"
          disabled={isOutOfStock}
          style={{
            width: '100%',
            marginTop: 'auto',
            padding: '10px 14px',
            opacity: isOutOfStock ? 0.5 : 1,
            cursor: isOutOfStock ? 'not-allowed' : 'pointer',
          }}
          onClick={() => onAddToCart(product, selectedSize, 1)}
        >
          <ShoppingBag size={15} /> {isOutOfStock ? 'Out of Stock' : 'Add to Cart'}
        </button>
      </div>
    </article>
  )
}
