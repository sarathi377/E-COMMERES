import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Eye,
  EyeOff,
  Instagram,
  LogOut,
  MapPin,
  Menu,
  ShieldCheck,
  ShoppingBag,
  User,
  X,
} from 'lucide-react'
import {
  ADMIN_CREDENTIALS,
  getInitialFeedback,
  getInitialOrders,
  PRODUCTS,
  SHOP_INFO,
} from './data/storeData'
import {
  DEFAULT_INTEGRATIONS,
  loadAuthSession,
  loadCustomers,
  loadFeedback,
  loadIntegrations,
  loadOffers,
  loadOrders,
  loadProducts,
  saveAuthSession,
  saveCustomers,
  saveFeedback,
  saveIntegrations,
  saveOffers,
  saveOrders,
  saveProducts,
} from './services/storeStorage'
import {
  fetchFeedbackFromDb,
  fetchOffersFromDb,
  fetchOrdersFromDb,
  fetchProductsFromDb,
  insertFeedbackInDb,
  insertOrderInDb,
  isSupabaseConfigured,
  updateFeedbackInDb,
  updateOrderStatusInDb,
} from './services/supabaseDb'
import CustomerPortal from './components/CustomerPortal'
import AdminPortal from './components/AdminPortal'
import HomePage from './components/HomePage'
import ShopPage from './components/ShopPage'
import ProductDetailsPage from './components/ProductDetailsPage'
import OffersPage from './components/OffersPage'
import { AboutPage, ContactPage } from './components/AboutContactPages'
import './styles/streetwear.css'

export default function App() {
  const [authSession, setAuthSession] = useState(() => loadAuthSession())
  const [activeView, setActiveView] = useState(() =>
    loadAuthSession()?.role === 'admin' ? 'admin' : 'customer'
  )
  const [currentPage, setCurrentPage] = useState('home')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [selectedProduct, setSelectedProduct] = useState(PRODUCTS[0])
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [toast, setToast] = useState('')
  const toastTimerRef = useRef(null)

  const [orders, setOrders] = useState(() => loadOrders(getInitialOrders))
  const [feedbackList, setFeedbackList] = useState(() =>
    loadFeedback(getInitialFeedback)
  )
  const [products, setProducts] = useState(() => loadProducts(PRODUCTS))
  const [offers, setOffers] = useState(() => loadOffers())
  const [customers, setCustomers] = useState(() => loadCustomers([]))
  const [integrations, setIntegrations] = useState(() =>
    loadIntegrations(DEFAULT_INTEGRATIONS)
  )

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let cancelled = false
    Promise.all([
      fetchOrdersFromDb(),
      fetchFeedbackFromDb(),
      fetchProductsFromDb(),
      fetchOffersFromDb(),
    ]).then(([dbOrders, dbFeedback, dbProducts, dbOffers]) => {
      if (cancelled) return
      if (Array.isArray(dbOrders) && dbOrders.length > 0) setOrders(dbOrders)
      if (Array.isArray(dbFeedback) && dbFeedback.length > 0) setFeedbackList(dbFeedback)
      if (Array.isArray(dbProducts) && dbProducts.length > 0) {
        setProducts(dbProducts)
        saveProducts(dbProducts)
      }
      if (Array.isArray(dbOffers) && dbOffers.length > 0) {
        setOffers(dbOffers)
        saveOffers(dbOffers)
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('vip_cart')
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  const [wishlist, setWishlist] = useState(() => {
    try {
      const saved = localStorage.getItem('vip_wishlist')
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  const [customerTab, setCustomerTab] = useState('bag')
  const [myOrderIds, setMyOrderIds] = useState(() => {
    try {
      const saved = localStorage.getItem('vip_my_order_ids')
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })
  const [adminCreds, setAdminCreds] = useState(() => {
    try {
      const saved = localStorage.getItem('vip_admin_credentials')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })
  const [isAdminRoute, setIsAdminRoute] = useState(
    () => window.location.hash === '#admin'
  )
  const [adminUsername, setAdminUsername] = useState('')
  const [adminPassword, setAdminPassword] = useState('')
  const [showAdminPass, setShowAdminPass] = useState(false)
  const [adminError, setAdminError] = useState('')

  useEffect(() => {
    try {
      localStorage.setItem('vip_my_order_ids', JSON.stringify(myOrderIds))
    } catch {
      // ignore storage errors
    }
  }, [myOrderIds])

  useEffect(() => {
    const onHashChange = () =>
      setIsAdminRoute(window.location.hash === '#admin')
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  async function sha256Hex(text) {
    if (!window.crypto?.subtle) return text
    const buf = await window.crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(text)
    )
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
  }

  async function handleAdminLogin(e) {
    e.preventDefault()
    setAdminError('')
    const u = adminUsername.trim().toLowerCase()
    const p = adminPassword.trim()
    const activeCreds = adminCreds || ADMIN_CREDENTIALS
    const expectedUser = (activeCreds.username || '').trim().toLowerCase()
    const passMatches = activeCreds.passwordHash
      ? (await sha256Hex(p)) === activeCreds.passwordHash
      : p === activeCreds.password

    if (u === expectedUser && passMatches) {
      handleLoginSuccess({
        role: 'admin',
        user: {
          username: activeCreds.username,
          fullName: activeCreds.displayName || activeCreds.username,
        },
      })
      setAdminUsername('')
      setAdminPassword('')
    } else {
      setAdminError('Invalid admin username or password.')
    }
  }

  useEffect(() => {
    saveOrders(orders)
  }, [orders])

  useEffect(() => {
    saveFeedback(feedbackList)
  }, [feedbackList])

  useEffect(() => {
    saveCustomers(customers)
  }, [customers])

  useEffect(() => {
    saveIntegrations(integrations)
  }, [integrations])

  useEffect(() => {
    try {
      localStorage.setItem('vip_cart', JSON.stringify(cart))
    } catch {
      // ignore storage quota errors
    }
  }, [cart])

  useEffect(() => {
    try {
      localStorage.setItem('vip_wishlist', JSON.stringify(wishlist))
    } catch {
      // ignore storage quota errors
    }
  }, [wishlist])

  function showToast(msg) {
    setToast(msg)
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => setToast(''), 2400)
  }

  function navigateTo(page) {
    setCurrentPage(page)
    setMobileMenuOpen(false)
    if (page === 'cart' || page === 'checkout') setCustomerTab('checkout')
    if (page === 'account') setCustomerTab('orders')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleSelectProduct(product) {
    setSelectedProduct(product)
    navigateTo('product')
  }

  function handleToggleWishlist(productId) {
    setWishlist((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    )
  }

  function handleAddToCart(product, sizeArg, qty = 1) {
    const productId = product.productId || product.id
    const size = sizeArg || product.size || 'M'
    const unitPrice = product.unitPrice ?? product.price ?? 399
    setCart((prev) => {
      const idx = prev.findIndex(
        (item) => item.productId === productId && item.size === size
      )
      if (idx >= 0) {
        const next = [...prev]
        next[idx] = { ...next[idx], qty: next[idx].qty + qty }
        return next
      }
      return [
        ...prev,
        {
          productId,
          name: product.name,
          size,
          qty,
          unitPrice,
          image: product.image,
        },
      ]
    })
    showToast(`Added ${product.name} (${size}) to Cart`)
  }

  function handleUpdateCartQty(index, delta) {
    setCart((prev) =>
      prev
        .map((item, i) =>
          i === index ? { ...item, qty: Math.max(0, item.qty + delta) } : item
        )
        .filter((item) => item.qty > 0)
    )
  }

  function handleRemoveCartItem(index) {
    setCart((prev) => prev.filter((_, i) => i !== index))
  }

  function handlePlaceOrder(orderPayload) {
    const newOrder = {
      id: `VIP-${Math.floor(1050 + Math.random() * 8900)}`,
      ...orderPayload,
      createdAt: new Date().toISOString(),
    }
    setOrders((prev) => [newOrder, ...prev])
    setMyOrderIds((prev) => [newOrder.id, ...prev])
    setCart([])
    insertOrderInDb(newOrder)
    showToast(`Order ${newOrder.id} placed!`)
    return newOrder
  }

  function handleSubmitFeedback(entry) {
    const newFeedback = {
      id: `FB-${Date.now()}`,
      ...entry,
      reviewed: false,
      adminNote: '',
      createdAt: new Date().toISOString(),
    }
    setFeedbackList((prev) => [newFeedback, ...prev])
    insertFeedbackInDb(newFeedback)
  }

  function handleLoginSuccess(session) {
    setAuthSession(session)
    saveAuthSession(session)
    if (session?.role === 'admin') {
      setActiveView('admin')
    } else {
      setActiveView('customer')
    }
  }

  function handleSignOut() {
    setAuthSession(null)
    saveAuthSession(null)
    setActiveView('customer')
    navigateTo('home')
  }

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  )

  const isAdmin = authSession?.role === 'admin'
  const customerUser = authSession?.role === 'customer' ? authSession : null

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#FFFFFF', color: '#111111' }}>
      {/* Promo Ticker */}
      <div className="promo-ticker">
        <span className="highlight">HOT DROP</span>
        <span>3 KOREAN BAGGY PANTS ₹999</span>
        <span>·</span>
        <span>3 BAGGY PANTS ₹1,199</span>
        <span>·</span>
        <span>ANY 3 PANTS ₹1,099</span>
      </div>

      {/* Header */}
      <header className="vip-header">
        <a
          href="#home"
          className="vip-logo"
          onClick={(e) => {
            e.preventDefault()
            setActiveView('customer')
            navigateTo('home')
          }}
        >
          <img src="/logo.jpg" alt="VIP Menswear Logo" />
          <div className="vip-logo-text">
            <b>VIP MENSWEAR</b>
            <small>STYLE THAT DEFINES YOU</small>
          </div>
        </a>

        {activeView === 'customer' && (
          <nav className={mobileMenuOpen ? 'vip-nav open' : 'vip-nav'}>
            {[
              ['home', 'Home'],
              ['shop', 'Shop'],
              ['offers', 'Offers'],
              ['about', 'About Us'],
              ['contact', 'Contact Us'],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={
                  currentPage === key ? 'vip-nav-link active' : 'vip-nav-link'
                }
                onClick={() => navigateTo(key)}
              >
                {label}
              </button>
            ))}
          </nav>
        )}

        <div className="vip-header-actions">
          {isAdmin && (
            <button
              type="button"
              className="vip-icon-btn"
              onClick={() =>
                setActiveView(activeView === 'admin' ? 'customer' : 'admin')
              }
            >
              <ShieldCheck size={15} />
              {activeView === 'admin' ? 'Storefront' : 'Admin'}
            </button>
          )}

          {activeView === 'customer' && !(isAdminRoute && !isAdmin) && (
            <>
              <button
                type="button"
                className="vip-icon-btn vip-cart-btn"
                onClick={() => navigateTo('cart')}
                aria-label="Shopping Cart"
              >
                <ShoppingBag size={15} />
                <span>Cart ({cartCount})</span>
              </button>

              <button
                type="button"
                className="vip-icon-btn"
                onClick={() => navigateTo('account')}
              >
                <User size={15} />
                <span>Orders</span>
              </button>
            </>
          )}

          {authSession && (
            <button
              type="button"
              className="vip-icon-btn"
              onClick={handleSignOut}
              aria-label="Sign out"
            >
              <LogOut size={15} />
            </button>
          )}

          {activeView === 'customer' && (
            <button
              type="button"
              className="vip-mobile-toggle"
              aria-label="Toggle Menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main style={{ flex: 1 }}>
        {isAdminRoute && !isAdmin ? (
          <section className="vip-section" style={{ maxWidth: 440, margin: '40px auto' }}>
            <div
              style={{
                border: '2px solid #111111',
                borderRadius: 16,
                padding: 28,
                background: '#FFFFFF',
              }}
            >
              <span className="vip-section-kicker">ADMIN ONLY</span>
              <h1 className="vip-section-title" style={{ marginBottom: 16 }}>
                Admin Sign In
              </h1>
              <form onSubmit={handleAdminLogin} style={{ display: 'grid', gap: 14 }}>
                <input
                  type="text"
                  placeholder="Username"
                  value={adminUsername}
                  onChange={(e) => setAdminUsername(e.target.value)}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 8,
                    border: '1.5px solid #111111',
                    fontSize: 14,
                  }}
                />
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <input
                    type={showAdminPass ? 'text' : 'password'}
                    placeholder="Password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '12px 42px 12px 14px',
                      borderRadius: 8,
                      border: '1.5px solid #111111',
                      fontSize: 14,
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminPass((v) => !v)}
                    aria-label={showAdminPass ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute',
                      right: 10,
                      background: 'none',
                      border: 'none',
                      padding: 4,
                      display: 'grid',
                      placeItems: 'center',
                      color: '#111111',
                    }}
                  >
                    {showAdminPass ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {adminError && (
                  <p style={{ color: '#c62828', fontSize: 13, margin: 0 }}>
                    {adminError}
                  </p>
                )}
                <button type="submit" className="btn-primary-yellow">
                  Sign In to Admin
                </button>
              </form>
            </div>
          </section>
        ) : activeView === 'admin' && isAdmin ? (
          <AdminPortal
            adminUser={authSession?.user}
            adminCreds={adminCreds || { username: ADMIN_CREDENTIALS.username, displayName: ADMIN_CREDENTIALS.displayName }}
            onUpdateAdminCreds={async (nextCreds) => {
              const passwordHash = await sha256Hex(nextCreds.password)
              const stored = {
                username: nextCreds.username,
                displayName: nextCreds.displayName || nextCreds.username,
                passwordHash,
              }
              setAdminCreds(stored)
              try {
                localStorage.setItem('vip_admin_credentials', JSON.stringify(stored))
              } catch {
                // ignore storage errors
              }
              showToast('Admin credentials updated')
            }}
            onLogout={handleSignOut}
            orders={orders}
            products={products}
            onProductsChange={setProducts}
            offers={offers}
            onOffersChange={setOffers}
            onUpdateOrderStatus={(orderId, status) => {
              setOrders((prev) =>
                prev.map((o) => (o.id === orderId ? { ...o, status } : o))
              )
              updateOrderStatusInDb(orderId, status)
              showToast(`Order ${orderId} updated to ${status}`)
            }}
            onAddManualOrder={(orderPayload) => {
              const newOrder = {
                id: `VIP-${Math.floor(1050 + Math.random() * 8900)}`,
                ...orderPayload,
                createdAt: new Date().toISOString(),
              }
              setOrders((prev) => [newOrder, ...prev])
              insertOrderInDb(newOrder)
              showToast(`Order ${newOrder.id} recorded`)
            }}
            feedbackList={feedbackList}
            onUpdateFeedback={(fbId, patch) => {
              setFeedbackList((prev) =>
                prev.map((f) => (f.id === fbId ? { ...f, ...patch } : f))
              )
              updateFeedbackInDb(fbId, patch)
              showToast('Feedback reply saved')
            }}
            integrations={integrations}
            onSaveIntegrations={(next) => {
              setIntegrations(next)
              showToast('Integration settings saved')
            }}
            onResetDemoData={() => {
              setOrders(getInitialOrders())
              setFeedbackList(getInitialFeedback())
              showToast('Demo data restored')
            }}
            onSwitchToCustomer={() => setActiveView('customer')}
          />
        ) : (
          <>
            {currentPage === 'home' && (
              <HomePage
                products={products}
                onNavigate={navigateTo}
                onSelectCategory={setSelectedCategory}
                onSelectProduct={handleSelectProduct}
                onAddToCart={handleAddToCart}
                wishlist={wishlist}
                onToggleWishlist={handleToggleWishlist}
              />
            )}

            {currentPage === 'shop' && (
              <ShopPage
                products={products}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                onSelectProduct={handleSelectProduct}
                onAddToCart={handleAddToCart}
                wishlist={wishlist}
                onToggleWishlist={handleToggleWishlist}
              />
            )}

            {currentPage === 'product' && selectedProduct && (
              <ProductDetailsPage
                product={selectedProduct}
                products={products}
                onBack={() => navigateTo('shop')}
                onAddToCart={handleAddToCart}
                onSelectProduct={handleSelectProduct}
                wishlist={wishlist}
                onToggleWishlist={handleToggleWishlist}
              />
            )}

            {currentPage === 'offers' && (
              <OffersPage
                onAddOfferToCart={handleAddToCart}
                onBrowseCategory={(cat) => {
                  setSelectedCategory(cat)
                  navigateTo('shop')
                }}
              />
            )}

            {currentPage === 'about' && <AboutPage onNavigate={navigateTo} />}

            {currentPage === 'contact' && <ContactPage />}

            {(currentPage === 'cart' ||
              currentPage === 'checkout' ||
              currentPage === 'account') && (
              <div className="vip-section">
                <CustomerPortal
                  cart={cart}
                  onAddToCart={handleAddToCart}
                  onUpdateCartQty={handleUpdateCartQty}
                  onRemoveCartItem={handleRemoveCartItem}
                  onPlaceOrder={handlePlaceOrder}
                  orders={orders}
                  feedbackList={feedbackList}
                  onSubmitFeedback={handleSubmitFeedback}
                  activeTab={customerTab}
                  onChangeTab={setCustomerTab}
                  customerUser={customerUser}
                  myOrderIds={myOrderIds}
                  products={products}
                  offers={offers}
                />
              </div>
            )}
          </>
        )}
      </main>

      {/* Toast */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            background: '#111111',
            color: '#FFD400',
            border: '2px solid #FFD400',
            borderRadius: 999,
            padding: '12px 20px',
            fontWeight: 700,
            fontSize: 13,
            zIndex: 60,
            boxShadow: '0 10px 25px rgba(0,0,0,0.25)',
          }}
        >
          {toast}
        </div>
      )}

      {/* Footer */}
      <footer className="vip-footer">
        <div className="vip-footer-grid">
          <div>
            <h4>VIP MENSWEAR</h4>
            <p style={{ color: '#CCCCCC', fontSize: 13, lineHeight: 1.6 }}>
              Style That Defines You. Premium men&apos;s streetwear, baggy
              pants, cargos, and oversized tees in Mylapore, Chennai.
            </p>
          </div>
          <div>
            <h4>SHOP</h4>
            <button type="button" onClick={() => navigateTo('shop')}>
              All Products
            </button>
            <button type="button" onClick={() => navigateTo('offers')}>
              Special Combo Offers
            </button>
            <button type="button" onClick={() => navigateTo('cart')}>
              Shopping Cart
            </button>
          </div>
          <div>
            <h4>COMPANY</h4>
            <button type="button" onClick={() => navigateTo('about')}>
              About Us
            </button>
            <button type="button" onClick={() => navigateTo('contact')}>
              Contact Us
            </button>
            <button type="button" onClick={() => navigateTo('account')}>
              My Account
            </button>
          </div>
          <div>
            <h4>STORE</h4>
            <p style={{ color: '#CCCCCC', fontSize: 13, margin: '0 0 8px' }}>
              {SHOP_INFO.shortLocation}
            </p>
            <a href={SHOP_INFO.phoneHref}>{SHOP_INFO.phoneDisplay}</a>
            <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
              <a href={SHOP_INFO.instagramUrl} target="_blank" rel="noreferrer" aria-label="Instagram">
                <Instagram size={18} />
              </a>
              <a href={SHOP_INFO.mapUrl} target="_blank" rel="noreferrer" aria-label="Google Maps">
                <MapPin size={18} />
              </a>
            </div>
          </div>
        </div>

        <div className="vip-footer-bottom">
          <span>© {new Date().getFullYear()} VIP Menswear. All rights reserved.</span>
          <span>Mylapore, Chennai · {SHOP_INFO.hours}</span>
        </div>
      </footer>
    </div>
  )
}
