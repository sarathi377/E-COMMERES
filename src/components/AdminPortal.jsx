import { useEffect, useMemo, useRef, useState } from 'react'
import {
  TrendingUp,
  Award,
  Users,
  MessageSquare,
  Database,
  LogOut,
  Search,
  PlusCircle,
  MessageCircle,
  Check,
  Download,
  RotateCcw,
  RefreshCw,
  ExternalLink,
  Receipt,
  KeyRound,
  Eye,
  Trash2,
  Tag,
  Package,
  ImagePlus,
  X,
  ChevronDown,
} from 'lucide-react'
import {
  PRODUCTS,
  QUALITY_OPTIONS,
  SHOP_INFO,
  SIZES,
} from '../data/storeData'
import {
  buildWhatsAppOrderUrl,
  calculateRevenueStats,
  getBestSellingProducts,
  loadInventory,
  saveInventory,
  loadProducts,
  saveProducts,
  loadOffers,
  saveOffers,
} from '../services/storeStorage'
import { validateAddress, validatePhone } from '../utils/validation'
import {
  deleteOfferFromDb,
  deleteProductFromDb,
  upsertOfferInDb,
  upsertProductInDb,
} from '../services/supabaseDb'
import PosInvoice from './PosInvoice'
import AdminMarketingPanel from '../features/admin/AdminMarketingPanel'

const ORDER_STATUSES = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned']

const cardBoxStyle = {
  background: '#FFFFFF',
  border: '1.5px solid #111111',
  borderRadius: 14,
  padding: 20,
  color: '#111111',
}

const inputStyle = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '10px 12px',
  borderRadius: 8,
  border: '1.5px solid #111111',
  background: '#FFFFFF',
  color: '#111111',
  fontSize: 13,
}

export default function AdminPortal({
  adminUser,
  adminCreds,
  onUpdateAdminCreds,
  onLogout,
  orders,
  products: propProducts,
  onProductsChange,
  offers: propOffers,
  onOffersChange,
  feedbackList,
  integrations,
  onUpdateOrderStatus,
  onAddManualOrder,
  onRefreshOrders,
  onUpdateFeedback,
  onSaveIntegrations,
  onResetDemoData,
  onSwitchToCustomer,
}) {
  const [tab, setTab] = useState('dashboard')
  const [showSecurityPanel, setShowSecurityPanel] = useState(false)
  const [newAdminUser, setNewAdminUser] = useState(adminCreds?.username || 'Master 1')
  const [newAdminPass, setNewAdminPass] = useState('')
  const [credMsg, setCredMsg] = useState('')
  const [inventory, setInventory] = useState(() => loadInventory(propProducts || PRODUCTS))
  const [localCatalogProducts, setLocalCatalogProducts] = useState(() => loadProducts(PRODUCTS))
  const [localOffers, setLocalOffers] = useState(() => loadOffers())
  const catalogProducts = propProducts || localCatalogProducts
  const offers = propOffers || localOffers

  function setCatalogProducts(next) {
    setLocalCatalogProducts(next)
    onProductsChange?.(next)
  }

  function setOffers(next) {
    setLocalOffers(next)
    onOffersChange?.(next)
  }

  const [pName, setPName] = useState('')
  const [pCategory, setPCategory] = useState('Shirt')
  const [pPrice, setPPrice] = useState('399')
  const [pStock, setPStock] = useState('20')
  const [pHsn, setPHsn] = useState('6205')
  const [pGst, setPGst] = useState('5')
  const [pImage, setPImage] = useState('')
  const [pImageError, setPImageError] = useState('')
  const [pBadge, setPBadge] = useState('New Drop')
  const [pDesc, setPDesc] = useState('')

  function handleProductImageUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setPImageError('')
    if (!file.type.startsWith('image/')) {
      setPImageError('Please choose a valid image file (JPG, PNG, WebP).')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const maxDim = 800
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        setPImage(canvas.toDataURL('image/jpeg', 0.82))
      }
      img.onerror = () => setPImageError('Could not read the selected image.')
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  }

  const [oTitle, setOTitle] = useState('')
  const [oSubtitle, setOSubtitle] = useState('')
  const [oBadge, setOBadge] = useState('SPECIAL OFFER')

  // Customer/Orders filter & manual order form
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [statusOpen, setStatusOpen] = useState(false)
  const statusRef = useRef(null)

  useEffect(() => {
    function handleOutside(e) {
      if (statusRef.current && !statusRef.current.contains(e.target)) {
        setStatusOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])
  const [showManualForm, setShowManualForm] = useState(false)
  const [mName, setMName] = useState('')
  const [mPhone, setMPhone] = useState('')
  const [mAddress, setMAddress] = useState('Walk-in Store Purchase — Mylapore')
  const [mProductId, setMProductId] = useState(PRODUCTS[0].id)
  const [mSize, setMSize] = useState('L')
  const [mQty, setMQty] = useState(1)
  const [mQuality, setMQuality] = useState(QUALITY_OPTIONS[0])
  const [mPayment, setMPayment] = useState('Cash / Store Counter')
  const [mError, setMError] = useState('')

  // Feedback reply drafts
  const [noteDrafts, setNoteDrafts] = useState({})
  const [configDraft, setConfigDraft] = useState(integrations)
  const [configSavedMsg, setConfigSavedMsg] = useState(false)

  const stats = useMemo(() => calculateRevenueStats(orders), [orders])
  const bestSellers = useMemo(
    () => getBestSellingProducts(orders, catalogProducts),
    [orders, catalogProducts]
  )

  const maxMonthlyRevenue = useMemo(() => {
    const vals = stats.monthlySeries.map((m) => m.revenue)
    return Math.max(...vals, 1000)
  }, [stats.monthlySeries])

  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    return orders.filter((o) => {
      const statusOk = statusFilter === 'All' || o.status === statusFilter
      const match =
        !q ||
        o.customerName.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        o.address.toLowerCase().includes(q) ||
        o.id.toLowerCase().includes(q)
      return statusOk && match
    })
  }, [orders, searchTerm, statusFilter])

  const avgRating = useMemo(() => {
    if (!feedbackList.length) return '0.0'
    const sum = feedbackList.reduce((acc, f) => acc + Number(f.rating || 0), 0)
    return (sum / feedbackList.length).toFixed(1)
  }, [feedbackList])

  function handleAddProduct(e) {
    e.preventDefault()
    if (!pName.trim()) return
    const priceNum = Math.max(1, Number(pPrice) || 399)
    const stockNum = Math.max(0, Number(pStock) || 10)
    const id = `prod-${Date.now()}`
    const newProd = {
      id,
      name: pName.trim(),
      category: pCategory,
      price: priceNum,
      priceLabel: `₹${priceNum}`,
      quality: 'Premium Export Grade',
      description: pDesc.trim() || `${pName.trim()} available at VIP Menswear, Mylapore.`,
      image: pImage.trim() || 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=900&q=85',
      badge: pBadge.trim() || undefined,
    }
    const nextProducts = [newProd, ...catalogProducts]
    setCatalogProducts(nextProducts)
    saveProducts(nextProducts)

    const newInvItem = {
      id,
      name: newProd.name,
      category: pCategory,
      sku: `VIP-${String(inventory.length + 1).padStart(3, '0')}`,
      hsn: pHsn.trim() || '6205',
      unit: 'PCS',
      purchasePrice: Math.round(priceNum * 0.62),
      sellingPrice: priceNum,
      gstRate: Number(pGst) || 5,
      stock: stockNum,
      lowStockThreshold: 6,
    }
    const nextInv = [newInvItem, ...inventory]
    setInventory(nextInv)
    saveInventory(nextInv)

    upsertProductInDb({
      ...newProd,
      stock: stockNum,
      sku: newInvItem.sku,
      hsn: newInvItem.hsn,
      gstRate: newInvItem.gstRate,
    })

    setPName('')
    setPDesc('')
    setPImage('')
  }

  function handleDeleteProduct(id) {
    const nextProducts = catalogProducts.filter((p) => p.id !== id)
    setCatalogProducts(nextProducts)
    saveProducts(nextProducts)
    const nextInv = inventory.filter((i) => i.id !== id)
    setInventory(nextInv)
    saveInventory(nextInv)
    deleteProductFromDb(id)
  }

  function handleAddOffer(e) {
    e.preventDefault()
    if (!oTitle.trim()) return
    const newOffer = {
      id: `offer-${Date.now()}`,
      title: oTitle.trim(),
      subtitle: oSubtitle.trim() || 'Limited time offer at VIP Menswear, Mylapore.',
      badge: oBadge.trim() || 'OFFER',
      active: true,
    }
    const next = [newOffer, ...offers]
    setOffers(next)
    saveOffers(next)
    upsertOfferInDb(newOffer)
    setOTitle('')
    setOSubtitle('')
  }

  function toggleOffer(id) {
    const next = offers.map((o) => (o.id === id ? { ...o, active: !o.active } : o))
    setOffers(next)
    saveOffers(next)
    const toggled = next.find((o) => o.id === id)
    if (toggled) upsertOfferInDb(toggled)
  }

  function deleteOffer(id) {
    const next = offers.filter((o) => o.id !== id)
    setOffers(next)
    saveOffers(next)
    deleteOfferFromDb(id)
  }

  function handlePosSale(invoice) {
    const updated = inventory.map((item) => {
      const sold = invoice.items.find((i) => i.id === item.id)
      return sold ? { ...item, stock: Math.max(0, item.stock - sold.qty) } : item
    })
    setInventory(updated)
    saveInventory(updated)

    if (onAddManualOrder) {
      onAddManualOrder({
        customerName: invoice.customerName,
        phone: invoice.customerPhone || SHOP_INFO.phoneDisplay,
        address: SHOP_INFO.location,
        quality: 'POS GST Invoice',
        paymentMethod: invoice.paymentMethod,
        status: 'Delivered',
        items: invoice.items.map((i) => ({
          productId: i.id,
          name: i.name,
          size: 'L',
          qty: i.qty,
          unitPrice: i.rate,
        })),
        total: invoice.grandTotal,
      })
    }
  }

  function handleManualOrderSubmit(e) {
    e.preventDefault()
    setMError('')
    const product = PRODUCTS.find((p) => p.id === mProductId) || PRODUCTS[0]
    const qtyNum = Math.max(1, Number(mQty) || 1)
    if (!mName.trim()) {
      setMError('Please enter customer name.')
      return
    }
    const phoneResult = validatePhone(mPhone, { required: true })
    if (!phoneResult.valid) {
      setMError(phoneResult.error)
      return
    }
    const addressResult = validateAddress(mAddress, { required: false })
    if (!addressResult.valid) {
      setMError(addressResult.error)
      return
    }

    onAddManualOrder({
      customerName: mName.trim(),
      phone: phoneResult.value,
      address: addressResult.value || SHOP_INFO.location,
      quality: mQuality,
      paymentMethod: mPayment,
      status: 'Confirmed',
      items: [
        {
          productId: product.id,
          name: product.name,
          size: mSize,
          qty: qtyNum,
          unitPrice: product.price,
        },
      ],
      total: product.price * qtyNum,
    })

    setMName('')
    setMPhone('')
    setMError('')
    setMQty(1)
    setShowManualForm(false)
  }

  function handleExportJson() {
    const payload = {
      shop: SHOP_INFO,
      exportedAt: new Date().toISOString(),
      revenue: stats,
      bestSellingProduct: bestSellers.topProduct,
      orders,
      feedback: feedbackList,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `vip-menswear-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  function handleIntegrationSave(e) {
    e.preventDefault()
    onSaveIntegrations(configDraft)
    setConfigSavedMsg(true)
    setTimeout(() => setConfigSavedMsg(false), 3000)
  }

  const tabs = [
    { id: 'dashboard', label: 'Overview', icon: TrendingUp },
    { id: 'customers', label: `Orders (${orders.length})`, icon: Users },
    { id: 'pos', label: 'POS & GST', icon: Receipt },
    { id: 'catalog', label: `Catalog (${catalogProducts.length})`, icon: PlusCircle },
    { id: 'marketing', label: 'Coupons & Banners', icon: Tag },
    { id: 'feedback', label: `Reviews (${feedbackList.length})`, icon: MessageSquare },
    { id: 'integrations', label: 'Store & APIs', icon: Database },
  ]

  return (
    <section className="admin-section section" style={{ maxWidth: 1280, margin: '0 auto', padding: '28px 20px 64px' }}>
      {/* Top Command Header */}
      <div
        style={{
          ...cardBoxStyle,
          background: '#111111',
          color: '#FFFFFF',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 16,
          marginBottom: 20,
        }}
      >
        <div>
          <span
            style={{
              display: 'inline-block',
              background: '#FFD400',
              color: '#111111',
              fontSize: 10,
              fontWeight: 800,
              letterSpacing: 1.2,
              padding: '3px 10px',
              borderRadius: 999,
              marginBottom: 8,
            }}
          >
            VIP MENSWEAR · STORE OPERATIONS
          </span>
          <h1
            className="admin-command-title"
            style={{
              margin: 0,
              fontFamily: 'Oswald, sans-serif',
              fontSize: 30,
              letterSpacing: 0.5,
              color: '#FFFFFF',
              textTransform: 'uppercase',
            }}
          >
            Admin Dashboard
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#D4D4D4' }}>
            Signed in as <strong style={{ color: '#FFD400' }}>{adminUser?.fullName || 'Store Admin'}</strong> (@
            {adminUser?.username || 'admin'}) · {SHOP_INFO.shortLocation}
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => setShowSecurityPanel((v) => !v)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              height: 38,
              padding: '0 14px',
              borderRadius: 999,
              border: '1.5px solid #444444',
              background: showSecurityPanel ? '#FFD400' : '#1F1F1F',
              color: showSecurityPanel ? '#111111' : '#FFFFFF',
              fontSize: 12,
              fontWeight: 700,
              lineHeight: 1,
              cursor: 'pointer',
            }}
          >
            <KeyRound size={14} /> Credentials
          </button>
          <button
            type="button"
            onClick={onSwitchToCustomer}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              height: 38,
              padding: '0 14px',
              borderRadius: 999,
              border: '1.5px solid #FFFFFF',
              background: 'transparent',
              color: '#FFFFFF',
              fontSize: 12,
              fontWeight: 700,
              lineHeight: 1,
              cursor: 'pointer',
            }}
          >
            <Eye size={14} /> Storefront
          </button>
          <button
            type="button"
            onClick={onLogout}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              height: 38,
              padding: '0 14px',
              borderRadius: 999,
              border: '1.5px solid #EF4444',
              background: 'rgba(239,68,68,0.12)',
              color: '#FCA5A5',
              fontSize: 12,
              fontWeight: 700,
              lineHeight: 1,
              cursor: 'pointer',
            }}
          >
            <LogOut size={14} /> Sign Out
          </button>
        </div>
      </div>

      {/* Collapsible Admin Security Drawer */}
      {showSecurityPanel && (
        <div
          style={{
            ...cardBoxStyle,
            background: '#FFFDF0',
            marginBottom: 20,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <strong style={{ fontSize: 13 }}>
            Change Admin Password ({adminUser?.email || adminUser?.username}):
          </strong>
          <input
            type="password"
            placeholder="New Password (min 8 chars)"
            value={newAdminPass}
            onChange={(e) => setNewAdminPass(e.target.value)}
            style={{ ...inputStyle, width: 220 }}
          />
          <button
            type="button"
            className="btn-primary-yellow"
            style={{ padding: '9px 18px', fontSize: 12 }}
            onClick={async () => {
              const trimmed = newAdminPass.trim()
              if (trimmed.length < 8) {
                setCredMsg('Password must be at least 8 characters.')
                return
              }
              const res = await onUpdateAdminCreds?.({ password: trimmed })
              if (res?.ok) {
                setNewAdminPass('')
                setCredMsg('Password updated in Supabase Auth!')
              } else {
                setCredMsg(res?.error || 'Could not update password.')
              }
            }}
          >
            Update Password
          </button>
          {credMsg && <span style={{ fontSize: 12, fontWeight: 700 }}>{credMsg}</span>}
        </div>
      )}

      {/* Navigation Tabs */}
      <div
        className="admin-tabs"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 8,
          marginBottom: 24,
          paddingBottom: 14,
          borderBottom: '1.5px solid #E5E5E5',
        }}
      >
        {tabs.map((item) => {
          const Icon = item.icon
          const active = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              className={active ? 'admin-tab active' : 'admin-tab'}
              onClick={() => setTab(item.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 7,
                height: 40,
                padding: '0 16px',
                borderRadius: 999,
                fontSize: 13,
                fontWeight: 700,
                lineHeight: 1,
                whiteSpace: 'nowrap',
                cursor: 'pointer',
              }}
            >
              <Icon size={15} /> {item.label}
            </button>
          )
        })}
      </div>

      {/* TAB 1: OVERVIEW & ANALYTICS */}
      {tab === 'dashboard' && (
        <div style={{ display: 'grid', gap: 20 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: 14,
            }}
          >
            {[
              { label: 'TODAY REVENUE', value: `₹${stats.dailyRevenue.toLocaleString('en-IN')}`, sub: `${stats.dailyOrders} orders today`, accent: '#FFD400' },
              { label: 'MONTHLY REVENUE', value: `₹${stats.monthlyRevenue.toLocaleString('en-IN')}`, sub: `${stats.monthlyOrders} orders this month`, accent: '#111111' },
              { label: 'YEARLY REVENUE', value: `₹${stats.yearlyRevenue.toLocaleString('en-IN')}`, sub: `${stats.yearlyOrders} orders this year`, accent: '#111111' },
              { label: 'AVG ORDER VALUE', value: `₹${stats.avgOrderValue.toLocaleString('en-IN')}`, sub: `${stats.totalOrders} total orders`, accent: '#111111' },
            ].map((kpi, i) => (
              <div
                key={kpi.label}
                style={{
                  ...cardBoxStyle,
                  background: i === 0 ? '#FFFBEB' : '#FFFFFF',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: 0.8, color: '#555555' }}>
                  {kpi.label}
                </span>
                <strong style={{ fontSize: 28, fontFamily: 'Oswald, sans-serif', color: '#111111' }}>
                  {kpi.value}
                </strong>
                <small style={{ fontSize: 12, color: '#666666' }}>{kpi.sub}</small>
              </div>
            ))}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: 20,
            }}
          >
            <div style={cardBoxStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div>
                  <span style={{ fontSize: 11, fontWeight: 800, color: '#666666', letterSpacing: 0.8 }}>
                    BEST-SELLING PRODUCT
                  </span>
                  <h3 style={{ margin: '2px 0 0', fontSize: 18 }}>Top Performing Style</h3>
                </div>
                <Award size={22} />
              </div>

              {bestSellers.topProduct ? (
                <div
                  style={{
                    background: '#F7F7F7',
                    border: '1px solid #E5E5E5',
                    borderRadius: 10,
                    padding: 14,
                    marginBottom: 16,
                  }}
                >
                  <span
                    style={{
                      display: 'inline-block',
                      background: '#FFD400',
                      color: '#111111',
                      fontSize: 10,
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: 999,
                      marginBottom: 6,
                    }}
                  >
                    #1 BEST SELLER
                  </span>
                  <h4 style={{ margin: '0 0 4px', fontSize: 17 }}>{bestSellers.topProduct.name}</h4>
                  <p style={{ margin: '0 0 10px', fontSize: 13, color: '#444444' }}>
                    <strong>{bestSellers.topProduct.unitsSold}</strong> units sold ·{' '}
                    <strong>₹{bestSellers.topProduct.revenue.toLocaleString('en-IN')}</strong> revenue ({bestSellers.topProduct.category})
                  </p>
                  <div style={{ fontSize: 12, background: '#FFFFFF', padding: 10, borderRadius: 8, border: '1px solid #E5E5E5' }}>
                    <strong>Smart Suggestion:</strong> {bestSellers.suggestion}
                  </div>
                </div>
              ) : (
                <p style={{ color: '#666666', fontSize: 13 }}>No sales recorded yet.</p>
              )}

              <div style={{ display: 'grid', gap: 10 }}>
                {bestSellers.topList.map((item, idx) => {
                  const pct = bestSellers.topProduct
                    ? Math.round((item.unitsSold / bestSellers.topProduct.unitsSold) * 100)
                    : 0
                  return (
                    <div key={item.id}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                        <span>0{idx + 1}. {item.name}</span>
                        <span>{item.unitsSold} sold · ₹{item.revenue.toLocaleString('en-IN')}</span>
                      </div>
                      <div style={{ height: 8, background: '#EAEAEA', borderRadius: 999, overflow: 'hidden', border: '1px solid #D4D4D4' }}>
                        <div style={{ width: `${pct}%`, height: '100%', background: '#FFD400', borderRadius: 999 }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div style={{ ...cardBoxStyle, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <div>
                    <span style={{ fontSize: 11, fontWeight: 800, color: '#666666', letterSpacing: 0.8 }}>
                      6-MONTH PERFORMANCE
                    </span>
                    <h3 style={{ margin: '2px 0 0', fontSize: 18 }}>Monthly Revenue Trend</h3>
                  </div>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '5px 10px',
                      borderRadius: 999,
                      background: '#FFFBEB',
                      border: '1px solid #111111',
                      fontSize: 11,
                      fontWeight: 800,
                    }}
                  >
                    <TrendingUp size={14} /> 6M
                  </div>
                </div>

                {/* 6-Month Summary Strip */}
                {(() => {
                  const sixMonthTotal = stats.monthlySeries.reduce((s, m) => s + m.revenue, 0)
                  const sixMonthOrders = stats.monthlySeries.reduce((s, m) => s + m.orders, 0)
                  const peakBucket = stats.monthlySeries.reduce(
                    (best, m) => (m.revenue > best.revenue ? m : best),
                    stats.monthlySeries[0] || { label: '-', revenue: 0 }
                  )
                  return (
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, 1fr)',
                        gap: 8,
                        marginBottom: 18,
                      }}
                    >
                      <div style={{ background: '#F7F7F7', borderRadius: 8, padding: '8px 10px', border: '1px solid #E5E5E5' }}>
                        <span style={{ display: 'block', fontSize: 10, fontWeight: 700, color: '#666666' }}>6M TOTAL</span>
                        <strong style={{ fontSize: 14 }}>₹{sixMonthTotal.toLocaleString('en-IN')}</strong>
                      </div>
                      <div style={{ background: '#F7F7F7', borderRadius: 8, padding: '8px 10px', border: '1px solid #E5E5E5' }}>
                        <span style={{ display: 'block', fontSize: 10, fontWeight: 700, color: '#666666' }}>ORDERS</span>
                        <strong style={{ fontSize: 14 }}>{sixMonthOrders}</strong>
                      </div>
                      <div style={{ background: '#FFFBEB', borderRadius: 8, padding: '8px 10px', border: '1px solid #FDE047' }}>
                        <span style={{ display: 'block', fontSize: 10, fontWeight: 700, color: '#666666' }}>PEAK MONTH</span>
                        <strong style={{ fontSize: 14 }}>{peakBucket.label}</strong>
                      </div>
                    </div>
                  )
                })()}
              </div>

              {/* Bar Chart Area with Baseline & Grid */}
              <div style={{ position: 'relative', paddingTop: 10 }}>
                <div
                  style={{
                    position: 'relative',
                    height: 190,
                    display: 'grid',
                    gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
                    gap: 10,
                    alignItems: 'end',
                    borderBottom: '2px solid #111111',
                    padding: '0 4px',
                  }}
                >
                  {/* Subtle horizontal grid lines */}
                  <div style={{ position: 'absolute', inset: '0 0 0 0', pointerEvents: 'none', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div style={{ borderTop: '1px dashed #E5E5E5' }} />
                    <div style={{ borderTop: '1px dashed #E5E5E5' }} />
                    <div />
                  </div>

                  {stats.monthlySeries.map((bucket) => {
                    const rawPct = maxMonthlyRevenue > 0 ? Math.round((bucket.revenue / maxMonthlyRevenue) * 100) : 0
                    const barHeight = bucket.revenue > 0 ? Math.max(14, Math.round((rawPct / 100) * 150)) : 8
                    const isPeak = bucket.revenue > 0 && bucket.revenue === Math.max(...stats.monthlySeries.map((m) => m.revenue))
                    return (
                      <div
                        key={bucket.key}
                        style={{
                          position: 'relative',
                          zIndex: 1,
                          height: '100%',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'flex-end',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 800,
                            color: bucket.revenue > 0 ? '#111111' : '#9CA3AF',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          ₹{bucket.revenue > 0 ? bucket.revenue.toLocaleString('en-IN') : 0}
                        </span>
                        <div
                          title={`${bucket.label}: ₹${bucket.revenue.toLocaleString('en-IN')} (${bucket.orders} orders)`}
                          style={{
                            width: '100%',
                            maxWidth: 44,
                            height: barHeight,
                            background: isPeak ? '#FFD400' : bucket.revenue > 0 ? '#111111' : '#E5E5E5',
                            border: bucket.revenue > 0 ? '1.5px solid #111111' : '1px solid #D4D4D4',
                            borderBottom: 'none',
                            borderRadius: '8px 8px 0 0',
                            transition: 'height 0.25s ease',
                          }}
                        />
                      </div>
                    )
                  })}
                </div>

                {/* Month & Order Count Labels */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
                    gap: 10,
                    padding: '8px 4px 0',
                    textAlign: 'center',
                  }}
                >
                  {stats.monthlySeries.map((bucket) => (
                    <div key={bucket.key}>
                      <div style={{ fontSize: 12, fontWeight: 800, color: '#111111' }}>{bucket.label}</div>
                      <div style={{ fontSize: 10, color: '#666666', fontWeight: 600 }}>
                        {bucket.orders} {bucket.orders === 1 ? 'ord' : 'ords'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ORDERS & CUSTOMERS */}
      {tab === 'customers' && (
        <div style={cardBoxStyle}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 18 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', flex: 1 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  border: '1.5px solid #111111',
                  borderRadius: 999,
                  padding: '0 14px',
                  height: 40,
                  boxSizing: 'border-box',
                  flex: '1 1 220px',
                  maxWidth: 320,
                  background: '#FFFFFF',
                }}
              >
                <Search size={15} style={{ flexShrink: 0 }} />
                <input
                  type="search"
                  className="admin-search-input"
                  placeholder="Search customer, phone, order ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{ border: 'none', outline: 'none', fontSize: 13, width: '100%', minWidth: 0, background: 'transparent' }}
                />
              </div>
              <div ref={statusRef} style={{ position: 'relative' }}>
                <button
                  type="button"
                  aria-label="Filter orders by status"
                  aria-expanded={statusOpen}
                  aria-haspopup="listbox"
                  onClick={() => setStatusOpen((v) => !v)}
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
                    fontWeight: 700,
                    lineHeight: 1,
                    whiteSpace: 'nowrap',
                    cursor: 'pointer',
                  }}
                >
                  <span>{statusFilter === 'All' ? 'All Statuses' : statusFilter}</span>
                  <ChevronDown
                    size={14}
                    style={{
                      transform: statusOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.15s ease',
                      flexShrink: 0,
                    }}
                  />
                </button>

                {statusOpen && (
                  <div
                    role="listbox"
                    aria-label="Order status filter options"
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 6px)',
                      left: 0,
                      minWidth: 165,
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
                    {['All', ...ORDER_STATUSES].map((st) => {
                      const selected = statusFilter === st
                      return (
                        <button
                          key={st}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onClick={() => {
                            setStatusFilter(st)
                            setStatusOpen(false)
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
                          <span>{st === 'All' ? 'All Statuses' : st}</span>
                          {selected && <Check size={14} />}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              {onRefreshOrders && (
                <button
                  type="button"
                  onClick={onRefreshOrders}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '10px 14px',
                    borderRadius: 999,
                    border: '1.5px solid #111111',
                    background: '#FFFFFF',
                    color: '#111111',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <RefreshCw size={14} /> Refresh
                </button>
              )}
              <button
                type="button"
                className="btn-primary-yellow"
                style={{ padding: '10px 16px', fontSize: 12 }}
                onClick={() => setShowManualForm((v) => !v)}
              >
                <PlusCircle size={15} /> {showManualForm ? 'Close Form' : 'Add Store Order'}
              </button>
            </div>
          </div>

          {showManualForm && (
            <form
              onSubmit={handleManualOrderSubmit}
              noValidate
              style={{
                background: '#F7F7F7',
                border: '1.5px solid #111111',
                borderRadius: 12,
                padding: 16,
                marginBottom: 18,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                gap: 10,
              }}
            >
              <input type="text" placeholder="Customer Name *" value={mName} onChange={(e) => setMName(e.target.value)} required style={inputStyle} />
              <input
                type="tel"
                inputMode="tel"
                placeholder="Phone Number *"
                value={mPhone}
                onChange={(e) => {
                  setMPhone(e.target.value)
                  if (mError) setMError('')
                }}
                required
                style={inputStyle}
              />
              <input
                type="text"
                placeholder="Address"
                value={mAddress}
                onChange={(e) => {
                  setMAddress(e.target.value)
                  if (mError) setMError('')
                }}
                style={inputStyle}
              />
              <select value={mProductId} onChange={(e) => setMProductId(e.target.value)} style={inputStyle}>
                {catalogProducts.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} — ₹{p.price}</option>
                ))}
              </select>
              <select value={mSize} onChange={(e) => setMSize(e.target.value)} style={inputStyle}>
                {SIZES.map((s) => (
                  <option key={s} value={s}>Size {s}</option>
                ))}
              </select>
              <input type="number" min={1} max={20} value={mQty} onChange={(e) => setMQty(e.target.value)} aria-label="Quantity" style={inputStyle} />
              <select value={mQuality} onChange={(e) => setMQuality(e.target.value)} style={inputStyle}>
                {QUALITY_OPTIONS.map((q) => (
                  <option key={q} value={q}>{q}</option>
                ))}
              </select>
              <select value={mPayment} onChange={(e) => setMPayment(e.target.value)} style={inputStyle}>
                <option value="Cash / Store Counter">Cash / Store Counter</option>
                <option value="UPI">UPI</option>
                <option value="WhatsApp Order">WhatsApp Order</option>
              </select>
              <button type="submit" className="btn-primary-yellow" style={{ padding: '10px 14px', fontSize: 12 }}>
                Save Order
              </button>
              {mError && (
                <p style={{ gridColumn: '1 / -1', margin: 0, color: '#dc2626', fontSize: 12, fontWeight: 600 }} role="alert">
                  {mError}
                </p>
              )}
            </form>
          )}

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '2px solid #111111' }}>
                  <th style={{ padding: '10px 8px' }}>Order / Date</th>
                  <th style={{ padding: '10px 8px' }}>Customer</th>
                  <th style={{ padding: '10px 8px' }}>Phone</th>
                  <th style={{ padding: '10px 8px' }}>Address</th>
                  <th style={{ padding: '10px 8px' }}>Items</th>
                  <th style={{ padding: '10px 8px' }}>Amount</th>
                  <th style={{ padding: '10px 8px' }}>Status &amp; Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.id} style={{ borderBottom: '1px solid #E5E5E5' }}>
                    <td style={{ padding: '12px 8px', verticalAlign: 'top' }}>
                      <strong style={{ display: 'block' }}>{order.id}</strong>
                      <small style={{ color: '#666666' }}>{new Date(order.createdAt).toLocaleDateString('en-IN')}</small>
                    </td>
                    <td style={{ padding: '12px 8px', verticalAlign: 'top' }}>
                      <strong>{order.customerName}</strong>
                    </td>
                    <td style={{ padding: '12px 8px', verticalAlign: 'top', whiteSpace: 'nowrap' }}>{order.phone}</td>
                    <td style={{ padding: '12px 8px', verticalAlign: 'top', maxWidth: 200 }}>{order.address}</td>
                    <td style={{ padding: '12px 8px', verticalAlign: 'top' }}>
                      {order.items.map((item, idx) => (
                        <div key={idx} style={{ fontSize: 12 }}>
                          {item.name} ({item.size}) × {item.qty}
                        </div>
                      ))}
                    </td>
                    <td style={{ padding: '12px 8px', verticalAlign: 'top', whiteSpace: 'nowrap' }}>
                      <strong style={{ display: 'block' }}>₹{order.total.toLocaleString('en-IN')}</strong>
                      <small style={{ color: '#666666' }}>{order.paymentMethod}</small>
                    </td>
                    <td style={{ padding: '12px 8px', verticalAlign: 'top' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <select
                          value={order.status}
                          onChange={(e) => onUpdateOrderStatus(order.id, e.target.value)}
                          style={{ ...inputStyle, width: 120, padding: '6px 8px', fontSize: 12, fontWeight: 700 }}
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                        <a
                          href={buildWhatsAppOrderUrl({ ...order, orderId: order.id })}
                          target="_blank"
                          rel="noreferrer"
                          title="Send update via WhatsApp"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: 32,
                            height: 32,
                            borderRadius: 8,
                            background: '#16A34A',
                            color: '#FFFFFF',
                          }}
                        >
                          <MessageCircle size={15} />
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: POS & GST BILLING */}
      {tab === 'pos' && <PosInvoice inventory={inventory} onConfirmSale={handlePosSale} />}

      {tab === 'marketing' && <AdminMarketingPanel />}

      {/* TAB 4: CATALOG & OFFERS */}
      {tab === 'catalog' && (
        <div style={{ display: 'grid', gap: 20 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
            <form onSubmit={handleAddProduct} style={cardBoxStyle}>
              <h3 style={{ margin: '0 0 14px', display: 'flex', alignItems: 'center', gap: 8, fontSize: 18 }}>
                <Package size={18} /> Add New Product
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
                <input required placeholder="Product Name *" value={pName} onChange={(e) => setPName(e.target.value)} style={inputStyle} />
                <select value={pCategory} onChange={(e) => setPCategory(e.target.value)} style={inputStyle}>
                  <option value="Shirt">Shirt</option>
                  <option value="Pant">Pant</option>
                  <option value="T-Shirt">T-Shirt</option>
                  <option value="Combo">Combo</option>
                </select>
                <input type="number" required placeholder="Selling Price (₹)" value={pPrice} onChange={(e) => setPPrice(e.target.value)} style={inputStyle} />
                <input type="number" placeholder="Opening Stock" value={pStock} onChange={(e) => setPStock(e.target.value)} style={inputStyle} />
                <input placeholder="HSN Code (e.g. 6205)" value={pHsn} onChange={(e) => setPHsn(e.target.value)} style={inputStyle} />
                <select value={pGst} onChange={(e) => setPGst(e.target.value)} style={inputStyle}>
                  <option value="5">GST 5%</option>
                  <option value="12">GST 12%</option>
                </select>
                <input placeholder="Badge (e.g. New Drop)" value={pBadge} onChange={(e) => setPBadge(e.target.value)} style={inputStyle} />
                <input placeholder="Image URL (optional)" value={pImage} onChange={(e) => { setPImage(e.target.value); setPImageError('') }} style={inputStyle} />
              </div>

              <div
                style={{
                  marginTop: 10,
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: 12,
                  padding: 10,
                  borderRadius: 10,
                  background: '#F7F7F7',
                  border: '1px dashed #111111',
                }}
              >
                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '8px 14px',
                    borderRadius: 999,
                    background: '#111111',
                    color: '#FFFFFF',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <ImagePlus size={14} /> Upload Product Image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleProductImageUpload}
                    style={{ display: 'none' }}
                  />
                </label>

                {pImage ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <img
                      src={pImage}
                      alt="Product preview"
                      style={{
                        width: 52,
                        height: 52,
                        objectFit: 'cover',
                        borderRadius: 8,
                        border: '1.5px solid #111111',
                      }}
                    />
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#16A34A' }}>
                      Image ready
                    </span>
                    <button
                      type="button"
                      onClick={() => setPImage('')}
                      aria-label="Clear image"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        border: '1px solid #111111',
                        background: '#FFFFFF',
                        cursor: 'pointer',
                      }}
                    >
                      <X size={13} />
                    </button>
                  </div>
                ) : (
                  <span style={{ fontSize: 12, color: '#555555' }}>
                    Upload a JPG/PNG/WebP photo or paste an image URL above.
                  </span>
                )}
                {pImageError && (
                  <span style={{ fontSize: 12, color: '#DC2626', fontWeight: 600 }}>
                    {pImageError}
                  </span>
                )}
              </div>
              <input placeholder="Short description..." value={pDesc} onChange={(e) => setPDesc(e.target.value)} style={{ ...inputStyle, marginTop: 10 }} />
              <button type="submit" className="btn-primary-yellow" style={{ marginTop: 12, padding: '10px 18px', fontSize: 12 }}>
                + Add Product to Store &amp; POS
              </button>
            </form>

            <form onSubmit={handleAddOffer} style={cardBoxStyle}>
              <h3 style={{ margin: '0 0 14px', display: 'flex', alignItems: 'center', gap: 8, fontSize: 18 }}>
                <Tag size={18} /> Create Offer Banner
              </h3>
              <div style={{ display: 'grid', gap: 10 }}>
                <input required placeholder="Offer Title (e.g. Diwali Combo Offer) *" value={oTitle} onChange={(e) => setOTitle(e.target.value)} style={inputStyle} />
                <input placeholder="Offer Details (e.g. Flat 20% OFF on Shirts)" value={oSubtitle} onChange={(e) => setOSubtitle(e.target.value)} style={inputStyle} />
                <input placeholder="Badge (e.g. FLAT 20% OFF)" value={oBadge} onChange={(e) => setOBadge(e.target.value)} style={inputStyle} />
              </div>
              <button type="submit" className="btn-secondary-black" style={{ marginTop: 12, padding: '10px 18px', fontSize: 12 }}>
                + Publish Offer
              </button>

              <div style={{ display: 'grid', gap: 8, marginTop: 16 }}>
                {offers.map((o) => (
                  <div
                    key={o.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      padding: '10px 12px',
                      borderRadius: 10,
                      background: '#F7F7F7',
                      border: '1px solid #E5E5E5',
                    }}
                  >
                    <div>
                      <span style={{ fontSize: 10, fontWeight: 800, padding: '2px 7px', borderRadius: 4, background: '#FFD400', color: '#111111', marginRight: 8 }}>
                        {o.badge}
                      </span>
                      <strong style={{ fontSize: 13 }}>{o.title}</strong>
                      <div style={{ fontSize: 12, color: '#555555', marginTop: 2 }}>{o.subtitle}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                      <button
                        type="button"
                        onClick={() => toggleOffer(o.id)}
                        style={{
                          padding: '5px 10px',
                          borderRadius: 6,
                          border: '1px solid #111111',
                          background: o.active ? '#16A34A' : '#E5E5E5',
                          color: o.active ? '#FFFFFF' : '#111111',
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {o.active ? 'Active' : 'Paused'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteOffer(o.id)}
                        aria-label="Delete offer"
                        style={{
                          padding: '5px 8px',
                          borderRadius: 6,
                          border: '1px solid #DC2626',
                          background: '#FEE2E2',
                          color: '#DC2626',
                          cursor: 'pointer',
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </form>
          </div>

          <div style={cardBoxStyle}>
            <h3 style={{ margin: '0 0 12px', fontSize: 18 }}>Catalog Products ({catalogProducts.length})</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 10, maxHeight: 320, overflowY: 'auto' }}>
              {catalogProducts.map((p) => (
                <div
                  key={p.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: '#F7F7F7',
                    border: '1px solid #E5E5E5',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <img
                      src={p.image}
                      alt={p.name}
                      style={{
                        width: 42,
                        height: 42,
                        objectFit: 'cover',
                        borderRadius: 8,
                        border: '1px solid #CCCCCC',
                        flexShrink: 0,
                      }}
                    />
                    <div>
                      <strong style={{ display: 'block', fontSize: 13 }}>{p.name}</strong>
                      <span style={{ fontSize: 12, color: '#555555' }}>{p.category} · {p.priceLabel}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteProduct(p.id)}
                    style={{
                      padding: '5px 10px',
                      borderRadius: 6,
                      border: '1px solid #DC2626',
                      background: '#FEE2E2',
                      color: '#DC2626',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: CUSTOMER FEEDBACK */}
      {tab === 'feedback' && (
        <div style={cardBoxStyle}>
          <div style={{ marginBottom: 16 }}>
            <span style={{ fontSize: 11, fontWeight: 800, color: '#666666', letterSpacing: 0.8 }}>
              CUSTOMER VOICE
            </span>
            <h3 style={{ margin: '4px 0 0', fontSize: 20 }}>
              Feedback &amp; Reviews · Avg {avgRating} ★ ({feedbackList.length})
            </h3>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14 }}>
            {feedbackList.map((fb) => {
              const draft =
                noteDrafts[fb.id] !== undefined ? noteDrafts[fb.id] : fb.adminNote || ''
              return (
                <div
                  key={fb.id}
                  style={{
                    background: '#F7F7F7',
                    border: '1.5px solid #111111',
                    borderRadius: 12,
                    padding: 16,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <strong>{fb.customerName}</strong>
                      <small style={{ color: '#666666' }}> · {fb.phone}</small>
                    </div>
                    <span style={{ color: '#D97706', fontWeight: 700 }}>
                      {'★'.repeat(fb.rating)}{'☆'.repeat(5 - fb.rating)}
                    </span>
                  </div>
                  <small style={{ color: '#555555', fontSize: 12 }}>
                    Product: {fb.productName} · {new Date(fb.createdAt).toLocaleDateString('en-IN')}
                  </small>
                  <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5 }}>{fb.comment}</p>

                  <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 6 }}>
                    <input
                      type="text"
                      placeholder="Write admin reply..."
                      value={draft}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({
                          ...prev,
                          [fb.id]: e.target.value,
                        }))
                      }
                      style={{ ...inputStyle, flex: 1, padding: '8px 10px' }}
                    />
                    <button
                      type="button"
                      className="btn-primary-yellow"
                      style={{ padding: '8px 12px', fontSize: 12, whiteSpace: 'nowrap' }}
                      onClick={() =>
                        onUpdateFeedback(fb.id, {
                          adminNote: draft,
                          reviewed: true,
                        })
                      }
                    >
                      <Check size={14} /> {fb.reviewed ? 'Update' : 'Reply'}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* TAB 6: STORE & INTEGRATIONS (No PayPal) */}
      {tab === 'integrations' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
          <form style={cardBoxStyle} onSubmit={handleIntegrationSave}>
            <span style={{ fontSize: 11, fontWeight: 800, color: '#666666', letterSpacing: 0.8 }}>
              BACKEND CONNECTIONS
            </span>
            <h3 style={{ margin: '4px 0 14px', fontSize: 18 }}>Firebase · Supabase · Local MongoDB</h3>

            <div style={{ display: 'grid', gap: 12 }}>
              <label style={{ fontSize: 12, fontWeight: 700, display: 'grid', gap: 5 }}>
                Active Sync Mode
                <select
                  value={configDraft.activeBackend}
                  onChange={(e) => setConfigDraft((prev) => ({ ...prev, activeBackend: e.target.value }))}
                  style={inputStyle}
                >
                  <option value="localStorage">Browser Local Storage (Offline Ready)</option>
                  <option value="firebase">Firebase Firestore</option>
                  <option value="supabase">Supabase Postgres</option>
                  <option value="mongodb">MongoDB (Local)</option>
                </select>
              </label>
              <label style={{ fontSize: 12, fontWeight: 700, display: 'grid', gap: 5 }}>
                Firebase Project ID
                <input
                  type="text"
                  value={configDraft.firebaseProjectId}
                  onChange={(e) => setConfigDraft((prev) => ({ ...prev, firebaseProjectId: e.target.value }))}
                  style={inputStyle}
                />
              </label>
              <label style={{ fontSize: 12, fontWeight: 700, display: 'grid', gap: 5 }}>
                Supabase URL
                <input
                  type="text"
                  value={configDraft.supabaseUrl}
                  onChange={(e) => setConfigDraft((prev) => ({ ...prev, supabaseUrl: e.target.value }))}
                  style={inputStyle}
                />
              </label>
              <label style={{ fontSize: 12, fontWeight: 700, display: 'grid', gap: 5 }}>
                MongoDB Local URI
                <input
                  type="text"
                  value={configDraft.mongodbUri}
                  onChange={(e) => setConfigDraft((prev) => ({ ...prev, mongodbUri: e.target.value }))}
                  style={inputStyle}
                />
              </label>
            </div>

            <button type="submit" className="btn-primary-yellow" style={{ marginTop: 14, padding: '10px 18px', fontSize: 12 }}>
              Save Connector Settings
            </button>
            {configSavedMsg && (
              <p style={{ color: '#16A34A', fontSize: 12, fontWeight: 700, marginTop: 8 }}>
                Backend configuration saved.
              </p>
            )}
          </form>

          <div style={cardBoxStyle}>
            <span style={{ fontSize: 11, fontWeight: 800, color: '#666666', letterSpacing: 0.8 }}>
              STORE CHANNELS &amp; BACKUP
            </span>
            <h3 style={{ margin: '4px 0 14px', fontSize: 18 }}>Google Maps · WhatsApp</h3>

            <div style={{ display: 'grid', gap: 10 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  padding: 12,
                  borderRadius: 10,
                  background: '#F7F7F7',
                  border: '1px solid #E5E5E5',
                }}
              >
                <div>
                  <strong style={{ display: 'block', fontSize: 13 }}>Google Maps Store Location</strong>
                  <small style={{ color: '#555555' }}>{SHOP_INFO.shortLocation}</small>
                </div>
                <a
                  href={SHOP_INFO.mapUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-outline-black"
                  style={{ padding: '6px 12px', fontSize: 11 }}
                >
                  Open Map <ExternalLink size={12} />
                </a>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  padding: 12,
                  borderRadius: 10,
                  background: '#F7F7F7',
                  border: '1px solid #E5E5E5',
                }}
              >
                <div>
                  <strong style={{ display: 'block', fontSize: 13 }}>WhatsApp Business Dispatch</strong>
                  <small style={{ color: '#555555' }}>{SHOP_INFO.phoneDisplay}</small>
                </div>
                <a
                  href={`https://wa.me/${SHOP_INFO.whatsappNumber}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-outline-black"
                  style={{ padding: '6px 12px', fontSize: 11 }}
                >
                  Test Chat <ExternalLink size={12} />
                </a>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 18 }}>
              <button
                type="button"
                className="btn-primary-yellow"
                onClick={() => {
                  const header = 'Order ID,Customer,Phone,Status,Payment,Total,Date\n'
                  const rows = orders
                    .map((o) =>
                      [
                        o.id,
                        `"${String(o.customerName || '').replace(/"/g, '""')}"`,
                        `"${String(o.phone || '')}"`,
                        o.status,
                        o.paymentMethod,
                        o.total,
                        o.createdAt,
                      ].join(',')
                    )
                    .join('\n')
                  const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' })
                  const url = URL.createObjectURL(blob)
                  const a = document.createElement('a')
                  a.href = url
                  a.download = `vip-menswear-sales-${new Date().toISOString().slice(0, 10)}.csv`
                  a.click()
                  URL.revokeObjectURL(url)
                }}
                style={{ fontSize: 12 }}
              >
                <Download size={14} /> Export Sales CSV
              </button>
              <button type="button" className="btn-outline-black" onClick={handleExportJson} style={{ fontSize: 12 }}>
                <Download size={14} /> Export JSON Backup
              </button>
              <button
                type="button"
                onClick={onResetDemoData}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '9px 14px',
                  borderRadius: 999,
                  border: '1.5px solid #DC2626',
                  background: '#FEE2E2',
                  color: '#DC2626',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <RotateCcw size={14} /> Reset Demo Data
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
