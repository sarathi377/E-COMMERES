import { useMemo, useState } from 'react'
import { ArrowRight, Flame, Instagram, Mail, MessageCircle, Sparkles, Star, Tag } from 'lucide-react'
import {
  PRODUCTS,
  SHOP_INFO,
  SPECIAL_OFFERS,
  STORE_CATEGORIES,
} from '../data/storeData'
import { loadProducts } from '../services/storeStorage'
import { subscribeNewsletterInDb } from '../services/supabaseDb'
import ProductCard from './ProductCard'
import SeoHead from './common/SeoHead'

export default function HomePage({
  products: propProducts,
  orders = [],
  feedbackList = [],
  banners = [],
  onNavigate,
  onSelectCategory,
  onSelectProduct,
  onAddToCart,
  wishlist,
  onToggleWishlist,
}) {
  const [newsletterEmail, setNewsletterEmail] = useState('')
  const [newsletterMsg, setNewsletterMsg] = useState('')
  const [newsletterBusy, setNewsletterBusy] = useState(false)

  const featuredCategories = STORE_CATEGORIES.filter((c) => c !== 'All')
  const allProducts = useMemo(
    () =>
      (propProducts && propProducts.length ? propProducts : loadProducts(PRODUCTS)).filter(
        (p) => p.status !== 'inactive'
      ),
    [propProducts]
  )

  const trendingProducts = useMemo(() => allProducts.slice(0, 8), [allProducts])

  const newArrivals = useMemo(
    () =>
      [...allProducts]
        .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
        .slice(0, 4),
    [allProducts]
  )

  const bestSellers = useMemo(() => {
    const counts = new Map()
    for (const o of orders) {
      for (const item of o.items || []) {
        if (item.productId) {
          counts.set(item.productId, (counts.get(item.productId) || 0) + (Number(item.qty) || 1))
        }
      }
    }
    if (counts.size === 0) {
      return allProducts.filter((p) => p.badge || p.isFeatured).slice(0, 4)
    }
    return [...allProducts]
      .sort((a, b) => (counts.get(b.id) || 0) - (counts.get(a.id) || 0))
      .slice(0, 4)
  }, [allProducts, orders])

  const approvedReviews = useMemo(
    () => feedbackList.filter((f) => f.status !== 'rejected').slice(0, 3),
    [feedbackList]
  )

  const activeHeroBanner = useMemo(
    () => banners.find((b) => b.is_active && b.position === 'hero') || null,
    [banners]
  )

  async function handleNewsletterSubmit(e) {
    e.preventDefault()
    if (!newsletterEmail.trim()) return
    setNewsletterBusy(true)
    const res = await subscribeNewsletterInDb(newsletterEmail)
    setNewsletterBusy(false)
    if (res.ok) {
      setNewsletterMsg(
        res.alreadySubscribed
          ? 'You are already on our VIP drop list!'
          : 'Subscribed! Watch your inbox for Mylapore drop alerts.'
      )
      setNewsletterEmail('')
    } else {
      setNewsletterMsg('Could not subscribe right now. Please try again.')
    }
  }

  return (
    <div>
      <SeoHead
        title="VIP Menswear – Style That Defines You | Men's Streetwear Chennai"
        description="Shop urban men's streetwear, oversized shirts, Korean baggy pants, cargos, jeans & combo offers at VIP Menswear, Mylapore, Chennai."
        path="/"
      />
      {/* Hero Banner */}
      <section className="vip-hero">
        <div>
          <div className="vip-hero-tag">
            <Sparkles size={13} /> {activeHeroBanner?.subtitle || 'NEW STREETWEAR DROP · MYLAPORE, CHENNAI'}
          </div>
          <h1 className="vip-hero-title">
            {activeHeroBanner?.title || (
              <>
                STYLE THAT <span className="graffiti-underline">DEFINES</span> YOU
              </>
            )}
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

      {/* Best Sellers */}
      {bestSellers.length > 0 && (
        <section className="vip-section">
          <div className="vip-section-head">
            <div>
              <span className="vip-section-kicker">03 / BEST SELLERS</span>
              <h2 className="vip-section-title">Chennai Crowd Favourites</h2>
            </div>
            <button
              type="button"
              className="btn-outline-black"
              onClick={() => onNavigate('shop')}
            >
              Shop Best Sellers <ArrowRight size={14} />
            </button>
          </div>
          <div className="vip-product-grid">
            {bestSellers.map((product) => (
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
      )}

      {/* New Arrivals */}
      {newArrivals.length > 0 && (
        <section className="vip-section vip-section-alt">
          <div className="vip-section-head">
            <div>
              <span className="vip-section-kicker">04 / NEW ARRIVALS</span>
              <h2 className="vip-section-title">Fresh Off The Rack</h2>
            </div>
            <button
              type="button"
              className="btn-outline-black"
              onClick={() => onNavigate('shop')}
            >
              View All New <ArrowRight size={14} />
            </button>
          </div>
          <div className="vip-product-grid">
            {newArrivals.map((product) => (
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
      )}

      {/* Brand Introduction */}
      <section className="vip-section">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 28,
            alignItems: 'center',
            background: '#111111',
            color: '#FFFFFF',
            borderRadius: 20,
            padding: '36px 32px',
          }}
        >
          <div>
            <span className="vip-section-kicker" style={{ color: '#F4D500' }}>
              05 / OUR STORY · MYLAPORE, CHENNAI
            </span>
            <h2 className="vip-section-title" style={{ color: '#FFFFFF', marginBottom: 12 }}>
              Streetwear Built For Everyday India
            </h2>
            <p style={{ color: '#D9D9D9', lineHeight: 1.7, margin: '0 0 20px' }}>
              From our flagship store at {SHOP_INFO.shortLocation} to wardrobes across India,
              VIP Menswear delivers heavyweight Korean baggy trousers, oversized shirts, cargos,
              and value combo drops without luxury markups.
            </p>
            <button
              type="button"
              className="btn-primary-yellow"
              onClick={() => onNavigate('about')}
            >
              Read Our Story <ArrowRight size={15} />
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {allProducts.slice(0, 4).map((p) => (
              <a
                key={p.id}
                href={SHOP_INFO.instagramUrl}
                target="_blank"
                rel="noreferrer"
                style={{
                  borderRadius: 12,
                  overflow: 'hidden',
                  aspectRatio: '1 / 1',
                  border: '1px solid #333333',
                  display: 'block',
                }}
              >
                <img
                  src={p.image}
                  alt={`${p.name} on VIP Menswear Instagram`}
                  loading="lazy"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Customer Reviews (Verified Submissions Only) */}
      {approvedReviews.length > 0 && (
        <section className="vip-section vip-section-alt">
          <div className="vip-section-head">
            <div>
              <span className="vip-section-kicker">06 / CUSTOMER REVIEWS</span>
              <h2 className="vip-section-title">What Shoppers Say</h2>
            </div>
            <button
              type="button"
              className="btn-outline-black"
              onClick={() => onNavigate('account')}
            >
              Write a Review <ArrowRight size={14} />
            </button>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 16,
            }}
          >
            {approvedReviews.map((rev) => (
              <article
                key={rev.id}
                style={{
                  background: '#FFFFFF',
                  border: '1.5px solid #111111',
                  borderRadius: 14,
                  padding: 20,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#F4D500' }}>
                  {Array.from({ length: rev.rating || 5 }).map((_, i) => (
                    <Star key={i} size={15} fill="#F4D500" stroke="#111111" />
                  ))}
                </div>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: '#111111' }}>
                  &ldquo;{rev.comment}&rdquo;
                </p>
                <div style={{ marginTop: 'auto', fontSize: 12, color: '#777777', fontWeight: 600 }}>
                  {rev.customerName} · {rev.productName}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Instagram, Newsletter & WhatsApp Contact */}
      <section className="vip-section">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: 20,
          }}
        >
          <div
            style={{
              border: '1.5px solid #111111',
              borderRadius: 16,
              padding: 24,
              background: '#F5F5F5',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <span className="vip-section-kicker">
              <Mail size={12} style={{ verticalAlign: 'middle' }} /> DROP ALERTS
            </span>
            <h3 className="vip-section-title" style={{ fontSize: 24 }}>
              Join The VIP List
            </h3>
            <p style={{ margin: 0, fontSize: 13, color: '#777777', lineHeight: 1.5 }}>
              Get notified on new Mylapore arrivals and restocks.
            </p>
            <form onSubmit={handleNewsletterSubmit} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                style={{
                  flex: 1,
                  minWidth: 180,
                  padding: '10px 14px',
                  borderRadius: 999,
                  border: '1.5px solid #111111',
                  fontSize: 13,
                }}
              />
              <button type="submit" className="btn-primary-yellow" disabled={newsletterBusy}>
                {newsletterBusy ? 'Joining…' : 'Subscribe'}
              </button>
            </form>
            {newsletterMsg && (
              <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: '#111111' }}>
                {newsletterMsg}
              </p>
            )}
          </div>

          <div
            style={{
              border: '1.5px solid #111111',
              borderRadius: 16,
              padding: 24,
              background: '#FFFFFF',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 14,
            }}
          >
            <div>
              <span className="vip-section-kicker">INSTANT SUPPORT &amp; SOCIAL</span>
              <h3 className="vip-section-title" style={{ fontSize: 24 }}>
                Order On WhatsApp Or Follow Us
              </h3>
              <p style={{ margin: '6px 0 0', fontSize: 13, color: '#777777', lineHeight: 1.5 }}>
                Need size advice, combo pricing, or same-day Chennai pickup? Message our Mylapore desk directly.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <a
                href={SHOP_INFO.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-primary-yellow"
                style={{ textDecoration: 'none' }}
              >
                <MessageCircle size={15} /> WhatsApp Us
              </a>
              <a
                href={SHOP_INFO.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-outline-black"
                style={{ textDecoration: 'none' }}
              >
                <Instagram size={15} /> @vip_menswearrrrrr
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
