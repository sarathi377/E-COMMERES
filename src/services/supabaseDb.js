import { isSupabaseConfigured, supabase } from './supabaseClient'

function mapProductFromDb(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    streetCategory: row.street_category || undefined,
    price: row.price,
    maxPrice: row.max_price ?? undefined,
    originalPrice: row.original_price ?? undefined,
    discountLabel: row.discount_label || undefined,
    priceLabel: row.price_label,
    quality: row.quality || 'Premium Export Grade',
    description: row.description || '',
    image: row.image || '',
    badge: row.badge || undefined,
    colors: row.colors || undefined,
    variants: row.variants || undefined,
    stock: row.stock ?? 20,
    sku: row.sku || undefined,
    hsn: row.hsn || '6205',
    gstRate: row.gst_rate ?? 5,
    createdAt: row.created_at,
  }
}

function mapProductToDb(p) {
  return {
    id: p.id,
    name: p.name,
    category: p.category,
    street_category: p.streetCategory || null,
    price: Number(p.price) || 0,
    max_price: p.maxPrice != null ? Number(p.maxPrice) : null,
    original_price: p.originalPrice != null ? Number(p.originalPrice) : null,
    discount_label: p.discountLabel || null,
    price_label: p.priceLabel || `₹${p.price}`,
    quality: p.quality || 'Premium Export Grade',
    description: p.description || '',
    image: p.image || '',
    badge: p.badge || null,
    colors: p.colors || null,
    variants: p.variants || null,
    stock: Number(p.stock ?? 20),
    sku: p.sku || null,
    hsn: p.hsn || '6205',
    gst_rate: Number(p.gstRate ?? 5),
  }
}

function mapOrderFromDb(row) {
  return {
    id: row.id,
    customerName: row.customer_name,
    phone: row.phone,
    address: row.address,
    items: Array.isArray(row.items) ? row.items : [],
    total: Number(row.total) || 0,
    quality: row.quality || '',
    paymentMethod: row.payment_method || 'WhatsApp Order',
    paymentRef: row.payment_ref || undefined,
    status: row.status || 'Pending',
    createdAt: row.created_at,
  }
}

function mapOrderToDb(o) {
  return {
    id: o.id,
    customer_name: o.customerName,
    phone: o.phone,
    address: o.address,
    items: o.items || [],
    total: Number(o.total) || 0,
    quality: o.quality || '',
    payment_method: o.paymentMethod || 'WhatsApp Order',
    payment_ref: o.paymentRef || null,
    status: o.status || 'Pending',
    created_at: o.createdAt || new Date().toISOString(),
  }
}

function mapFeedbackFromDb(row) {
  return {
    id: row.id,
    customerName: row.customer_name,
    phone: row.phone || 'Not provided',
    productName: row.product_name,
    rating: Number(row.rating) || 5,
    comment: row.comment,
    reviewed: Boolean(row.reviewed),
    adminNote: row.admin_note || '',
    createdAt: row.created_at,
  }
}

function mapFeedbackToDb(f) {
  return {
    id: f.id,
    customer_name: f.customerName,
    phone: f.phone || 'Not provided',
    product_name: f.productName,
    rating: Number(f.rating) || 5,
    comment: f.comment,
    reviewed: Boolean(f.reviewed),
    admin_note: f.adminNote || '',
    created_at: f.createdAt || new Date().toISOString(),
  }
}

// --- Products ---
export async function fetchProductsFromDb() {
  if (!isSupabaseConfigured) return null
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) {
    console.error('Supabase fetchProducts error:', error)
    return null
  }
  return data.map(mapProductFromDb)
}

export async function upsertProductInDb(product) {
  if (!isSupabaseConfigured) return { ok: false }
  const { error } = await supabase
    .from('products')
    .upsert(mapProductToDb(product), { onConflict: 'id' })
  if (error) {
    console.error('Supabase upsertProduct error:', error)
    return { ok: false, error }
  }
  return { ok: true }
}

export async function deleteProductFromDb(id) {
  if (!isSupabaseConfigured) return { ok: false }
  const { error } = await supabase.from('products').delete().eq('id', id)
  if (error) {
    console.error('Supabase deleteProduct error:', error)
    return { ok: false, error }
  }
  return { ok: true }
}

// --- Offers ---
export async function fetchOffersFromDb() {
  if (!isSupabaseConfigured) return null
  const { data, error } = await supabase
    .from('offers')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) {
    console.error('Supabase fetchOffers error:', error)
    return null
  }
  return data.map((row) => ({
    id: row.id,
    title: row.title,
    subtitle: row.subtitle || '',
    badge: row.badge || 'OFFER',
    active: Boolean(row.active),
  }))
}

export async function upsertOfferInDb(offer) {
  if (!isSupabaseConfigured) return { ok: false }
  const { error } = await supabase.from('offers').upsert(
    {
      id: offer.id,
      title: offer.title,
      subtitle: offer.subtitle || '',
      badge: offer.badge || 'OFFER',
      active: Boolean(offer.active),
    },
    { onConflict: 'id' }
  )
  if (error) {
    console.error('Supabase upsertOffer error:', error)
    return { ok: false, error }
  }
  return { ok: true }
}

export async function deleteOfferFromDb(id) {
  if (!isSupabaseConfigured) return { ok: false }
  const { error } = await supabase.from('offers').delete().eq('id', id)
  if (error) {
    console.error('Supabase deleteOffer error:', error)
    return { ok: false, error }
  }
  return { ok: true }
}

// --- Orders ---
export async function fetchOrdersFromDb() {
  if (!isSupabaseConfigured) return null
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) {
    console.error('Supabase fetchOrders error:', error)
    return null
  }
  return data.map(mapOrderFromDb)
}

export async function insertOrderInDb(order) {
  if (!isSupabaseConfigured) return { ok: false }
  const { error } = await supabase.from('orders').insert(mapOrderToDb(order))
  if (error) {
    console.error('Supabase insertOrder error:', error)
    return { ok: false, error }
  }
  return { ok: true }
}

export async function updateOrderStatusInDb(orderId, status) {
  if (!isSupabaseConfigured) return { ok: false }
  const { error } = await supabase
    .from('orders')
    .update({ status })
    .eq('id', orderId)
  if (error) {
    console.error('Supabase updateOrderStatus error:', error)
    return { ok: false, error }
  }
  return { ok: true }
}

// --- Feedback ---
export async function fetchFeedbackFromDb() {
  if (!isSupabaseConfigured) return null
  const { data, error } = await supabase
    .from('feedback')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) {
    console.error('Supabase fetchFeedback error:', error)
    return null
  }
  return data.map(mapFeedbackFromDb)
}

export async function insertFeedbackInDb(entry) {
  if (!isSupabaseConfigured) return { ok: false }
  const { error } = await supabase.from('feedback').insert(mapFeedbackToDb(entry))
  if (error) {
    console.error('Supabase insertFeedback error:', error)
    return { ok: false, error }
  }
  return { ok: true }
}

export async function updateFeedbackInDb(fbId, patch) {
  if (!isSupabaseConfigured) return { ok: false }
  const dbPatch = {}
  if (patch.adminNote !== undefined) dbPatch.admin_note = patch.adminNote
  if (patch.reviewed !== undefined) dbPatch.reviewed = Boolean(patch.reviewed)
  const { error } = await supabase
    .from('feedback')
    .update(dbPatch)
    .eq('id', fbId)
  if (error) {
    console.error('Supabase updateFeedback error:', error)
    return { ok: false, error }
  }
  return { ok: true }
}

// --- Admin Auth (Supabase Auth + app_metadata.role === 'admin') ---
export function isAdminUser(user) {
  return Boolean(user && user.app_metadata?.role === 'admin')
}

const ADMIN_USERNAME_DOMAIN = 'vipmenswear.com'

function resolveAdminEmail(identifier) {
  const cleaned = identifier.trim()
  if (cleaned.includes('@')) return cleaned
  return `${cleaned.toLowerCase()}@${ADMIN_USERNAME_DOMAIN}`
}

function formatAdminUser(user) {
  const username = user.user_metadata?.username || user.email
  return {
    id: user.id,
    email: user.email,
    username,
    fullName: user.user_metadata?.full_name || username,
  }
}

export async function signInAdmin(identifier, password) {
  if (!isSupabaseConfigured) {
    return {
      ok: false,
      error: 'Admin sign-in is unavailable because Supabase Auth is not configured.',
    }
  }
  const email = resolveAdminEmail(identifier)
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })
  if (error) {
    return { ok: false, error: error.message || 'Invalid username or password.' }
  }
  if (!isAdminUser(data?.user)) {
    await supabase.auth.signOut()
    return { ok: false, error: 'This account does not have admin access.' }
  }
  return {
    ok: true,
    user: formatAdminUser(data.user),
  }
}

export async function signOutAdmin() {
  if (!isSupabaseConfigured) return
  await supabase.auth.signOut()
}

export async function getVerifiedAdminUser() {
  if (!isSupabaseConfigured) return null
  const { data, error } = await supabase.auth.getUser()
  if (error || !isAdminUser(data?.user)) return null
  return formatAdminUser(data.user)
}

export async function updateAdminPassword(newPassword) {
  if (!isSupabaseConfigured) {
    return { ok: false, error: 'Supabase Auth is not configured.' }
  }
  const { error } = await supabase.auth.updateUser({ password: newPassword })
  if (error) {
    return { ok: false, error: error.message || 'Could not update password.' }
  }
  return { ok: true }
}

export function subscribeToAuthChanges(callback) {
  if (!isSupabaseConfigured) return () => {}
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session)
  })
  return () => data?.subscription?.unsubscribe()
}

export { isSupabaseConfigured }
