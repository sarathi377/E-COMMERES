import {
  getInitialCustomers,
  getInitialFeedback,
  getInitialOrders,
  SHOP_INFO,
} from '../data/storeData'

const ORDERS_KEY = 'vip_menswear_orders_v1'
const FEEDBACK_KEY = 'vip_menswear_feedback_v1'
const INTEGRATIONS_KEY = 'vip_menswear_integrations_v1'
const CUSTOMERS_KEY = 'vip_menswear_customers_v1'
const AUTH_SESSION_KEY = 'vip_menswear_auth_session_v2'

export const DEFAULT_INTEGRATIONS = {
  activeBackend: 'supabase',
  firebaseProjectId: 'vip-menswear-chennai',
  supabaseUrl: 'https://noopuskbdoqhyrjeozyt.supabase.co',
  mongodbUri: 'mongodb://127.0.0.1:27017/vip_menswear',
  googleMapsApiKey: 'configured-maps-link',
  whatsappNumber: SHOP_INFO.whatsappNumber,
}

function readStorage(key, fallbackFactory) {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) {
      const seed = fallbackFactory()
      window.localStorage.setItem(key, JSON.stringify(seed))
      return seed
    }
    return JSON.parse(raw)
  } catch {
    return fallbackFactory()
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage quota errors in restricted contexts
  }
}

export function loadOrders() {
  return readStorage(ORDERS_KEY, getInitialOrders)
}

export function saveOrders(orders) {
  writeStorage(ORDERS_KEY, orders)
}

export function loadFeedback() {
  return readStorage(FEEDBACK_KEY, getInitialFeedback)
}

export function saveFeedback(feedback) {
  writeStorage(FEEDBACK_KEY, feedback)
}

export function loadIntegrations() {
  return readStorage(INTEGRATIONS_KEY, () => DEFAULT_INTEGRATIONS)
}

export function saveIntegrations(config) {
  writeStorage(INTEGRATIONS_KEY, config)
}

export function loadCustomers() {
  return readStorage(CUSTOMERS_KEY, getInitialCustomers)
}

export function saveCustomers(customers) {
  writeStorage(CUSTOMERS_KEY, customers)
}

export function loadAuthSession() {
  return readStorage(AUTH_SESSION_KEY, () => null)
}

export function saveAuthSession(session) {
  writeStorage(AUTH_SESSION_KEY, session)
}

export function calculateRevenueStats(orders) {
  const now = new Date()
  const todayKey = now.toISOString().slice(0, 10)
  const monthKey = now.toISOString().slice(0, 7)
  const yearKey = String(now.getFullYear())

  let dailyRevenue = 0
  let monthlyRevenue = 0
  let yearlyRevenue = 0
  let dailyOrders = 0
  let monthlyOrders = 0
  let yearlyOrders = 0

  const monthlyMap = new Map()
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = d.toISOString().slice(0, 7)
    const label = d.toLocaleString('en-IN', { month: 'short' })
    monthlyMap.set(key, { key, label, revenue: 0, orders: 0 })
  }

  for (const order of orders) {
    const created = order.createdAt || now.toISOString()
    const dayPart = created.slice(0, 10)
    const monthPart = created.slice(0, 7)
    const yearPart = created.slice(0, 4)
    const amount = Number(order.total) || 0

    if (dayPart === todayKey) {
      dailyRevenue += amount
      dailyOrders += 1
    }
    if (monthPart === monthKey) {
      monthlyRevenue += amount
      monthlyOrders += 1
    }
    if (yearPart === yearKey) {
      yearlyRevenue += amount
      yearlyOrders += 1
    }

    if (monthlyMap.has(monthPart)) {
      const bucket = monthlyMap.get(monthPart)
      bucket.revenue += amount
      bucket.orders += 1
    }
  }

  const totalRevenue = orders.reduce((sum, o) => sum + (Number(o.total) || 0), 0)
  const avgOrderValue = orders.length ? Math.round(totalRevenue / orders.length) : 0

  return {
    dailyRevenue,
    monthlyRevenue,
    yearlyRevenue,
    dailyOrders,
    monthlyOrders,
    yearlyOrders,
    totalOrders: orders.length,
    avgOrderValue,
    monthlySeries: Array.from(monthlyMap.values()),
  }
}

export function getBestSellingProducts(orders, products) {
  const tally = new Map()

  for (const product of products) {
    tally.set(product.id, {
      id: product.id,
      name: product.name,
      category: product.category,
      priceLabel: product.priceLabel,
      unitsSold: 0,
      revenue: 0,
    })
  }

  for (const order of orders) {
    for (const item of order.items || []) {
      const current = tally.get(item.productId) || {
        id: item.productId,
        name: item.name,
        category: 'Catalog',
        priceLabel: `₹${item.unitPrice}`,
        unitsSold: 0,
        revenue: 0,
      }
      const qty = Number(item.qty) || 1
      const unitPrice = Number(item.unitPrice) || 0
      current.unitsSold += qty
      current.revenue += qty * unitPrice
      tally.set(current.id, current)
    }
  }

  const ranked = Array.from(tally.values())
    .filter((entry) => entry.unitsSold > 0)
    .sort((a, b) => b.unitsSold - a.unitsSold || b.revenue - a.revenue)

  const topProduct = ranked[0] || null
  let suggestion = 'Place customer orders to unlock live best-seller recommendations.'
  if (topProduct) {
    suggestion = `Feature "${topProduct.name}" (${topProduct.unitsSold} units sold · ₹${topProduct.revenue.toLocaleString('en-IN')}) in storefront highlights and bundle it with Formal Pant (₹299) to boost average basket value.`
  }

  return {
    topProduct,
    topList: ranked.slice(0, 5),
    suggestion,
  }
}

export function buildWhatsAppOrderUrl({
  customerName,
  phone,
  address,
  items,
  total,
  paymentMethod,
  quality,
  orderId,
}) {
  const lines = [
    `*${SHOP_INFO.name}* — New Order${orderId ? ` (${orderId})` : ''}`,
    `Location: ${SHOP_INFO.location}`,
    '',
    `*Customer:* ${customerName}`,
    `*Phone:* ${phone}`,
    `*Address:* ${address}`,
    `*Quality / Fit:* ${quality}`,
    `*Payment:* ${paymentMethod}`,
    '',
    '*Items:*',
    ...items.map(
      (item, idx) =>
        `${idx + 1}. ${item.name} (${item.size}) x${item.qty} — ₹${item.unitPrice * item.qty}`
    ),
    '',
    `*Total:* ₹${total}`,
  ]

  return `https://wa.me/${SHOP_INFO.whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`
}

export function buildWhatsAppProductUrl(product, size = 'L') {
  const text = `Hi ${SHOP_INFO.name}, I would like to enquire/order:\n• ${product.name} (${product.priceLabel})\n• Preferred Size: ${size}\nStore: ${SHOP_INFO.location}`
  return `https://wa.me/${SHOP_INFO.whatsappNumber}?text=${encodeURIComponent(text)}`
}

// --- PROFFINATE TEXTILE MANAGEMENT STORAGE ---
const INVENTORY_KEY = 'vip_proffinate_inventory_v1'
const SUPPLIERS_KEY = 'vip_proffinate_suppliers_v1'
const PURCHASES_KEY = 'vip_proffinate_purchases_v1'
const EXPENSES_KEY = 'vip_proffinate_expenses_v1'
const MOVEMENTS_KEY = 'vip_proffinate_movements_v1'
const SHOP_SETTINGS_KEY = 'vip_proffinate_shop_settings_v1'
const INVOICE_SEQ_KEY = 'vip_proffinate_invoice_seq_v1'

export function getDefaultShopSettings() {
  return {
    legalName: SHOP_INFO.legalName,
    address: SHOP_INFO.location,
    phone: SHOP_INFO.phoneDisplay,
    gstin: SHOP_INFO.gstin,
    state: SHOP_INFO.state,
    stateCode: SHOP_INFO.stateCode,
    invoicePrefix: SHOP_INFO.invoicePrefix,
    defaultGstRate: 5,
  }
}

export function loadShopSettings() {
  return readStorage(SHOP_SETTINGS_KEY, getDefaultShopSettings)
}

export function saveShopSettings(settings) {
  writeStorage(SHOP_SETTINGS_KEY, settings)
}

export function getNextInvoiceNumber(prefix = SHOP_INFO.invoicePrefix) {
  const current = Number(readStorage(INVOICE_SEQ_KEY, () => 1001))
  writeStorage(INVOICE_SEQ_KEY, current + 1)
  return `${prefix}${current}`
}

export function loadInventory(seedProducts = []) {
  return readStorage(INVENTORY_KEY, () =>
    seedProducts.map((p, idx) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      sku: `VIP-${String(idx + 1).padStart(3, '0')}`,
      hsn: p.category === 'Pant' ? '6203' : p.category === 'T-Shirt' ? '6109' : '6205',
      unit: 'PCS',
      purchasePrice: Math.round((p.price || 399) * 0.62),
      sellingPrice: p.price || 399,
      gstRate: (p.price || 399) >= 1000 ? 12 : 5,
      stock: 18 + (idx % 5) * 4,
      lowStockThreshold: 6,
    }))
  )
}

export function saveInventory(items) {
  writeStorage(INVENTORY_KEY, items)
}

export function loadSuppliers() {
  return readStorage(SUPPLIERS_KEY, () => [
    { id: 'sup-1', name: 'Tiruppur Cotton Mills', phone: '+91 98422 11223', gstin: '33AAACT1234A1Z2', city: 'Tiruppur' },
    { id: 'sup-2', name: 'Chennai Wholesale Garments', phone: '+91 98401 55667', gstin: '33AAACC5678B1Z9', city: 'Chennai' },
  ])
}

export function saveSuppliers(suppliers) {
  writeStorage(SUPPLIERS_KEY, suppliers)
}

export function loadPurchases() {
  return readStorage(PURCHASES_KEY, () => [])
}

export function savePurchases(purchases) {
  writeStorage(PURCHASES_KEY, purchases)
}

export function loadExpenses() {
  return readStorage(EXPENSES_KEY, () => [
    { id: 'exp-1', category: 'Shop Rent', amount: 18000, date: new Date().toISOString().slice(0, 10), notes: 'Monthly Mylapore shop rent' },
    { id: 'exp-2', category: 'Electricity & Internet', amount: 2400, date: new Date().toISOString().slice(0, 10), notes: 'EB & Wi-Fi bill' },
  ])
}

export function saveExpenses(expenses) {
  writeStorage(EXPENSES_KEY, expenses)
}

export function loadMovements() {
  return readStorage(MOVEMENTS_KEY, () => [])
}

export function saveMovements(movements) {
  writeStorage(MOVEMENTS_KEY, movements)
}

const CUSTOM_PRODUCTS_KEY = 'vip_proffinate_products_v1'
const OFFERS_KEY = 'vip_proffinate_offers_v1'

export function loadProducts(seedProducts = []) {
  return readStorage(CUSTOM_PRODUCTS_KEY, () => seedProducts)
}

export function saveProducts(products) {
  writeStorage(CUSTOM_PRODUCTS_KEY, products)
}

export function loadOffers() {
  return readStorage(OFFERS_KEY, () => [
    {
      id: 'offer-1',
      title: 'Mylapore Festive Combo Offer',
      subtitle: 'Any 2 Casual Shirts + 1 Formal Pant starting at ₹899',
      badge: 'COMBO DEAL',
      active: true,
    },
    {
      id: 'offer-2',
      title: 'Weekend Walk-In Special',
      subtitle: 'Flat ₹100 OFF on purchases above ₹999 in-store',
      badge: 'IN-STORE',
      active: true,
    },
  ])
}

export function saveOffers(offers) {
  writeStorage(OFFERS_KEY, offers)
}
