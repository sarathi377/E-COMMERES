import { ArrowUpRight, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { SHOP_INFO } from '../data/storeData'

export function AboutPage({ onNavigate }) {
  return (
    <section className="vip-section">
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: 36,
          alignItems: 'center',
        }}
      >
        <div
          style={{
            borderRadius: 16,
            overflow: 'hidden',
            border: '2px solid #111111',
            aspectRatio: '4 / 5',
            maxHeight: 500,
          }}
        >
          <img
            src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=85"
            alt="VIP Menswear Storefront in Mylapore"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>

        <div>
          <span className="vip-section-kicker">ABOUT VIP MENSWEAR</span>
          <h1 className="vip-section-title" style={{ marginBottom: 16 }}>
            Built For The Streets of Chennai
          </h1>
          <p style={{ color: '#555555', lineHeight: 1.7, marginBottom: 16 }}>
            Located in the heart of Mylapore at {SHOP_INFO.location}, VIP Menswear
            brings bold, trend-forward men&apos;s streetwear at honest everyday
            prices. From Korean baggy trousers and utility cargos to oversized
            drop-shoulder tees and crisp casual shirts, every piece is curated
            to help you stand out.
          </p>
          <p style={{ color: '#555555', lineHeight: 1.7, marginBottom: 24 }}>
            Our promise is simple: <strong>Style That Defines You</strong>—with
            transparent pricing, unbeatable 3-piece combo deals, and friendly
            in-store &amp; WhatsApp support.
          </p>
          <button
            type="button"
            className="btn-primary-yellow"
            onClick={() => onNavigate('shop')}
          >
            Explore Our Collection
          </button>
        </div>
      </div>
    </section>
  )
}

export function ContactPage() {
  return (
    <section className="vip-section">
      <div className="vip-section-head">
        <div>
          <span className="vip-section-kicker">GET IN TOUCH</span>
          <h1 className="vip-section-title">Visit or Message Us</h1>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 20,
        }}
      >
        <a
          href={SHOP_INFO.phoneHref}
          style={{
            border: '1.5px solid #111111',
            borderRadius: 12,
            padding: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Phone />
            <div>
              <small style={{ display: 'block', color: '#555555' }}>CALL US</small>
              <b>{SHOP_INFO.phoneDisplay}</b>
            </div>
          </div>
          <ArrowUpRight />
        </a>

        <a
          href={`mailto:${SHOP_INFO.email}`}
          style={{
            border: '1.5px solid #111111',
            borderRadius: 12,
            padding: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Mail />
            <div>
              <small style={{ display: 'block', color: '#555555' }}>EMAIL</small>
              <b>{SHOP_INFO.email}</b>
            </div>
          </div>
          <ArrowUpRight />
        </a>

        <a
          href={SHOP_INFO.mapUrl}
          target="_blank"
          rel="noreferrer"
          style={{
            border: '1.5px solid #111111',
            borderRadius: 12,
            padding: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <MapPin />
            <div>
              <small style={{ display: 'block', color: '#555555' }}>
                STORE ({SHOP_INFO.hours})
              </small>
              <b>{SHOP_INFO.shortLocation}</b>
            </div>
          </div>
          <ArrowUpRight />
        </a>

        <a
          href={SHOP_INFO.whatsappUrl}
          target="_blank"
          rel="noreferrer"
          className="btn-primary-yellow"
          style={{ borderRadius: 12, justifyContent: 'space-between', padding: 20 }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <MessageCircle /> CHAT ON WHATSAPP
          </span>
          <ArrowUpRight />
        </a>
      </div>
    </section>
  )
}
