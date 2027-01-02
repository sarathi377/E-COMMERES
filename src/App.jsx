import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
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
  createOrderSecureInDb,
  fetchBannersFromDb,
  fetchCategoriesFromDb,
  fetchCustomerOrdersFromDb,
  fetchFeedbackFromDb,
  fetchOffersFromDb,
  fetchOrdersFromDb,
  fetchProductsFromDb,
  fetchStoreSettingsFromDb,
  getVerifiedAdminUser,
  insertFeedbackInDb,
  insertOrderInDb,
  isAdminUser,
  isSupabaseConfigured,
  signInAdmin,
  signOutAdmin,
  subscribeToAuthChanges,
  updateAdminPassword,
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
  const navigate = useNavigate()
  const location = useLocation()
  // Never trust a spoofed localStorage admin session; verify via Supabase Auth.
  const [authSession, setAuthSession] = useState(() => {
    const saved = loadAuthSession()
    return saved?.role === 'customer' ? saved : null
  })
  const [adminUser, setAdminUser] = useState(null)
  const [authChecking, setAuthChecking] = useState(isSupabaseConfigured)
  const [activeView, setActiveView] = useState('customer')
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
  const [banners, setBanners] = useState([])
  const [storeSettings, setStoreSettings] = useState({
    delivery_charge: 49,
    free_delivery_above: 999,
    cod_enabled: true,
  })
  const [customers, setCustomers] = useState(() => loadCustomers([]))
  const [integrations, setIntegrations] = useState(() =>
    loadIntegrations(DEFAULT_INTEGRATIONS)
  )

  // Sync URL pathname -> currentPage & selectedProduct
  useEffect(() => {
    const p = location.pathname.replace(/\/+$/, '') || '/'
    if (p === '/admin' || location.hash === '#admin') {
      setIsAdminRoute(true)
      return
    }
    setIsAdminRoute(false)
    if (p === '/') setCurrentPage('home')
    else if (p === '/shop') setCurrentPage('shop')
    else if (p.startsWith('/category/')) {
      const slug = decodeURIComponent(p.replace('/category/', ''))
      setSelectedCategory(slug.replace(/-/g, ' '))
      setCurrentPage('shop')
    } else if (p.startsWith('/product/')) {
      const pid = decodeURIComponent(p.replace('/product/', ''))
      const found = products.find((item) => item.id === pid)
      if (found) setSelectedProduct(found)
      setCurrentPage('product')
    } else if (p === '/offers') setCurrentPage('offers')
    else if (p === '/about') setCurrentPage('about')
    else if (p === '/contact') setCurrentPage('contact')
    else if (p === '/cart' || p === '/checkout') {
      setCurrentPage('cart')
      setCustomerTab('checkout')
    } else if (p === '/account') {
      setCurrentPage('account')
      setCustomerTab('orders')
    }
  }, [location.pathname, location.hash, products])

  // Clean up legacy insecure localStorage admin credentials and verify Supabase session
  useEffect(() => {
    try {
      localStorage.removeItem('vip_admin_credentials')
    } catch {
      // ignore storage errors
    }
    if (!isSupabaseConfigured) {
      setAuthChecking(false)
      return
    }
    let cancelled = false
    getVerifiedAdminUser().then((verifiedUser) => {
      if (cancelled) return
      setAdminUser(verifiedUser)
      if (verifiedUser && isAdminPathOrHash()) {
        setActiveView('admin')
      }
      setAuthChecking(false)
    })
    const unsubscribe = subscribeToAuthChanges((session) => {
      if (cancelled) return
      if (isAdminUser(session?.user)) {
        const username = session.user.user_metadata?.username || session.user.email
        setAdminUser({
          id: session.user.id,
          email: session.user.email,
          username,
          fullName: session.user.user_metadata?.full_name || username,
        })
      } else {
        setAdminUser(null)
        setActiveView((prev) => (prev === 'admin' ? 'customer' : prev))
        if (session?.user) {
          const cust = {
            role: 'customer',
            id: session.user.id,
            email: session.user.email,
            fullName: session.user.user_metadata?.full_name || session.user.email,
            phone: session.user.user_metadata?.phone || '',
          }
          setAuthSession(cust)
          saveAuthSession(cust)
          fetchCustomerOrdersFromDb(session.user.id).then((custOrders) => {
            if (Array.isArray(custOrders) && custOrders.length > 0) {
              setOrders((prev) => {
                const map = new Map(prev.map((o) => [o.id, o]))
                for (const co of custOrders) map.set(co.id, co)
                return Array.from(map.values())
              })
            }
          })
        }
      }
    })
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [])

  // Fetch public catalog data on load and when window regains focus so remaining stock stays fresh
  useEffect(() => {
    if (!isSupabaseConfigured) return
    let cancelled = false
    const syncCatalog = () => {
      Promise.all([
        fetchFeedbackFromDb(),
        fetchProductsFromDb(),
        fetchOffersFromDb(),
        fetchBannersFromDb(),
        fetchStoreSettingsFromDb(),
        fetchCategoriesFromDb(),
      ]).then(([dbFeedback, dbProducts, dbOffers, dbBanners, dbSettings]) => {
        if (cancelled) return
        if (Array.isArray(dbFeedback) && dbFeedback.length > 0) setFeedbackList(dbFeedback)
        if (Array.isArray(dbProducts) && dbProducts.length > 0) {
          setProducts(dbProducts)
          saveProducts(dbProducts)
        }
        if (Array.isArray(dbOffers) && dbOffers.length > 0) {
          setOffers(dbOffers)
          saveOffers(dbOffers)
        }
        if (Array.isArray(dbBanners)) setBanners(dbBanners)
        if (dbSettings) setStoreSettings(dbSettings)
      })
    }
    syncCatalog()
    const onFocus = () => syncCatalog()
    window.addEventListener('focus', onFocus)
    return () => {
      cancelled = true
      window.removeEventListener('focus', onFocus)
    }
  }, [])

  async function refreshOrdersFromDb() {
    if (!isSupabaseConfigured || !adminUser) return
    const [dbOrders, dbFeedback] = await Promise.all([
      fetchOrdersFromDb(),
      fetchFeedbackFromDb(),
    ])
    if (Array.isArray(dbOrders)) setOrders(dbOrders)
    if (Array.isArray(dbFeedback)) setFeedbackList(dbFeedback)
  }

  // Fetch protected orders and latest feedback when server-verified admin is signed in (auto-refresh every 15s)
  useEffect(() => {
    if (!isSupabaseConfigured || !adminUser) return
    let cancelled = false
    const sync = () => {
      Promise.all([fetchOrdersFromDb(), fetchFeedbackFromDb()]).then(
        ([dbOrders, dbFeedback]) => {
          if (cancelled) return
          if (Array.isArray(dbOrders)) setOrders(dbOrders)
          if (Array.isArray(dbFeedback)) setFeedbackList(dbFeedback)
        }
      )
    }
    sync()
    const timer = setInterval(sync, 15_000)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [adminUser])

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
  const isAdminPathOrHash = () => {
    const path = window.location.pathname.replace(/\/+$/, '')
    return path === '/admin' || window.location.hash === '#admin'
  }
  const [isAdminRoute, setIsAdminRoute] = useState(isAdminPathOrHash)
  const [adminEmail, setAdminEmail] = useState('')
  const [adminPassword, setAdminPassword] = useState('')
  const [showAdminPass, setShowAdminPass] = useState(false)
  const [adminError, setAdminError] = useState('')
  const [adminSubmitting, setAdminSubmitting] = useState(false)
  const [failedAttempts, setFailedAttempts] = useState(0)
  const [lockedUntil, setLockedUntil] = useState(0)

  useEffect(() => {
    try {
      localStorage.setItem('vip_my_order_ids', JSON.stringify(myOrderIds))
    } catch {
      // ignore storage errors
    }
  }, [myOrderIds])

  useEffect(() => {
    const onRouteChange = () => setIsAdminRoute(isAdminPathOrHash())
    window.addEventListener('hashchange', onRouteChange)
    window.addEventListener('popstate', onRouteChange)
    return () => {
      window.removeEventListener('hashchange', onRouteChange)
      window.removeEventListener('popstate', onRouteChange)
    }
  }, [])

  async function handleAdminLogin(e) {
    e.preventDefault()
    setAdminError('')

    const now = Date.now()
    if (lockedUntil > now) {
      const secs = Math.ceil((lockedUntil - now) / 1000)
      setAdminError(`Too many failed attempts. Please wait ${secs}s and try again.`)
      return
    }

    const email = adminEmail.trim()
    const password = adminPassword
    if (!email || !password) {
      setAdminError('Please enter both admin username/email and password.')
      return
    }

    setAdminSubmitting(true)
    const res = await signInAdmin(email, password)
    setAdminSubmitting(false)

    if (res.ok) {
      setFailedAttempts(0)
      setLockedUntil(0)
      setAdminUser(res.user)
      setActiveView('admin')
      setAdminEmail('')
      setAdminPassword('')
      showToast('Signed in as Admin')
    } else {
      const nextAttempts = failedAttempts + 1
      setFailedAttempts(nextAttempts)
      if (nextAttempts >= 5) {
        setLockedUntil(Date.now() + 60_000)
        setFailedAttempts(0)
        setAdminError('Too many failed attempts. Sign-in locked for 60 seconds.')
      } else {
        setAdminError(res.error || 'Invalid admin username or password.')
      }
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
    const routeMap = {
      home: '/',
      shop: '/shop',
      offers: '/offers',
      about: '/about',
      contact: '/contact',
      cart: '/cart',
      checkout: '/checkout',
      account: '/account',
      admin: '/admin',
    }
    if (routeMap[page] && location.pathname !== routeMap[page]) {
      navigate(routeMap[page])
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleSelectProduct(product) {
    setSelectedProduct(product)
    setCurrentPage('product')
    setMobileMenuOpen(false)
    navigate(`/product/${encodeURIComponent(product.id)}`)
    window.scrollTo({ top: 0, behavior: 'smooth' })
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
    const liveProduct = products.find((p) => p.id === productId)
    const maxStock = liveProduct ? (liveProduct.stock ?? 20) : (product.stock ?? 20)

    if (maxStock <= 0) {
      showToast(`${product.name} is currently out of stock`)
      return
    }

    const currentInCartForProduct = cart
      .filter((item) => item.productId === productId)
      .reduce((sum, item) => sum + item.qty, 0)

    if (currentInCartForProduct + qty > maxStock) {
      showToast(`Only ${maxStock} left in stock for ${product.name}`)
      return
    }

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
    setCart((prev) => {
      const target = prev[index]
      if (!target) return prev
      if (delta > 0) {
        const liveProduct = products.find((p) => p.id === target.productId)
        const maxStock = liveProduct ? (liveProduct.stock ?? 20) : 20
        const totalInCart = prev
          .filter((item) => item.productId === target.productId)
          .reduce((sum, item) => sum + item.qty, 0)
        if (totalInCart + delta > maxStock) {
          showToast(`Only ${maxStock} left in stock for ${target.name}`)
          return prev
        }
      }
      return prev
        .map((item, i) =>
          i === index ? { ...item, qty: Math.max(0, item.qty + delta) } : item
        )
        .filter((item) => item.qty > 0)
    })
  }

  function handleRemoveCartItem(index) {
    setCart((prev) => prev.filter((_, i) => i !== index))
  }

  function handlePlaceOrder(orderPayload) {
    const newOrder = {
      id: `VIP-${Math.floor(1050 + Math.random() * 8900)}`,
      status: 'Pending',
      ...orderPayload,
      createdAt: new Date().toISOString(),
    }
    setOrders((prev) => [newOrder, ...prev])
    setMyOrderIds((prev) => [newOrder.id, ...prev])
    setCart([])

    // Optimistically decrement remaining stock in local state & storage
    setProducts((prev) => {
      const next = prev.map((prod) => {
        const orderedQty = (newOrder.items || [])
          .filter((i) => i.productId === prod.id)
          .reduce((sum, i) => sum + (Number(i.qty) || 1), 0)
        if (orderedQty <= 0) return prod
        return { ...prod, stock: Math.max(0, (prod.stock ?? 20) - orderedQty) }
      })
      saveProducts(next)
      return next
    })

    createOrderSecureInDb(newOrder).then((res) => {
      if (isSupabaseConfigured && !res?.ok) {
        showToast(res?.error?.message || 'Order saved locally, but cloud sync failed.')
      } else if (isSupabaseConfigured) {
        // Re-sync authoritative remaining stock from Supabase
        fetchProductsFromDb().then((dbProducts) => {
          if (Array.isArray(dbProducts) && dbProducts.length > 0) {
            setProducts(dbProducts)
            saveProducts(dbProducts)
          }
        })
      }
    })
    showToast(`Order ${newOrder.id} placed!`)
    return newOrder
  }

  function handleCancelOrder(orderId) {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId && o.status === 'Pending' ? { ...o, status: 'Cancelled' } : o))
    )
    updateOrderStatusInDb(orderId, 'Cancelled')
    showToast(`Order ${orderId} cancelled`)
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

  async function handleSignOut() {
    if (adminUser) {
      await signOutAdmin()
      setAdminUser(null)
    }
    setAuthSession(null)
    saveAuthSession(null)
    setActiveView('customer')
    navigateTo('home')
  }

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  )

  const isAdmin = Boolean(adminUser)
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

          {(authSession || isAdmin) && (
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
              <span className="vip-section-kicker">PROTECTED ADMIN ACCESS</span>
              <h1 className="vip-section-title" style={{ marginBottom: 8 }}>
                Admin Sign In
              </h1>
              <p style={{ fontSize: 13, color: '#555555', margin: '0 0 18px' }}>
                Secured with Supabase Auth. Only authorized admin accounts can access this portal.
              </p>
              {authChecking ? (
                <p style={{ fontSize: 13, color: '#555555' }}>Verifying session…</p>
              ) : (
                <form onSubmit={handleAdminLogin} style={{ display: 'grid', gap: 14 }}>
                  <input
                    type="text"
                    autoComplete="username"
                    placeholder="Admin Username or Email"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    required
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
                      autoComplete="current-password"
                      placeholder="Password"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      required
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
                  <button
                    type="submit"
                    className="btn-primary-yellow"
                    disabled={adminSubmitting}
                  >
                    {adminSubmitting ? 'Verifying…' : 'Sign In to Admin'}
                  </button>
                </form>
              )}
            </div>
          </section>
        ) : activeView === 'admin' && isAdmin ? (
          <AdminPortal
            adminUser={adminUser}
            adminCreds={{ username: adminUser?.username || adminUser?.email || '', displayName: adminUser?.fullName || 'Admin' }}
            onUpdateAdminCreds={async (nextCreds) => {
              const res = await updateAdminPassword(nextCreds.password)
              if (res.ok) {
                showToast('Admin password updated')
              }
              return res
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
            onRefreshOrders={async () => {
              await refreshOrdersFromDb()
              showToast('Orders synced')
            }}
            onAddManualOrder={(orderPayload) => {
              const newOrder = {
                id: `VIP-${Math.floor(1050 + Math.random() * 8900)}`,
                status: 'Confirmed',
                ...orderPayload,
                createdAt: new Date().toISOString(),
              }
              setOrders((prev) => [newOrder, ...prev])
              insertOrderInDb(newOrder).then((res) => {
                if (isSupabaseConfigured && !res?.ok) {
                  showToast('Saved locally, but cloud sync failed.')
                }
              })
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
                orders={orders}
                feedbackList={feedbackList}
                banners={banners}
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
                orders={orders}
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
                offers={offers}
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
                  onCancelOrder={handleCancelOrder}
                  orders={orders}
                  feedbackList={feedbackList}
                  onSubmitFeedback={handleSubmitFeedback}
                  activeTab={customerTab}
                  onChangeTab={setCustomerTab}
                  customerUser={customerUser}
                  onCustomerAuthSuccess={(user) => {
                    const cust = {
                      role: 'customer',
                      id: user.id,
                      email: user.email,
                      fullName: user.user_metadata?.full_name || user.email,
                      phone: user.user_metadata?.phone || '',
                    }
                    setAuthSession(cust)
                    saveAuthSession(cust)
                    showToast('Signed in successfully!')
                  }}
                  myOrderIds={myOrderIds}
                  products={products}
                  offers={offers}
                  wishlist={wishlist}
                  onToggleWishlist={handleToggleWishlist}
                  storeSettings={storeSettings}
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
