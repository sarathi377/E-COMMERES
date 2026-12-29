import { useMemo } from 'react'
import { ArrowRight, Flame, Sparkles, Tag } from 'lucide-react'
import {
  PRODUCTS,
  SPECIAL_OFFERS,
  STREETWEAR_CATEGORIES,
} from '../data/storeData'
import { loadProducts } from '../services/storeStorage'
import ProductCard from './ProductCard'

export default function HomePage({
  products: propProducts,
  onNavigate,
  onSelectCategory,
  onSelectProduct,
  onAddToCart,
  wishlist,
  onToggleWishlist,
}) {
  const featuredCategories = STREETWEAR_CATEGORIES.filter(
    (c) => c !== 'All' && c !== 'Combos'
  )
  const trendingProducts = useMemo(
    () => (propProducts && propProducts.length ? propProducts : loadProducts(PRODUCTS)).slice(0, 8),
    [propProducts]
  )

  return (
    <div>
      {/* Hero Banner */}
      <section className="vip-hero">
        <div>
          <div className="vip-hero-tag">
            <Sparkles size={13} /> NEW STREETWEAR DROP · MYLAPORE, CHENNAI
          </div>
          <h1 className="vip-hero-title">
            STYLE THAT <span className="graffiti-underline">DEFINES</span> YOU
          </h1>
          <p className="vip-hero-subtitle">
            Upgrade Your Look. Own Your Style. Bold men&apos;s streetwear,
            Korean baggy fits, cargo pants &amp; oversized tees crafted for
            everyday confidence.
          </p>

          <div className="vip-hero-cta">
            <button
              type="button"
              className="btn-primary-yellow"
              onClick={() => onNavigate('shop')}
            >
              Shop Now <ArrowRight size={16} />
            </button>
            <button
              type="button"
              className="btn-secondary-black"
              onClick={() => onNavigate('offers')}
            >
              Explore Collection
            </button>
          </div>

          <div className="vip-hero-stats">
            <div className="vip-hero-stat">
              <b>₹999</b>
              <span>3 Korean Baggy Pants</span>
            </div>
            <div className="vip-hero-stat">
              <b>₹1,199</b>
              <span>3 Baggy Pants</span>
            </div>
            <div className="vip-hero-stat">
              <b>₹1,099</b>
              <span>Any 3 Pants Mix</span>
            </div>
          </div>
        </div>

        <div className="vip-hero-media">
          <img
            src="https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1200&q=85"
            alt="VIP Menswear Streetwear Lookbook"
          />
          <div className="vip-hero-badge-float">
            <div>
              <strong style={{ display: 'block', fontSize: 14 }}>
                LIMITED COMBO DROP
              </strong>
              <span style={{ fontSize: 12, color: '#555555' }}>
                3 Baggy Pants @ ₹1,199 · In-Store &amp; Online
              </span>
            </div>
            <button
              type="button"
              className="btn-primary-yellow"
              style={{ padding: '8px 14px', fontSize: 11 }}
              onClick={() => onNavigate('offers')}
            >
              Grab Deal
            </button>
          </div>
        </div>
      </section>

      {/* Featured Categories */}
      <section className="vip-section vip-section-alt">
        <div className="vip-section-head">
          <div>
            <span className="vip-section-kicker">01 / CATEGORIES</span>
            <h2 className="vip-section-title">Shop By Fit &amp; Vibe</h2>
          </div>
          <button
            type="button"
            className="btn-outline-black"
            onClick={() => onNavigate('shop')}
          >
            View All Styles <ArrowRight size={14} />
          </button>
        </div>

        <div className="vip-cat-grid">
          {featuredCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              className="vip-cat-card"
              onClick={() => {
                onSelectCategory(cat)
                onNavigate('shop')
              }}
            >
              <h3>{cat}</h3>
              <span>Explore Drop →</span>
            </button>
          ))}
        </div>
      </section>

      {/* Trending Products */}
      <section className="vip-section">
        <div className="vip-section-head">
          <div>
            <span className="vip-section-kicker">
              <Flame size={11} style={{ verticalAlign: 'middle' }} /> 02 /
              TRENDING NOW
            </span>
            <h2 className="vip-section-title">Most Wanted Streetwear</h2>
          </div>
          <button
            type="button"
            className="btn-outline-black"
            onClick={() => onNavigate('shop')}
          >
            Shop Full Catalog <ArrowRight size={14} />
          </button>
        </div>

        <div className="vip-product-grid">
          {trendingProducts.map((product) => (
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
      </section>

      {/* Promotional Offer Banner */}
      <section className="vip-section" style={{ paddingTop: 0 }}>
        <div className="vip-offer-banner">
          <div>
            <span className="vip-section-kicker">
              <Tag size={11} style={{ verticalAlign: 'middle' }} /> VIP
              MEGA COMBO OFFERS
            </span>
            <h2>
              3 KOREAN BAGGY PANTS <span className="yellow-text">₹999</span>
              <br />3 BAGGY PANTS <span className="yellow-text">₹1,199</span>
            </h2>
            <p style={{ color: '#D9D9D9', maxWidth: 520, lineHeight: 1.6 }}>
              Mix &amp; match any 3 pants for ₹1,099 or grab our signature
              shirt specials. Built for Chennai streets, priced for everyday
              rotation.
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 20 }}>
              <button
                type="button"
                className="btn-primary-yellow"
                onClick={() => onNavigate('offers')}
              >
                View All Offers <ArrowRight size={15} />
              </button>
              <button
                type="button"
                className="btn-outline-black"
                style={{ color: '#FFFFFF', borderColor: '#FFFFFF' }}
                onClick={() => onNavigate('shop')}
              >
                Browse Shop
              </button>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 12,
            }}
          >
            {SPECIAL_OFFERS.slice(0, 2).map((offer) => (
              <div
                key={offer.id}
                style={{
                  background: '#1C1C1C',
                  border: '1px solid #333333',
                  borderRadius: 12,
                  padding: 16,
                }}
              >
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 800,
                    color: '#FFD400',
                    letterSpacing: 1,
                  }}
                >
                  {offer.tag}
                </span>
                <h4 style={{ margin: '6px 0 4px', fontSize: 16 }}>
                  {offer.title}
                </h4>
                <b style={{ fontSize: 22, color: '#FFD400' }}>₹{offer.price}</b>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
