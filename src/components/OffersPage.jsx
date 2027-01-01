import { ShoppingBag, Tag } from 'lucide-react'
import { SPECIAL_OFFERS } from '../data/storeData'

export default function OffersPage({ offers = [], onAddOfferToCart, onBrowseCategory }) {
  const activeCustomOffers = offers.filter((o) => o.active)
  return (
    <section className="vip-section">
      <div className="vip-section-head">
        <div>
          <span className="vip-section-kicker">
            <Tag size={11} style={{ verticalAlign: 'middle' }} /> LIMITED TIME
            COMBO DROPS
          </span>
          <h1 className="vip-section-title">VIP Special Offers</h1>
        </div>
      </div>

      {activeCustomOffers.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: 14,
            marginBottom: 24,
          }}
        >
          {activeCustomOffers.map((offer) => (
            <div
              key={offer.id}
              style={{
                border: '2px solid #111111',
                borderRadius: 12,
                padding: 16,
                background: '#FFD400',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  letterSpacing: 1,
                  textTransform: 'uppercase',
                }}
              >
                {offer.badge || 'LIVE OFFER'}
              </span>
              <strong style={{ fontSize: 17 }}>{offer.title}</strong>
              {offer.subtitle && (
                <span style={{ fontSize: 13, color: '#222222' }}>
                  {offer.subtitle}
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="vip-offers-grid">
        {SPECIAL_OFFERS.map((offer) => (
          <article key={offer.id} className="vip-offer-card">
            <div className="vip-offer-card-top">
              <span>{offer.badge}</span>
              <span>{offer.tag}</span>
            </div>

            <div style={{ aspectRatio: '16 / 10', overflow: 'hidden' }}>
              <img
                src={offer.image}
                alt={offer.title}
                loading="lazy"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>

            <div
              style={{
                padding: 20,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                flex: 1,
              }}
            >
              <h2
                style={{
                  fontFamily: 'Oswald, sans-serif',
                  fontSize: 24,
                  margin: 0,
                  textTransform: 'uppercase',
                }}
              >
                {offer.title}
              </h2>

              <div className="vip-product-price-row">
                <span className="vip-price-now" style={{ fontSize: 22 }}>
                  ₹{offer.price}
                </span>
                <span className="vip-price-old">₹{offer.originalPrice}</span>
              </div>

              <p style={{ fontSize: 13, color: '#555555', margin: 0, lineHeight: 1.5 }}>
                {offer.description}
              </p>

              <div style={{ display: 'flex', gap: 10, marginTop: 'auto', paddingTop: 10 }}>
                <button
                  type="button"
                  className="btn-primary-yellow"
                  style={{ flex: 1, padding: '10px 14px' }}
                  onClick={() =>
                    onAddOfferToCart(
                      {
                        id: offer.id,
                        name: offer.title,
                        price: offer.price,
                        priceLabel: `₹${offer.price}`,
                        image: offer.image,
                        category: 'Combo',
                      },
                      'M',
                      1
                    )
                  }
                >
                  <ShoppingBag size={14} /> Grab Offer
                </button>
                <button
                  type="button"
                  className="btn-outline-black"
                  onClick={() => onBrowseCategory(offer.category)}
                >
                  Browse
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
