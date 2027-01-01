import { useEffect, useMemo, useState } from 'react'
import {
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  Search,
  MessageCircle,
  CheckCircle2,
  Star,
  MapPin,
  CreditCard,
  PackageCheck,
} from 'lucide-react'
import {
  CATEGORIES,
  PRODUCTS,
  QUALITY_OPTIONS,
  SHOP_INFO,
  SIZES,
} from '../data/storeData'
import {
  buildWhatsAppOrderUrl,
  buildWhatsAppProductUrl,
  loadInventory,
  loadOffers,
  loadProducts,
} from '../services/storeStorage'
import {
  validateAddress,
  validatePhone,
} from '../utils/validation'
import {
  deleteAddressFromDb,
  fetchAddressesFromDb,
  isSupabaseConfigured,
  resetCustomerPassword,
  signInCustomer,
  signUpCustomer,
  upsertAddressInDb,
  validateCouponInDb,
} from '../services/supabaseDb'

export default function CustomerPortal({
  cart,
  onAddToCart,
  onUpdateCartQty,
  onRemoveCartItem,
  onPlaceOrder,
  onCancelOrder,
  orders,
  feedbackList,
  onSubmitFeedback,
  activeTab,
  onChangeTab,
  customerUser,
  onCustomerAuthSuccess,
  myOrderIds = [],
  products: propProducts,
  offers: propOffers,
  wishlist = [],
  onToggleWishlist,
  storeSettings = { delivery_charge: 49, free_delivery_above: 999, cod_enabled: true },
}) {
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [productChoices, setProductChoices] = useState({})

  // Checkout state
  const [customerName, setCustomerName] = useState(customerUser?.fullName || '')
  const [phone, setPhone] = useState(customerUser?.phone || '')
  const [address, setAddress] = useState(customerUser?.address || '')
  const [quality, setQuality] = useState(QUALITY_OPTIONS[0])
  const [paymentMethod, setPaymentMethod] = useState('WhatsApp Order')
  const [paymentRef, setPaymentRef] = useState('')
  const [upiCopied, setUpiCopied] = useState(false)
  const [checkoutError, setCheckoutError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({ phone: '', address: '' })
  const [lastOrder, setLastOrder] = useState(null)

  // Coupon & delivery state
  const [couponInput, setCouponInput] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState(null)
  const [couponMsg, setCouponMsg] = useState('')
  const [couponBusy, setCouponBusy] = useState(false)

  // Customer Auth & Addresses state
  const [authMode, setAuthMode] = useState('login')
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [authFullName, setAuthFullName] = useState('')
  const [authPhone, setAuthPhone] = useState('')
  const [authMsg, setAuthMsg] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [savedAddresses, setSavedAddresses] = useState([])
  const [newAddrLabel, setNewAddrLabel] = useState('Home')
  const [newAddrLine, setNewAddrLine] = useState('')
  const [lastSavedCheckout, setLastSavedCheckout] = useState(() => {
    try {
      const raw = localStorage.getItem('vip_last_checkout_details')
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  })

  useEffect(() => {
    if (customerUser?.id && isSupabaseConfigured) {
      fetchAddressesFromDb(customerUser.id).then(setSavedAddresses)
    }
  }, [customerUser?.id])

  const phoneCheck = useMemo(() => validatePhone(phone, { required: true }), [phone])
  const addressCheck = useMemo(() => validateAddress(address, { required: true }), [address])
  const phoneDigitsCount = useMemo(() => {
    const d = phone.replace(/\D/g, '')
    if (d.startsWith('91') && d.length > 10) return d.slice(2).length
    if (d.startsWith('0') && d.length > 10) return d.slice(1).length
    return d.length
  }, [phone])

  // Order lookup state
  const [lookupPhone, setLookupPhone] = useState('')

  // Feedback form state
  const [fbName, setFbName] = useState(customerUser?.fullName || '')
  const [fbPhone, setFbPhone] = useState(customerUser?.phone || '')
  const [fbPhoneError, setFbPhoneError] = useState('')
  const [fbProduct, setFbProduct] = useState(PRODUCTS[0].name)
  const [fbRating, setFbRating] = useState(5)
  const [fbComment, setFbComment] = useState('')
  const [fbSuccess, setFbSuccess] = useState(false)

  useEffect(() => {
    if (customerUser) {
      setCustomerName((prev) => prev || customerUser.fullName)
      setPhone((prev) => prev || customerUser.phone)
      setAddress((prev) => prev || customerUser.address)
      setFbName((prev) => prev || customerUser.fullName)
      setFbPhone((prev) => prev || customerUser.phone)
    }
  }, [customerUser])

  const products = useMemo(
    () => (propProducts && propProducts.length ? propProducts : loadProducts(PRODUCTS)),
    [propProducts]
  )
  const inventory = useMemo(() => loadInventory(PRODUCTS), [])
  const activeOffers = useMemo(
    () => (propOffers && propOffers.length ? propOffers : loadOffers()).filter((o) => o.active),
    [propOffers]
  )

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return products.filter((item) => {
      const catMatch = selectedCategory === 'All' || item.category === selectedCategory
      const queryMatch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      return catMatch && queryMatch
    })
  }, [products, selectedCategory, searchQuery])

  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0),
    [cart]
  )

  const couponDiscount = appliedCoupon?.discount ? Number(appliedCoupon.discount) : 0
  const discountedSubtotal = Math.max(0, cartTotal - couponDiscount)
  const deliveryCharge =
    cart.length === 0
      ? 0
      : discountedSubtotal >= Number(storeSettings?.free_delivery_above ?? 999)
        ? 0
        : Number(storeSettings?.delivery_charge ?? 49)
  const finalPayable = discountedSubtotal + deliveryCharge
  const razorpayConfigured = Boolean(import.meta.env.VITE_RAZORPAY_KEY_ID)

  async function handleApplyCoupon() {
    if (!couponInput.trim()) return
    setCouponBusy(true)
    setCouponMsg('')
    const res = await validateCouponInDb(couponInput.trim(), cartTotal)
    setCouponBusy(false)
    if (res?.valid) {
      setAppliedCoupon({ code: res.code, discount: res.discount })
      setCouponMsg(res.message)
    } else {
      setAppliedCoupon(null)
      setCouponMsg(res?.message || 'Invalid coupon code.')
    }
  }

  const upiId = (SHOP_INFO.upiId || '').trim()
  const upiDeepLink = useMemo(() => {
    if (!upiId || cartTotal <= 0) return ''
    const params = new URLSearchParams({
      pa: upiId,
      pn: SHOP_INFO.upiName || SHOP_INFO.legalName || 'VIP Menswear',
      am: String(cartTotal),
      cu: 'INR',
      tn: 'VIP Menswear Order',
    })
    return `upi://pay?${params.toString()}`
  }, [upiId, cartTotal])

  const upiQrUrl = upiDeepLink
    ? `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(upiDeepLink)}`
    : ''

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  )

  const matchingOrders = useMemo(() => {
    const q = lookupPhone.trim().replace(/\s+/g, '')
    if (!q) {
      if (customerUser) {
        const userPhone = (customerUser.phone || '').replace(/\s+/g, '')
        return orders.filter(
          (o) =>
            myOrderIds.includes(o.id) ||
            (userPhone && o.phone.replace(/\s+/g, '') === userPhone)
        )
      }
      return orders.filter((o) => myOrderIds.includes(o.id))
    }
    if (q.length < 4) return []
    const qDigits = q.replace(/\D/g, '')
    return orders.filter(
      (o) =>
        o.id.toLowerCase() === q.toLowerCase() ||
        (qDigits.length >= 6 && o.phone.replace(/\D/g, '').endsWith(qDigits))
    )
  }, [orders, lookupPhone, customerUser, myOrderIds])

  function maskPhone(raw = '') {
    const digits = raw.replace(/\D/g, '')
    if (digits.length < 4) return '******'
    return `******${digits.slice(-4)}`
  }

  function getChoice(product) {
    const saved = productChoices[product.id] || {}
    return {
      size: saved.size || 'L',
      variantIdx: saved.variantIdx ?? 0,
    }
  }

  function setChoice(productId, patch) {
    setProductChoices((prev) => ({
      ...prev,
      [productId]: { ...prev[productId], ...patch },
    }))
  }

  function handleCheckoutSubmit(e) {
    e.preventDefault()
    setCheckoutError('')

    if (cart.length === 0) {
      setCheckoutError('Please add at least one product to your bag first.')
      return
    }
    if (!customerName.trim()) {
      setCheckoutError('Please fill in your full name.')
      return
    }

    const phoneResult = validatePhone(phone, { required: true })
    const addressResult = validateAddress(address, { required: true })

    if (!phoneResult.valid || !addressResult.valid) {
      setFieldErrors({
        phone: phoneResult.valid ? '' : phoneResult.error,
        address: addressResult.valid ? '' : addressResult.error,
      })
      setCheckoutError('Please fix the highlighted customer details below.')
      return
    }

    setFieldErrors({ phone: '', address: '' })

    if (paymentMethod === 'UPI' && !upiId) {
      setCheckoutError('UPI ID is not configured yet. Please choose WhatsApp Order or Cash on Delivery.')
      return
    }
    if (paymentMethod === 'UPI' && !paymentRef.trim()) {
      setCheckoutError('Please enter your UPI Transaction / UTR Reference ID after paying.')
      return
    }
    if (paymentMethod === 'Razorpay' && !razorpayConfigured) {
      setCheckoutError('Razorpay credentials are not configured yet. Please choose WhatsApp Order, Cash on Delivery, or UPI.')
      return
    }
    setCheckoutError('')

    const created = onPlaceOrder({
      customerName: customerName.trim(),
      phone: phoneResult.value,
      address: addressResult.value,
      quality,
      paymentMethod,
      paymentRef: paymentMethod === 'UPI' ? paymentRef.trim() : undefined,
      couponCode: appliedCoupon?.code || undefined,
      subtotal: cartTotal,
      discountAmount: couponDiscount,
      deliveryCharge,
      items: cart.map((item) => ({
        productId: item.productId,
        name: item.name,
        size: item.size,
        qty: item.qty,
        unitPrice: item.unitPrice,
      })),
      total: finalPayable,
    })

    try {
      const savedPayload = {
        customerName: customerName.trim(),
        phone: phoneResult.value,
        address: addressResult.value,
      }
      localStorage.setItem('vip_last_checkout_details', JSON.stringify(savedPayload))
      setLastSavedCheckout(savedPayload)
    } catch {
      // ignore storage errors
    }

    setLastOrder(created)
    setAppliedCoupon(null)
    setCouponInput('')
    setCouponMsg('')
    setCustomerName('')
    setPhone('')
    setAddress('')
    setFieldErrors({ phone: '', address: '' })
    setPaymentRef('')
  }

  function handleFeedbackSubmit(e) {
    e.preventDefault()
    if (!fbName.trim() || !fbComment.trim()) return

    const fbPhoneResult = validatePhone(fbPhone, { required: false })
    if (!fbPhoneResult.valid) {
      setFbPhoneError(fbPhoneResult.error)
      return
    }
    setFbPhoneError('')

    onSubmitFeedback({
      customerName: fbName.trim(),
      phone: fbPhoneResult.value || 'Not provided',
      productName: fbProduct,
      rating: fbRating,
      comment: fbComment.trim(),
    })

    setFbName('')
    setFbPhone('')
    setFbPhoneError('')
    setFbComment('')
    setFbRating(5)
    setFbSuccess(true)
    setTimeout(() => setFbSuccess(false), 4000)
  }

  return (
    <section className="portal-section section" id="collections">
      <div className="portal-top-bar">
        <div>
          <div className="section-label">02 / CUSTOMER PORTAL &amp; CATALOG</div>
          <h2>
            SHOP THE COLLECTION<span>.</span>
          </h2>
          <p className="portal-subtitle">
            Everyday styles from <strong>{SHOP_INFO.priceRange}</strong> · Signature combos{' '}
            <strong>{SHOP_INFO.comboRange}</strong> · Store at {SHOP_INFO.location}
          </p>
        </div>

        <div className="portal-tabs" role="tablist" aria-label="Customer portal views">
          <button
            type="button"
            className={activeTab === 'catalog' ? 'portal-tab active' : 'portal-tab'}
            onClick={() => onChangeTab('catalog')}
          >
            Catalog ({products.length})
          </button>
          <button
            type="button"
            className={activeTab === 'checkout' ? 'portal-tab active' : 'portal-tab'}
            onClick={() => onChangeTab('checkout')}
          >
            <ShoppingBag size={14} /> Bag &amp; Checkout ({cartCount})
          </button>
          <button
            type="button"
            className={activeTab === 'wishlist' ? 'portal-tab active' : 'portal-tab'}
            onClick={() => onChangeTab('wishlist')}
          >
            Wishlist ({wishlist.length})
          </button>
          <button
            type="button"
            className={activeTab === 'account' ? 'portal-tab active' : 'portal-tab'}
            onClick={() => onChangeTab('account')}
          >
            {customerUser ? 'My Profile' : 'Sign In / Register'}
          </button>
          <button
            type="button"
            className={activeTab === 'orders' ? 'portal-tab active' : 'portal-tab'}
            onClick={() => onChangeTab('orders')}
          >
            <PackageCheck size={14} /> My Orders
          </button>
          <button
            type="button"
            className={activeTab === 'feedback' ? 'portal-tab active' : 'portal-tab'}
            onClick={() => onChangeTab('feedback')}
          >
            <Star size={14} /> Feedback
          </button>
        </div>
      </div>

      {activeTab === 'catalog' && (
        <>
          <div className="catalog-controls">
            <div className="category-pills">
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  className={
                    selectedCategory === category ? 'cat-pill active' : 'cat-pill'
                  }
                  onClick={() => setSelectedCategory(category)}
                >
                  {category}
                </button>
              ))}
            </div>
            <div className="search-wrap">
              <Search size={15} />
              <input
                type="search"
                placeholder="Search shirt, baggy, formal pant, combo..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search products"
              />
            </div>
          </div>

          {activeOffers.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.75rem', marginBottom: '1.25rem' }}>
              {activeOffers.map((offer) => (
                <div
                  key={offer.id}
                  style={{
                    padding: '0.85rem 1rem',
                    borderRadius: 10,
                    background: 'linear-gradient(135deg, rgba(250,204,21,0.14), rgba(250,204,21,0.04))',
                    border: '1px solid rgba(250,204,21,0.35)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  <span style={{ alignSelf: 'flex-start', fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', borderRadius: 4, background: '#facc15', color: '#111' }}>
                    {offer.badge}
                  </span>
                  <strong style={{ fontSize: '0.95rem' }}>{offer.title}</strong>
                  <span style={{ fontSize: '0.82rem', opacity: 0.85 }}>{offer.subtitle}</span>
                </div>
              ))}
            </div>
          )}

          <div className="product-grid">
            {filteredProducts.map((product) => {
              const choice = getChoice(product)
              const activeVariant = product.variants
                ? product.variants[choice.variantIdx]
                : null
              const activePrice = activeVariant ? activeVariant.price : product.price
              const displayName = activeVariant
                ? `${product.name} (${activeVariant.label})`
                : product.name

              return (
                <article className="product-card" key={product.id}>
                  <div className="product-photo">
                    <img src={product.image} alt={product.name} loading="lazy" />
                    <span className="product-cat">{product.category}</span>
                    {product.badge && (
                      <span className="product-badge">{product.badge}</span>
                    )}
                  </div>
                  <div className="product-body">
                    <div className="product-head">
                      <h3>{product.name}</h3>
                      <span className="product-price">{product.priceLabel}</span>
                    </div>
                    <p className="product-quality">{product.quality}</p>
                    {(() => {
                      const invItem = inventory.find((i) => i.id === product.id)
                      const stockQty = invItem ? invItem.stock : 15
                      return (
                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '3px 9px',
                            borderRadius: 6,
                            background: stockQty > 0 ? 'rgba(34, 197, 94, 0.14)' : 'rgba(239, 68, 68, 0.14)',
                            border: stockQty > 0 ? '1px solid rgba(34, 197, 94, 0.35)' : '1px solid rgba(239, 68, 68, 0.35)',
                            color: stockQty > 0 ? '#4ade80' : '#f87171',
                            fontSize: '0.76rem',
                            fontWeight: 600,
                            marginBottom: 6,
                          }}
                        >
                          {stockQty > 0 ? `Available Qty: ${stockQty} pcs` : 'Out of Stock'}
                        </div>
                      )
                    })()}
                    <p className="product-desc">{product.description}</p>

                    {product.variants && (
                      <div className="variant-row">
                        {product.variants.map((v, idx) => (
                          <button
                            key={v.label}
                            type="button"
                            className={
                              choice.variantIdx === idx
                                ? 'variant-btn active'
                                : 'variant-btn'
                            }
                            onClick={() => setChoice(product.id, { variantIdx: idx })}
                          >
                            {v.label} · ₹{v.price}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="size-row">
                      <span>Size:</span>
                      {SIZES.map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          className={
                            choice.size === sz ? 'size-btn active' : 'size-btn'
                          }
                          onClick={() => setChoice(product.id, { size: sz })}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>

                    <div className="product-actions">
                      <button
                        type="button"
                        className="add-bag-btn"
                        onClick={() =>
                          onAddToCart({
                            productId: product.id,
                            name: displayName,
                            size: choice.size,
                            unitPrice: activePrice,
                            image: product.image,
                          })
                        }
                      >
                        <ShoppingBag size={14} /> Add to Bag · ₹{activePrice}
                      </button>
                      <a
                        className="wa-mini-btn"
                        href={buildWhatsAppProductUrl(product, choice.size)}
                        target="_blank"
                        rel="noreferrer"
                        title="Order directly on WhatsApp"
                      >
                        <MessageCircle size={15} />
                      </a>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>

          {cartCount > 0 && (
            <div className="floating-bag-bar">
              <div>
                <strong>
                  {cartCount} {cartCount === 1 ? 'item' : 'items'} in your bag
                </strong>
                <span>Total: ₹{cartTotal.toLocaleString('en-IN')}</span>
              </div>
              <button
                type="button"
                className="gold-button compact-btn"
                onClick={() => onChangeTab('checkout')}
              >
                Proceed to Checkout <ShoppingBag size={15} />
              </button>
            </div>
          )}
        </>
      )}

      {activeTab === 'checkout' && (
        <div className="checkout-layout">
          <div className="portal-panel">
            <h3>Your Shopping Bag</h3>
            {cart.length === 0 ? (
              <div className="empty-box">
                <p>Your bag is currently empty.</p>
                <button
                  type="button"
                  className="gold-button compact-btn"
                  onClick={() => onChangeTab('catalog')}
                >
                  Browse Shirts, Pants &amp; Combos
                </button>
              </div>
            ) : (
              <>
                <div className="cart-list">
                  {cart.map((item, idx) => (
                    <div
                      className="cart-row"
                      key={`${item.productId}-${item.size}-${item.name}`}
                    >
                      <img src={item.image} alt={item.name} />
                      <div className="cart-info">
                        <strong>{item.name}</strong>
                        <span>
                          Size: {item.size} · ₹{item.unitPrice} each
                        </span>
                      </div>
                      <div className="qty-controls">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => onUpdateCartQty(idx, -1)}
                        >
                          <Minus size={13} />
                        </button>
                        <span>{item.qty}</span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => onUpdateCartQty(idx, 1)}
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                      <div className="cart-line-total">
                        ₹{(item.unitPrice * item.qty).toLocaleString('en-IN')}
                      </div>
                      <button
                        type="button"
                        className="remove-btn"
                        aria-label="Remove item"
                        onClick={() => onRemoveCartItem(idx)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="cart-summary-line">
                  <span>Order Subtotal</span>
                  <strong>₹{cartTotal.toLocaleString('en-IN')}</strong>
                </div>
              </>
            )}

            {lastOrder && (
              <div className="order-success-card">
                <div className="success-head">
                  <CheckCircle2 size={20} />
                  <div>
                    <strong>Order Confirmed — {lastOrder.id}</strong>
                    <p>
                      Saved to VIP Menswear Admin Portal ({lastOrder.paymentMethod})
                    </p>
                  </div>
                </div>
                <a
                  className="whatsapp inline-wa"
                  href={buildWhatsAppOrderUrl({
                    ...lastOrder,
                    orderId: lastOrder.id,
                  })}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MessageCircle size={16} /> Send Order Receipt via WhatsApp
                </a>
              </div>
            )}
          </div>

          <form className="portal-panel checkout-form" onSubmit={handleCheckoutSubmit} noValidate>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0 }}>Customer Details &amp; Payment</h3>
              {lastSavedCheckout && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomerName(lastSavedCheckout.customerName || '')
                    setPhone(lastSavedCheckout.phone || '')
                    setAddress(lastSavedCheckout.address || '')
                    setFieldErrors({ phone: '', address: '' })
                  }}
                  style={{
                    padding: '5px 10px',
                    fontSize: 11,
                    fontWeight: 700,
                    borderRadius: 999,
                    border: '1px solid #111111',
                    background: '#F4D500',
                    color: '#111111',
                    cursor: 'pointer',
                  }}
                >
                  Fill Last Used Details
                </button>
              )}
            </div>
            <label>
              Full Name *
              <input
                type="text"
                autoComplete="name"
                placeholder="e.g. Karthik Sundaram"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </label>
            <label>
              <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span>Phone Number (WhatsApp) *</span>
                {phone.trim() && (
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: phoneCheck.valid ? '#1b5e20' : '#777777',
                    }}
                  >
                    {phoneCheck.valid ? '✓ Verified' : `${Math.min(phoneDigitsCount, 10)}/10 digits`}
                  </span>
                )}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  style={{
                    padding: '10px 12px',
                    borderRadius: 8,
                    border: '1.5px solid #111111',
                    background: '#F5F5F5',
                    fontWeight: 700,
                    fontSize: 13,
                    flexShrink: 0,
                  }}
                >
                  +91
                </span>
                <input
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={15}
                  placeholder="98765 43210"
                  value={phone}
                  className={fieldErrors.phone ? 'input-invalid' : ''}
                  aria-invalid={Boolean(fieldErrors.phone)}
                  aria-describedby={fieldErrors.phone ? 'checkout-phone-error' : undefined}
                  onChange={(e) => {
                    // Strip letters immediately so users cannot accidentally type invalid text
                    const cleaned = e.target.value.replace(/[^\d\s\-+]/g, '')
                    setPhone(cleaned)
                    if (fieldErrors.phone) {
                      setFieldErrors((prev) => ({ ...prev, phone: '' }))
                    }
                  }}
                  onBlur={() => {
                    if (!phone.trim()) return
                    const res = validatePhone(phone, { required: true })
                    if (res.valid) {
                      setPhone(res.value)
                    }
                    setFieldErrors((prev) => ({
                      ...prev,
                      phone: res.valid ? '' : res.error,
                    }))
                  }}
                  style={{ flex: 1 }}
                />
              </div>
              {fieldErrors.phone && (
                <span className="field-error" id="checkout-phone-error" role="alert">
                  {fieldErrors.phone}
                </span>
              )}
            </label>
            <label>
              <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span>Delivery Address / Pickup Note *</span>
                {address.trim() && (
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: addressCheck.valid ? '#1b5e20' : '#777777',
                    }}
                  >
                    {addressCheck.valid ? '✓ Verified' : 'Min 10 chars or Store Pickup'}
                  </span>
                )}
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '4px 0 6px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setAddress('Store Pickup - Mylapore')
                    setFieldErrors((prev) => ({ ...prev, address: '' }))
                  }}
                  style={{
                    padding: '4px 10px',
                    fontSize: 11,
                    fontWeight: 700,
                    borderRadius: 999,
                    border: '1px solid #111111',
                    background: address.toLowerCase().includes('store pickup') ? '#F4D500' : '#F5F5F5',
                    color: '#111111',
                    cursor: 'pointer',
                  }}
                >
                  Store Pickup (Mylapore)
                </button>
                {savedAddresses[0] && (
                  <button
                    type="button"
                    onClick={() => {
                      const a = savedAddresses[0]
                      setAddress(`${a.address_line}, ${a.city} ${a.pincode}`)
                      setFieldErrors((prev) => ({ ...prev, address: '' }))
                    }}
                    style={{
                      padding: '4px 10px',
                      fontSize: 11,
                      fontWeight: 700,
                      borderRadius: 999,
                      border: '1px solid #111111',
                      background: '#F5F5F5',
                      color: '#111111',
                      cursor: 'pointer',
                    }}
                  >
                    Use {savedAddresses[0].label} Address
                  </button>
                )}
              </div>
              <textarea
                rows={3}
                autoComplete="street-address"
                placeholder="Door no, Street, Mylapore, Chennai - 600004 (or tap Store Pickup above)"
                value={address}
                className={fieldErrors.address ? 'input-invalid' : ''}
                aria-invalid={Boolean(fieldErrors.address)}
                aria-describedby={fieldErrors.address ? 'checkout-address-error' : undefined}
                onChange={(e) => {
                  setAddress(e.target.value)
                  if (fieldErrors.address) {
                    setFieldErrors((prev) => ({ ...prev, address: '' }))
                  }
                }}
                onBlur={() => {
                  if (!address.trim()) return
                  const res = validateAddress(address, { required: true })
                  setFieldErrors((prev) => ({
                    ...prev,
                    address: res.valid ? '' : res.error,
                  }))
                }}
              />
              {fieldErrors.address && (
                <span className="field-error" id="checkout-address-error" role="alert">
                  {fieldErrors.address}
                </span>
              )}
            </label>
            <label>
              Quality / Packaging Preference
              <select
                value={quality}
                onChange={(e) => setQuality(e.target.value)}
              >
                {QUALITY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <div className="payment-methods">
              <span>Payment &amp; API Channel</span>
              <div className="payment-options">
                {['WhatsApp Order', 'UPI', 'Cash on Delivery', 'Razorpay'].map((method) => (
                  <button
                    key={method}
                    type="button"
                    className={
                      paymentMethod === method ? 'pay-pill active' : 'pay-pill'
                    }
                    onClick={() => {
                      setPaymentMethod(method)
                      setCheckoutError('')
                    }}
                  >
                    <CreditCard size={13} /> {method}
                  </button>
                ))}
              </div>
            </div>

            {paymentMethod === 'Razorpay' && !razorpayConfigured && (
              <div
                style={{
                  border: '1.5px solid #111111',
                  borderRadius: 12,
                  padding: 14,
                  background: '#F5F5F5',
                  fontSize: 13,
                }}
              >
                <strong>Razorpay Online Payment (Setup Required):</strong> Add{' '}
                <code>VITE_RAZORPAY_KEY_ID</code> and server verification credentials to enable instant card/netbanking checkout. Please use WhatsApp Order, UPI, or Cash on Delivery meanwhile.
              </div>
            )}

            {/* Coupon & Order Breakdown */}
            <div
              style={{
                border: '1.5px solid #111111',
                borderRadius: 12,
                padding: 14,
                background: '#F5F5F5',
                display: 'grid',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  placeholder="Have a coupon code?"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  style={{ flex: 1 }}
                />
                <button
                  type="button"
                  className="btn-outline-black"
                  onClick={handleApplyCoupon}
                  disabled={couponBusy || cart.length === 0}
                >
                  {couponBusy ? 'Checking…' : 'Apply'}
                </button>
              </div>
              {couponMsg && (
                <small style={{ fontWeight: 600, color: appliedCoupon ? '#1b5e20' : '#c62828' }}>
                  {couponMsg}
                </small>
              )}
              <div style={{ display: 'grid', gap: 4, fontSize: 13 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Subtotal</span>
                  <span>₹{cartTotal.toLocaleString('en-IN')}</span>
                </div>
                {couponDiscount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#1b5e20', fontWeight: 600 }}>
                    <span>Coupon ({appliedCoupon?.code})</span>
                    <span>-₹{couponDiscount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Delivery</span>
                  <span>{deliveryCharge === 0 ? 'FREE' : `₹${deliveryCharge}`}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 15, borderTop: '1px solid #D9D9D9', paddingTop: 6 }}>
                  <span>Total Payable</span>
                  <span>₹{finalPayable.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

            {paymentMethod === 'UPI' && (
              <div
                style={{
                  border: '1.5px solid #111111',
                  borderRadius: 12,
                  padding: 16,
                  background: '#FFFDF0',
                  display: 'grid',
                  gap: 12,
                }}
              >
                {upiId ? (
                  <>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
                      {upiQrUrl && (
                        <img
                          src={upiQrUrl}
                          alt={`UPI QR Code for ₹${cartTotal}`}
                          width={140}
                          height={140}
                          style={{
                            borderRadius: 8,
                            border: '1px solid #111111',
                            background: '#FFFFFF',
                            padding: 4,
                          }}
                        />
                      )}
                      <div style={{ flex: 1, minWidth: 180, display: 'grid', gap: 8 }}>
                        <strong style={{ fontSize: 14 }}>
                          Scan or Pay ₹{cartTotal.toLocaleString('en-IN')} via UPI
                        </strong>
                        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                          <code
                            style={{
                              background: '#FFFFFF',
                              border: '1px solid #111111',
                              borderRadius: 6,
                              padding: '4px 8px',
                              fontSize: 12,
                            }}
                          >
                            {upiId}
                          </code>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(upiId)
                              setUpiCopied(true)
                              setTimeout(() => setUpiCopied(false), 2000)
                            }}
                            style={{
                              padding: '4px 10px',
                              fontSize: 11,
                              fontWeight: 700,
                              borderRadius: 6,
                              border: '1px solid #111111',
                              background: '#FFFFFF',
                              color: '#111111',
                              cursor: 'pointer',
                            }}
                          >
                            {upiCopied ? 'Copied!' : 'Copy ID'}
                          </button>
                        </div>
                        <a
                          href={upiDeepLink}
                          className="btn-primary-yellow"
                          style={{
                            display: 'inline-block',
                            textAlign: 'center',
                            padding: '9px 14px',
                            fontSize: 12,
                            textDecoration: 'none',
                            width: 'fit-content',
                          }}
                        >
                          Open GPay / PhonePe / Paytm
                        </a>
                      </div>
                    </div>
                    <label style={{ margin: 0 }}>
                      UTR / UPI Transaction Reference ID *
                      <input
                        type="text"
                        placeholder="e.g. 412345678901 (from your UPI app)"
                        value={paymentRef}
                        onChange={(e) => setPaymentRef(e.target.value)}
                      />
                    </label>
                    <small style={{ color: '#555555', fontSize: 11 }}>
                      Zero gateway fees. After paying, paste the 12-digit UTR number above so we can verify your order quickly.
                    </small>
                  </>
                ) : (
                  <p style={{ margin: 0, fontSize: 13, color: '#333333' }}>
                    <strong>UPI payment is almost ready.</strong> Store UPI ID has not been configured yet — please choose <strong>WhatsApp Order</strong> or <strong>Cash on Delivery</strong> for now.
                  </p>
                )}
              </div>
            )}

            {checkoutError && <p className="form-error">{checkoutError}</p>}

            <button type="submit" className="gold-button full-btn">
              Place Order · ₹{finalPayable.toLocaleString('en-IN')}
            </button>

            <a
              className="map-helper-link"
              href={SHOP_INFO.mapUrl}
              target="_blank"
              rel="noreferrer"
            >
              <MapPin size={14} /> Store Pickup: {SHOP_INFO.location} (Open Google Maps)
            </a>
          </form>
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="portal-panel">
          <div className="panel-header-row">
            <div>
              <h3>Track Your Orders</h3>
              <p className="muted-dark">
                Enter your phone number, name, or Order ID to view live order status.
              </p>
            </div>
            <div className="search-wrap">
              <Search size={15} />
              <input
                type="search"
                placeholder="Search phone or Order ID (e.g. VIP-1042)"
                value={lookupPhone}
                onChange={(e) => setLookupPhone(e.target.value)}
              />
            </div>
          </div>

          <div className="orders-cards">
            {matchingOrders.map((order) => (
              <div className="customer-order-card" key={order.id}>
                <div className="order-card-top">
                  <div>
                    <strong>{order.id}</strong>
                    <span>
                      {order.customerName} · {maskPhone(order.phone)}
                    </span>
                  </div>
                  <span className={`status-pill status-${order.status.toLowerCase()}`}>
                    {order.status}
                  </span>
                </div>
                <p className="order-items-line">
                  {order.items
                    .map((i) => `${i.name} (${i.size}) x${i.qty}`)
                    .join(' · ')}
                </p>
                <div className="order-card-bottom">
                  <span>
                    {order.quality} · {order.paymentMethod}
                    {order.paymentRef ? ` (${order.paymentRef})` : ''}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {order.status === 'Pending' && onCancelOrder && (
                      <button
                        type="button"
                        onClick={() => onCancelOrder(order.id)}
                        style={{
                          padding: '4px 10px',
                          fontSize: 11,
                          fontWeight: 700,
                          borderRadius: 6,
                          border: '1px solid #c62828',
                          background: '#FFFFFF',
                          color: '#c62828',
                          cursor: 'pointer',
                        }}
                      >
                        Cancel Order
                      </button>
                    )}
                    <strong>₹{order.total.toLocaleString('en-IN')}</strong>
                  </div>
                </div>
              </div>
            ))}
            {matchingOrders.length === 0 && (
              <p className="muted-dark">No orders matched that phone number or ID.</p>
            )}
          </div>
        </div>
      )}

      {activeTab === 'wishlist' && (
        <div className="portal-panel">
          <h3>Saved Wishlist ({wishlist.length})</h3>
          {wishlist.length === 0 ? (
            <p className="muted-dark">Your wishlist is empty. Tap the heart icon on any product to save it here.</p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
              {products
                .filter((p) => wishlist.includes(p.id))
                .map((p) => (
                  <div
                    key={p.id}
                    style={{
                      border: '1.5px solid #111111',
                      borderRadius: 12,
                      padding: 12,
                      display: 'grid',
                      gap: 10,
                    }}
                  >
                    <img
                      src={p.image}
                      alt={p.name}
                      style={{ width: '100%', aspectRatio: '4 / 5', objectFit: 'cover', borderRadius: 8 }}
                    />
                    <strong>{p.name}</strong>
                    <span>{p.priceLabel}</span>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="btn-primary-yellow"
                        style={{ flex: 1, padding: '8px 10px', fontSize: 12 }}
                        onClick={() => onAddToCart(p, 'M', 1)}
                      >
                        Move to Cart
                      </button>
                      {onToggleWishlist && (
                        <button
                          type="button"
                          className="btn-outline-black"
                          style={{ padding: '8px 10px', fontSize: 12 }}
                          onClick={() => onToggleWishlist(p.id)}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'account' && (
        <div className="checkout-layout">
          <div className="portal-panel">
            {customerUser ? (
              <div style={{ display: 'grid', gap: 12 }}>
                <h3>Welcome, {customerUser.fullName || customerUser.email}</h3>
                <p className="muted-dark">
                  Email: {customerUser.email} {customerUser.phone ? `· ${customerUser.phone}` : ''}
                </p>
                <h4 style={{ margin: '12px 0 4px' }}>Saved Delivery Addresses</h4>
                {savedAddresses.map((addr) => (
                  <div
                    key={addr.id}
                    style={{
                      border: '1px solid #D9D9D9',
                      borderRadius: 10,
                      padding: 12,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div>
                      <strong>{addr.label}</strong>
                      <div style={{ fontSize: 13, color: '#555555' }}>
                        {addr.address_line}, {addr.city} {addr.pincode}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn-outline-black"
                        style={{ padding: '5px 10px', fontSize: 11 }}
                        onClick={() => {
                          setAddress(`${addr.address_line}, ${addr.city} ${addr.pincode}`)
                          onChangeTab('checkout')
                        }}
                      >
                        Use
                      </button>
                      <button
                        type="button"
                        style={{ padding: '5px 10px', fontSize: 11, border: '1px solid #c62828', borderRadius: 6, background: '#fff', color: '#c62828' }}
                        onClick={async () => {
                          await deleteAddressFromDb(addr.id)
                          setSavedAddresses((prev) => prev.filter((a) => a.id !== addr.id))
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault()
                    if (!newAddrLine.trim() || !customerUser?.id) return
                    const res = await upsertAddressInDb({
                      user_id: customerUser.id,
                      label: newAddrLabel,
                      recipient_name: customerUser.fullName || 'Customer',
                      phone: customerUser.phone || '+91 98765 43210',
                      address_line: newAddrLine.trim(),
                      city: 'Chennai',
                      state: 'Tamil Nadu',
                      pincode: '600004',
                    })
                    if (res.ok && res.data) {
                      setSavedAddresses((prev) => [res.data, ...prev])
                      setNewAddrLine('')
                    }
                  }}
                  style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}
                >
                  <input
                    type="text"
                    placeholder="Label (Home/Work)"
                    value={newAddrLabel}
                    onChange={(e) => setNewAddrLabel(e.target.value)}
                    style={{ width: 120 }}
                  />
                  <input
                    type="text"
                    placeholder="Door no, Street, Area, Pincode"
                    value={newAddrLine}
                    onChange={(e) => setNewAddrLine(e.target.value)}
                    style={{ flex: 1, minWidth: 200 }}
                  />
                  <button type="submit" className="btn-primary-yellow">
                    Save Address
                  </button>
                </form>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 14 }}>
                <div style={{ display: 'flex', gap: 8 }}>
                  {['login', 'register', 'reset'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={authMode === m ? 'portal-tab active' : 'portal-tab'}
                      onClick={() => {
                        setAuthMode(m)
                        setAuthMsg('')
                      }}
                    >
                      {m === 'login' ? 'Sign In' : m === 'register' ? 'Register' : 'Reset Password'}
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault()
                    setAuthBusy(true)
                    setAuthMsg('')
                    if (authMode === 'login') {
                      const res = await signInCustomer(authEmail, authPassword)
                      if (res.ok) {
                        onCustomerAuthSuccess?.(res.user)
                        setAuthMsg('Signed in successfully!')
                      } else {
                        setAuthMsg(res.error || 'Sign-in failed.')
                      }
                    } else if (authMode === 'register') {
                      const res = await signUpCustomer({
                        email: authEmail,
                        password: authPassword,
                        fullName: authFullName,
                        phone: authPhone,
                      })
                      if (res.ok) {
                        if (res.session) onCustomerAuthSuccess?.(res.user)
                        setAuthMsg('Account created! Please check your email if verification is required.')
                      } else {
                        setAuthMsg(res.error || 'Registration failed.')
                      }
                    } else {
                      const res = await resetCustomerPassword(authEmail)
                      setAuthMsg(res.ok ? 'Password reset email sent!' : res.error || 'Failed to send reset email.')
                    }
                    setAuthBusy(false)
                  }}
                  style={{ display: 'grid', gap: 10, maxWidth: 420 }}
                >
                  {authMode === 'register' && (
                    <>
                      <input
                        type="text"
                        required
                        placeholder="Full Name"
                        value={authFullName}
                        onChange={(e) => setAuthFullName(e.target.value)}
                      />
                      <input
                        type="tel"
                        required
                        placeholder="10-digit Mobile Number"
                        value={authPhone}
                        onChange={(e) => setAuthPhone(e.target.value)}
                      />
                    </>
                  )}
                  <input
                    type="email"
                    required
                    placeholder="Email Address"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                  />
                  {authMode !== 'reset' && (
                    <input
                      type="password"
                      required
                      minLength={6}
                      placeholder="Password (min 6 chars)"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                    />
                  )}
                  {authMsg && <p style={{ margin: 0, fontSize: 13, fontWeight: 600 }}>{authMsg}</p>}
                  <button type="submit" className="gold-button" disabled={authBusy}>
                    {authBusy
                      ? 'Please wait…'
                      : authMode === 'login'
                        ? 'Sign In'
                        : authMode === 'register'
                          ? 'Create Account'
                          : 'Send Reset Link'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'feedback' && (
        <div className="checkout-layout">
          <form className="portal-panel checkout-form" onSubmit={handleFeedbackSubmit}>
            <h3>Share Customer Feedback</h3>
            <p className="muted-dark">
              Your review helps VIP Menswear improve fits, fabric quality, and combos.
            </p>
            <label>
              Your Name *
              <input
                type="text"
                placeholder="e.g. Vignesh M"
                value={fbName}
                onChange={(e) => setFbName(e.target.value)}
                required
              />
            </label>
            <label>
              Phone Number (optional)
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="+91 9XXXX XXXXX"
                value={fbPhone}
                className={fbPhoneError ? 'input-invalid' : ''}
                aria-invalid={Boolean(fbPhoneError)}
                aria-describedby={fbPhoneError ? 'fb-phone-error' : undefined}
                onChange={(e) => {
                  setFbPhone(e.target.value)
                  if (fbPhoneError) setFbPhoneError('')
                }}
                onBlur={() => {
                  if (!fbPhone.trim()) return
                  const res = validatePhone(fbPhone, { required: false })
                  setFbPhoneError(res.valid ? '' : res.error)
                }}
              />
              {fbPhoneError && (
                <span className="field-error" id="fb-phone-error" role="alert">
                  {fbPhoneError}
                </span>
              )}
            </label>
            <label>
              Product Purchased
              <select
                value={fbProduct}
                onChange={(e) => setFbProduct(e.target.value)}
              >
                {products.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name} ({p.priceLabel})
                  </option>
                ))}
              </select>
            </label>
            <div className="rating-picker">
              <span>Rating</span>
              <div className="stars-row">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className={star <= fbRating ? 'star-btn active' : 'star-btn'}
                    onClick={() => setFbRating(star)}
                    aria-label={`${star} stars`}
                  >
                    <Star size={18} fill={star <= fbRating ? '#c5a36a' : 'none'} />
                  </button>
                ))}
              </div>
            </div>
            <label>
              Your Feedback *
              <textarea
                rows={3}
                placeholder="Tell us about fabric quality, fit, or service..."
                value={fbComment}
                onChange={(e) => setFbComment(e.target.value)}
                required
              />
            </label>
            <button type="submit" className="gold-button full-btn">
              Submit Feedback
            </button>
            {fbSuccess && (
              <p className="feedback-saved">
                Thank you! Your feedback has been sent to the Admin Portal.
              </p>
            )}
          </form>

          <div className="portal-panel">
            <h3>Recent Customer Reviews ({feedbackList.length})</h3>
            <div className="feedback-feed">
              {feedbackList.map((fb) => (
                <div className="feedback-item" key={fb.id}>
                  <div className="feedback-top">
                    <strong>{fb.customerName}</strong>
                    <span className="stars-inline">
                      {'★'.repeat(fb.rating)}
                      {'☆'.repeat(5 - fb.rating)}
                    </span>
                  </div>
                  <small className="fb-meta">
                    {fb.productName} · {new Date(fb.createdAt).toLocaleDateString('en-IN')}
                  </small>
                  <p>{fb.comment}</p>
                  {fb.adminNote && (
                    <div className="admin-reply-note">
                      <strong>VIP Menswear Reply:</strong> {fb.adminNote}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
