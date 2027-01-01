import { useEffect, useState } from 'react'
import { PlusCircle, Trash2 } from 'lucide-react'
import {
  deleteBannerFromDb,
  deleteCouponFromDb,
  fetchBannersFromDb,
  fetchCouponsFromDb,
  upsertBannerInDb,
  upsertCouponInDb,
} from '../../services/supabaseDb'

const cardStyle = {
  background: '#FFFFFF',
  border: '1.5px solid #111111',
  borderRadius: 14,
  padding: 20,
}

const inputStyle = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '10px 12px',
  borderRadius: 8,
  border: '1.5px solid #111111',
  fontSize: 13,
}

export default function AdminMarketingPanel() {
  const [coupons, setCoupons] = useState([])
  const [banners, setBanners] = useState([])
  const [msg, setMsg] = useState('')

  const [code, setCode] = useState('')
  const [discountType, setDiscountType] = useState('percentage')
  const [discountValue, setDiscountValue] = useState('10')
  const [minOrderValue, setMinOrderValue] = useState('499')
  const [maxDiscount, setMaxDiscount] = useState('250')

  const [bannerTitle, setBannerTitle] = useState('')
  const [bannerSubtitle, setBannerSubtitle] = useState('')
  const [bannerCtaLink, setBannerCtaLink] = useState('/shop')

  useEffect(() => {
    fetchCouponsFromDb().then((d) => Array.isArray(d) && setCoupons(d))
    fetchBannersFromDb().then((d) => Array.isArray(d) && setBanners(d))
  }, [])

  async function handleSaveCoupon(e) {
    e.preventDefault()
    if (!code.trim()) return
    const payload = {
      id: crypto.randomUUID(),
      code: code.trim().toUpperCase(),
      discount_type: discountType,
      discount_value: Number(discountValue) || 10,
      min_order_value: Number(minOrderValue) || 0,
      max_discount: maxDiscount ? Number(maxDiscount) : null,
      is_active: true,
    }
    const res = await upsertCouponInDb(payload)
    if (res.ok) {
      setCoupons((prev) => [payload, ...prev])
      setCode('')
      setMsg(`Coupon ${payload.code} saved.`)
    } else {
      setMsg('Failed to save coupon. Ensure v2 SQL migration is applied.')
    }
  }

  async function handleDeleteCoupon(id) {
    const res = await deleteCouponFromDb(id)
    if (res.ok) setCoupons((prev) => prev.filter((c) => c.id !== id))
  }

  async function handleSaveBanner(e) {
    e.preventDefault()
    if (!bannerTitle.trim()) return
    const payload = {
      id: crypto.randomUUID(),
      title: bannerTitle.trim(),
      subtitle: bannerSubtitle.trim(),
      cta_text: 'Shop Now',
      cta_link: bannerCtaLink.trim() || '/shop',
      position: 'hero',
      is_active: true,
    }
    const res = await upsertBannerInDb(payload)
    if (res.ok) {
      setBanners((prev) => [payload, ...prev])
      setBannerTitle('')
      setBannerSubtitle('')
      setMsg('Banner saved.')
    } else {
      setMsg('Failed to save banner. Ensure v2 SQL migration is applied.')
    }
  }

  async function handleDeleteBanner(id) {
    const res = await deleteBannerFromDb(id)
    if (res.ok) setBanners((prev) => prev.filter((b) => b.id !== id))
  }

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {msg && (
        <div style={{ padding: '10px 14px', borderRadius: 10, background: '#F4D500', fontWeight: 700, fontSize: 13 }}>
          {msg}
        </div>
      )}

      <div style={cardStyle}>
        <h3 style={{ marginTop: 0 }}>Coupon Management</h3>
        <form onSubmit={handleSaveCoupon} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginBottom: 16 }}>
          <input style={inputStyle} placeholder="Code (e.g. VIP100)" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} required />
          <select style={inputStyle} value={discountType} onChange={(e) => setDiscountType(e.target.value)}>
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed (₹)</option>
          </select>
          <input style={inputStyle} type="number" min="1" placeholder="Value" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} required />
          <input style={inputStyle} type="number" min="0" placeholder="Min Order ₹" value={minOrderValue} onChange={(e) => setMinOrderValue(e.target.value)} />
          <input style={inputStyle} type="number" min="0" placeholder="Max Discount ₹" value={maxDiscount} onChange={(e) => setMaxDiscount(e.target.value)} />
          <button type="submit" className="btn-primary-yellow">
            <PlusCircle size={14} /> Add Coupon
          </button>
        </form>

        <div style={{ display: 'grid', gap: 8 }}>
          {coupons.map((c) => (
            <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 10, border: '1px solid #D9D9D9', borderRadius: 8 }}>
              <div>
                <strong>{c.code}</strong> · {c.discount_type === 'percentage' ? `${c.discount_value}% OFF` : `₹${c.discount_value} OFF`} · Min ₹{c.min_order_value}
              </div>
              <button type="button" onClick={() => handleDeleteCoupon(c.id)} style={{ border: 'none', background: 'none', color: '#c62828', cursor: 'pointer' }}>
                <Trash2 size={15} />
              </button>
            </div>
          ))}
          {coupons.length === 0 && <p style={{ margin: 0, fontSize: 13, color: '#777777' }}>No coupons created yet.</p>}
        </div>
      </div>

      <div style={cardStyle}>
        <h3 style={{ marginTop: 0 }}>Hero Banner Management</h3>
        <form onSubmit={handleSaveBanner} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginBottom: 16 }}>
          <input style={inputStyle} placeholder="Banner Headline" value={bannerTitle} onChange={(e) => setBannerTitle(e.target.value)} required />
          <input style={inputStyle} placeholder="Subtitle / Tag" value={bannerSubtitle} onChange={(e) => setBannerSubtitle(e.target.value)} />
          <input style={inputStyle} placeholder="CTA Link (/shop or /offers)" value={bannerCtaLink} onChange={(e) => setBannerCtaLink(e.target.value)} />
          <button type="submit" className="btn-primary-yellow">
            <PlusCircle size={14} /> Save Banner
          </button>
        </form>

        <div style={{ display: 'grid', gap: 8 }}>
          {banners.map((b) => (
            <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 10, border: '1px solid #D9D9D9', borderRadius: 8 }}>
              <div>
                <strong>{b.title}</strong> {b.subtitle ? `· ${b.subtitle}` : ''} ({b.cta_link})
              </div>
              <button type="button" onClick={() => handleDeleteBanner(b.id)} style={{ border: 'none', background: 'none', color: '#c62828', cursor: 'pointer' }}>
                <Trash2 size={15} />
              </button>
            </div>
          ))}
          {banners.length === 0 && <p style={{ margin: 0, fontSize: 13, color: '#777777' }}>Using default streetwear hero banner.</p>}
        </div>
      </div>
    </div>
  )
}
