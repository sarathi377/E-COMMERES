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
    discountPercentage: row.discount_percentage != null ? Number(row.discount_percentage) : undefined,
    priceLabel: row.price_label,
    quality: row.quality || 'Premium Export Grade',
    description: row.description || '',
    image: row.image || '',
    images: Array.isArray(row.images) && row.images.length > 0 ? row.images : (row.image ? [row.image] : []),
    sizes: Array.isArray(row.sizes) && row.sizes.length > 0 ? row.sizes : undefined,
    badge: row.badge || undefined,
    colors: row.colors || undefined,
    variants: row.variants || undefined,
    stock: row.stock ?? 20,
    sku: row.sku || undefined,
    hsn: row.hsn || '6205',
    gstRate: row.gst_rate ?? 5,
    status: row.status || 'active',
    isFeatured: Boolean(row.is_featured),
    isNewArrival: Boolean(row.is_new_arrival),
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
    discount_percentage: p.discountPercentage != null ? Number(p.discountPercentage) : 0,
    price_label: p.priceLabel || `₹${p.price}`,
    quality: p.quality || 'Premium Export Grade',
    description: p.description || '',
    image: p.image || '',
    images: Array.isArray(p.images) ? p.images : (p.image ? [p.image] : []),
    sizes: Array.isArray(p.sizes) ? p.sizes : ['S', 'M', 'L', 'XL', 'XXL'],
    badge: p.badge || null,
    colors: p.colors || null,
    variants: p.variants || null,
    stock: Number(p.stock ?? 20),
    sku: p.sku || null,
    hsn: p.hsn || '6205',
    gst_rate: Number(p.gstRate ?? 5),
    status: p.status || 'active',
    is_featured: Boolean(p.isFeatured),
    is_new_arrival: Boolean(p.isNewArrival),
  }
}

function mapOrderFromDb(row) {
  return {
    id: row.id,
    userId: row.user_id || undefined,
    customerName: row.customer_name,
    phone: row.phone,
    address: row.address,
    items: Array.isArray(row.items) ? row.items : [],
    subtotal: row.subtotal != null ? Number(row.subtotal) : Number(row.total) || 0,
    discountAmount: Number(row.discount_amount) || 0,
    deliveryCharge: Number(row.delivery_charge) || 0,
    couponCode: row.coupon_code || undefined,
    total: Number(row.total) || 0,
    quality: row.quality || '',
    paymentMethod: row.payment_method || 'WhatsApp Order',
    paymentRef: row.payment_ref || undefined,
    paymentStatus: row.payment_status || 'pending',
    status: row.status || 'Pending',
    cancellationReason: row.cancellation_reason || undefined,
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

// --- Customer Auth & Profile ---
export async function signUpCustomer({ email, password, fullName, phone }) {
  if (!isSupabaseConfigured) return { ok: false, error: 'Supabase is not configured.' }
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: { full_name: fullName.trim(), phone: phone.trim() },
    },
  })
  if (error) return { ok: false, error: error.message }
  if (data?.user) {
    await supabase.from('profiles').upsert({
      id: data.user.id,
      full_name: fullName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      role: 'customer',
    })
  }
  return { ok: true, user: data?.user || null, session: data?.session || null }
}

export async function signInCustomer(email, password) {
  if (!isSupabaseConfigured) return { ok: false, error: 'Supabase is not configured.' }
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  })
  if (error) return { ok: false, error: error.message }
  return { ok: true, user: data.user, session: data.session }
}

export async function resetCustomerPassword(email) {
  if (!isSupabaseConfigured) return { ok: false, error: 'Supabase is not configured.' }
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}/account`,
  })
  if (error) return { ok: false, error: error.message }
  return { ok: true }
}

export async function fetchCustomerProfile(userId) {
  if (!isSupabaseConfigured || !userId) return null
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  if (error) return null
  return data
}

export async function upsertCustomerProfile(profile) {
  if (!isSupabaseConfigured || !profile?.id) return { ok: false }
  const { error } = await supabase.from('profiles').upsert({
    id: profile.id,
    full_name: profile.fullName || '',
    phone: profile.phone || '',
    email: profile.email || '',
    updated_at: new Date().toISOString(),
  })
  return error ? { ok: false, error } : { ok: true }
}

export async function fetchCustomerOrdersFromDb(userId) {
  if (!isSupabaseConfigured || !userId) return null
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) return null
  return data.map(mapOrderFromDb)
}

// --- Addresses & Wishlists ---
export async function fetchAddressesFromDb(userId) {
  if (!isSupabaseConfigured || !userId) return []
  const { data, error } = await supabase
    .from('addresses')
    .select('*')
    .eq('user_id', userId)
    .order('is_default', { ascending: false })
  if (error) return []
  return data
}

export async function upsertAddressInDb(address) {
  if (!isSupabaseConfigured || !address?.user_id) return { ok: false }
  const { data, error } = await supabase.from('addresses').upsert(address).select().single()
  return error ? { ok: false, error } : { ok: true, data }
}

export async function deleteAddressFromDb(id) {
  if (!isSupabaseConfigured) return { ok: false }
  const { error } = await supabase.from('addresses').delete().eq('id', id)
  return error ? { ok: false, error } : { ok: true }
}

// --- Secure Order & Coupon RPCs ---
export async function validateCouponInDb(code, subtotal) {
  if (!isSupabaseConfigured) return { valid: false, message: 'Coupons require online database connection.' }
  const { data, error } = await supabase.rpc('validate_coupon_preview', {
    p_code: code,
    p_subtotal: Number(subtotal) || 0,
  })
  if (error) return { valid: false, message: 'Unable to validate coupon right now.' }
  return data
}

export async function createOrderSecureInDb(order) {
  if (!isSupabaseConfigured) return { ok: false }
  const { data, error } = await supabase.rpc('create_order_secure', {
    p_order_id: order.id,
    p_customer_name: order.customerName,
    p_phone: order.phone,
    p_address: order.address,
    p_items: order.items || [],
    p_payment_method: order.paymentMethod || 'WhatsApp Order',
    p_payment_ref: order.paymentRef || null,
    p_quality: order.quality || 'Premium Export Grade',
    p_coupon_code: order.couponCode || null,
  })
  if (error) {
    // Graceful fallback if v2 RPC hasn't been deployed to Supabase yet
    if (error.message?.includes('create_order_secure')) {
      return insertOrderInDb(order)
    }
    return { ok: false, error }
  }
  return { ok: true, data }
}

// --- Categories, Coupons, Banners, Settings & Newsletter ---
export async function fetchCategoriesFromDb() {
  if (!isSupabaseConfigured) return null
  const { data, error } = await supabase.from('categories').select('*').order('sort_order', { ascending: true })
  return error ? null : data
}

export async function upsertCategoryInDb(cat) {
  if (!isSupabaseConfigured) return { ok: false }
  const { error } = await supabase.from('categories').upsert(cat, { onConflict: 'id' })
  return error ? { ok: false, error } : { ok: true }
}

export async function deleteCategoryFromDb(id) {
  if (!isSupabaseConfigured) return { ok: false }
  const { error } = await supabase.from('categories').delete().eq('id', id)
  return error ? { ok: false, error } : { ok: true }
}

export async function fetchCouponsFromDb() {
  if (!isSupabaseConfigured) return null
  const { data, error } = await supabase.from('coupons').select('*').order('created_at', { ascending: false })
  return error ? null : data
}

export async function upsertCouponInDb(coupon) {
  if (!isSupabaseConfigured) return { ok: false }
  const { error } = await supabase.from('coupons').upsert(coupon, { onConflict: 'id' })
  return error ? { ok: false, error } : { ok: true }
}

export async function deleteCouponFromDb(id) {
  if (!isSupabaseConfigured) return { ok: false }
  const { error } = await supabase.from('coupons').delete().eq('id', id)
  return error ? { ok: false, error } : { ok: true }
}

export async function fetchBannersFromDb() {
  if (!isSupabaseConfigured) return null
  const { data, error } = await supabase.from('banners').select('*').order('created_at', { ascending: false })
  return error ? null : data
}

export async function upsertBannerInDb(banner) {
  if (!isSupabaseConfigured) return { ok: false }
  const { error } = await supabase.from('banners').upsert(banner, { onConflict: 'id' })
  return error ? { ok: false, error } : { ok: true }
}

export async function deleteBannerFromDb(id) {
  if (!isSupabaseConfigured) return { ok: false }
  const { error } = await supabase.from('banners').delete().eq('id', id)
  return error ? { ok: false, error } : { ok: true }
}

export async function fetchStoreSettingsFromDb() {
  if (!isSupabaseConfigured) return null
  const { data, error } = await supabase.from('store_settings').select('*').eq('id', 'default').maybeSingle()
  return error ? null : data
}

export async function upsertStoreSettingsInDb(settings) {
  if (!isSupabaseConfigured) return { ok: false }
  const { error } = await supabase.from('store_settings').upsert({ ...settings, id: 'default', updated_at: new Date().toISOString() })
  return error ? { ok: false, error } : { ok: true }
}

export async function subscribeNewsletterInDb(email) {
  if (!isSupabaseConfigured) return { ok: true, localOnly: true }
  const { error } = await supabase.from('newsletter_subscribers').insert({ email: email.trim().toLowerCase() })
  if (error && error.code === '23505') return { ok: true, alreadySubscribed: true }
  return error ? { ok: false, error } : { ok: true }
}

export async function uploadProductImageInDb(file, folder = 'products') {
  if (!isSupabaseConfigured || !file) return { ok: false, error: 'Supabase not configured.' }
  const ext = file.name?.split('.').pop() || 'jpg'
  const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const { error } = await supabase.storage.from('product-images').upload(fileName, file, {
    cacheControl: '3600',
    upsert: false,
  })
  if (error) return { ok: false, error: error.message }
  const { data } = supabase.storage.from('product-images').getPublicUrl(fileName)
  return { ok: true, url: data?.publicUrl || '' }
}

export { isSupabaseConfigured }
