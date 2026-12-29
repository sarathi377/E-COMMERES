import { useMemo, useState } from 'react'
import { Printer, MessageCircle, Plus, Trash2, CheckCircle2, Receipt } from 'lucide-react'
import { SHOP_INFO } from '../data/storeData'
import { getNextInvoiceNumber, loadShopSettings } from '../services/storeStorage'

export default function PosInvoice({ inventory, onConfirmSale }) {
  const shopSettings = useMemo(() => loadShopSettings(), [])
  const [search, setSearch] = useState('')
  const [cart, setCart] = useState([])
  const [customerName, setCustomerName] = useState('Walk-in Customer')
  const [customerPhone, setCustomerPhone] = useState('')
  const [customerGstin, setCustomerGstin] = useState('')
  const [supplyType, setSupplyType] = useState('intra') // 'intra' = CGST+SGST, 'inter' = IGST
  const [paymentMethod, setPaymentMethod] = useState('UPI')
  const [discount, setDiscount] = useState(0)
  const [confirmedInvoice, setConfirmedInvoice] = useState(null)

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return inventory.slice(0, 8)
    return inventory.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    )
  }, [inventory, search])

  function addToBill(product) {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id)
      if (existing) {
        return prev.map((i) => (i.id === product.id ? { ...i, qty: i.qty + 1 } : i))
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          sku: product.sku,
          hsn: product.hsn || '6205',
          unit: product.unit || 'PCS',
          rate: Number(product.sellingPrice) || 399,
          gstRate: Number(product.gstRate) || 5,
          qty: 1,
        },
      ]
    })
  }

  function updateQty(id, qty) {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.id !== id))
      return
    }
    setCart((prev) => prev.map((i) => (i.id === id ? { ...i, qty } : i)))
  }

  const totals = useMemo(() => {
    const subTotal = cart.reduce((sum, item) => sum + item.rate * item.qty, 0)
    const discountAmt = Math.min(Number(discount) || 0, subTotal)
    const taxableValue = Math.max(0, subTotal - discountAmt)
    const gstTotal = cart.reduce((sum, item) => {
      const itemShare = subTotal > 0 ? (item.rate * item.qty) / subTotal : 0
      const itemTaxable = taxableValue * itemShare
      return sum + (itemTaxable * item.gstRate) / 100
    }, 0)
    const roundedTax = Math.round(gstTotal * 100) / 100
    const cgst = supplyType === 'intra' ? Math.round((roundedTax / 2) * 100) / 100 : 0
    const sgst = supplyType === 'intra' ? Math.round((roundedTax / 2) * 100) / 100 : 0
    const igst = supplyType === 'inter' ? roundedTax : 0
    const grandTotal = Math.round(taxableValue + roundedTax)
    return { subTotal, discountAmt, taxableValue, cgst, sgst, igst, roundedTax, grandTotal }
  }, [cart, discount, supplyType])

  function handleConfirm() {
    if (cart.length === 0) return
    const invoiceNo = getNextInvoiceNumber(shopSettings.invoicePrefix)
    const invoice = {
      invoiceNo,
      date: new Date().toLocaleString('en-IN'),
      customerName: customerName.trim() || 'Walk-in Customer',
      customerPhone: customerPhone.trim(),
      customerGstin: customerGstin.trim(),
      supplyType,
      paymentMethod,
      items: cart,
      ...totals,
    }
    setConfirmedInvoice(invoice)
    if (onConfirmSale) {
      onConfirmSale(invoice)
    }
    setCart([])
    setDiscount(0)
  }

  function handleWhatsAppShare(inv) {
    const lines = [
      `*${shopSettings.legalName}* — GST Tax Invoice`,
      `Invoice No: *${inv.invoiceNo}*`,
      `Date: ${inv.date}`,
      `Customer: ${inv.customerName}`,
      '',
      '*Items:*',
      ...inv.items.map(
        (i, idx) => `${idx + 1}. ${i.name} (HSN ${i.hsn}) x${i.qty} = ₹${i.rate * i.qty}`
      ),
      '',
      `Taxable: ₹${inv.taxableValue.toFixed(2)}`,
      inv.supplyType === 'intra'
        ? `CGST + SGST: ₹${(inv.cgst + inv.sgst).toFixed(2)}`
        : `IGST: ₹${inv.igst.toFixed(2)}`,
      `*Grand Total: ₹${inv.grandTotal}* (${inv.paymentMethod})`,
      '',
      `Thank you for shopping at ${SHOP_INFO.shortName}, Mylapore!`,
    ]
    const phone = inv.customerPhone.replace(/\D/g, '')
    const target = phone.length >= 10 ? (phone.startsWith('91') ? phone : `91${phone}`) : SHOP_INFO.whatsappNumber
    window.open(
      `https://wa.me/${target}?text=${encodeURIComponent(lines.join('\n'))}`,
      '_blank',
      'noopener,noreferrer'
    )
  }

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div className="admin-panel-card" style={{ padding: '1.25rem', borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Receipt size={18} /> Proffinate POS &amp; GST Billing
          </h3>
          <span style={{ fontSize: '0.8rem', opacity: 0.75 }}>GSTIN: {shopSettings.gstin} • {shopSettings.state}</span>
        </div>

        <input
          type="text"
          placeholder="Search product by name, SKU, or category..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: '100%', padding: '0.65rem 0.9rem', borderRadius: 8, marginBottom: '0.9rem', background: '#111', color: '#fff', border: '1px solid rgba(255,255,255,0.15)' }}
        />

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: '0.65rem' }}>
          {filteredProducts.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => addToBill(p)}
              style={{
                textAlign: 'left',
                padding: '0.7rem',
                borderRadius: 8,
                background: '#F7F7F7',
                border: '1.5px solid #111111',
                color: '#111111',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{p.name}</div>
              <div style={{ fontSize: '0.75rem', color: '#555555' }}>{p.sku} • Stock: {p.stock}</div>
              <div style={{ marginTop: 4, color: '#111111', fontWeight: 800, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>₹{p.sellingPrice}</span>
                <Plus size={14} />
              </div>
            </button>
          ))}
        </div>
      </div>

      {cart.length > 0 && (
        <div style={{ padding: '1.25rem', borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <h4 style={{ marginTop: 0 }}>Current Bill ({cart.length} items)</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem', marginBottom: '1rem' }}>
            <input
              type="text"
              placeholder="Customer Name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              style={{ padding: '0.55rem', borderRadius: 6, background: '#111', color: '#fff', border: '1px solid rgba(255,255,255,0.15)' }}
            />
            <input
              type="text"
              placeholder="Customer Phone (for WhatsApp)"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              style={{ padding: '0.55rem', borderRadius: 6, background: '#111', color: '#fff', border: '1px solid rgba(255,255,255,0.15)' }}
            />
            <input
              type="text"
              placeholder="Customer GSTIN (optional)"
              value={customerGstin}
              onChange={(e) => setCustomerGstin(e.target.value)}
              style={{ padding: '0.55rem', borderRadius: 6, background: '#111', color: '#fff', border: '1px solid rgba(255,255,255,0.15)' }}
            />
            <select
              value={supplyType}
              onChange={(e) => setSupplyType(e.target.value)}
              style={{ padding: '0.55rem', borderRadius: 6, background: '#111', color: '#fff', border: '1px solid rgba(255,255,255,0.15)' }}
            >
              <option value="intra">Intra-State (CGST + SGST)</option>
              <option value="inter">Inter-State (IGST)</option>
            </select>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              style={{ padding: '0.55rem', borderRadius: 6, background: '#111', color: '#fff', border: '1px solid rgba(255,255,255,0.15)' }}
            >
              <option value="UPI">UPI</option>
              <option value="Cash">Cash</option>
              <option value="Card">Card</option>
            </select>
            <input
              type="number"
              min="0"
              placeholder="Discount (₹)"
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              style={{ padding: '0.55rem', borderRadius: 6, background: '#111', color: '#fff', border: '1px solid rgba(255,255,255,0.15)' }}
            />
          </div>

          <div style={{ display: 'grid', gap: '0.5rem', marginBottom: '1rem' }}>
            {cart.map((item) => (
              <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0.75rem', background: 'rgba(255,255,255,0.02)', borderRadius: 6 }}>
                <div>
                  <strong>{item.name}</strong> <span style={{ fontSize: '0.75rem', opacity: 0.7 }}>HSN {item.hsn} • GST {item.gstRate}%</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="number"
                    min="1"
                    value={item.qty}
                    onChange={(e) => updateQty(item.id, Number(e.target.value))}
                    style={{ width: 56, padding: '0.25rem', borderRadius: 4, background: '#111', color: '#fff', border: '1px solid rgba(255,255,255,0.2)' }}
                  />
                  <span>₹{item.rate * item.qty}</span>
                  <button type="button" onClick={() => updateQty(item.id, 0)} style={{ background: 'transparent', border: 'none', color: '#f87171', cursor: 'pointer' }}>
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '0.85rem' }}>
            <div style={{ fontSize: '0.9rem' }}>
              <div>Taxable: ₹{totals.taxableValue.toFixed(2)}</div>
              {supplyType === 'intra' ? (
                <div>CGST: ₹{totals.cgst.toFixed(2)} • SGST: ₹{totals.sgst.toFixed(2)}</div>
              ) : (
                <div>IGST: ₹{totals.igst.toFixed(2)}</div>
              )}
              <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#111111', marginTop: 4 }}>
                Grand Total: ₹{totals.grandTotal}
              </div>
            </div>
            <button
              type="button"
              onClick={handleConfirm}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '0.7rem 1.25rem', borderRadius: 8, background: '#facc15', color: '#111', fontWeight: 700, border: 'none', cursor: 'pointer' }}
            >
              <CheckCircle2 size={18} /> Confirm Sale &amp; Generate Invoice
            </button>
          </div>
        </div>
      )}

      {confirmedInvoice && (
        <div
          id="printable-gst-invoice"
          style={{
            padding: '1.5rem',
            borderRadius: 12,
            background: '#ffffff',
            color: '#111111',
            border: '1px solid #e5e7eb',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #111', paddingBottom: '1rem', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <img src="/logo-light.jpg" alt="VIP Menswear" style={{ width: 56, height: 56, objectFit: 'contain' }} />
              <div>
                <h3 style={{ margin: 0 }}>{shopSettings.legalName}</h3>
                <div style={{ fontSize: '0.8rem', color: '#4b5563' }}>{shopSettings.address}</div>
                <div style={{ fontSize: '0.8rem', color: '#4b5563' }}>Phone: {shopSettings.phone} • GSTIN: {shopSettings.gstin}</div>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>TAX INVOICE</div>
              <div style={{ fontSize: '0.85rem' }}>No: <strong>{confirmedInvoice.invoiceNo}</strong></div>
              <div style={{ fontSize: '0.8rem', color: '#4b5563' }}>{confirmedInvoice.date}</div>
            </div>
          </div>

          <div style={{ marginBottom: '1rem', fontSize: '0.85rem' }}>
            <strong>Bill To:</strong> {confirmedInvoice.customerName}
            {confirmedInvoice.customerPhone && ` • ${confirmedInvoice.customerPhone}`}
            {confirmedInvoice.customerGstin && ` • GSTIN: ${confirmedInvoice.customerGstin}`}
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', marginBottom: '1rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #d1d5db', textAlign: 'left' }}>
                <th style={{ padding: '0.4rem 0' }}>Item</th>
                <th>HSN</th>
                <th>Qty</th>
                <th>Rate</th>
                <th>GST</th>
                <th style={{ textAlign: 'right' }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {confirmedInvoice.items.map((item) => (
                <tr key={item.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                  <td style={{ padding: '0.4rem 0' }}>{item.name}</td>
                  <td>{item.hsn}</td>
                  <td>{item.qty}</td>
                  <td>₹{item.rate}</td>
                  <td>{item.gstRate}%</td>
                  <td style={{ textAlign: 'right' }}>₹{item.rate * item.qty}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ fontSize: '0.85rem' }}>
              <div>Taxable Value: ₹{confirmedInvoice.taxableValue.toFixed(2)}</div>
              {confirmedInvoice.supplyType === 'intra' ? (
                <div>CGST: ₹{confirmedInvoice.cgst.toFixed(2)} | SGST: ₹{confirmedInvoice.sgst.toFixed(2)}</div>
              ) : (
                <div>IGST: ₹{confirmedInvoice.igst.toFixed(2)}</div>
              )}
              <div style={{ fontSize: '1.1rem', fontWeight: 700, marginTop: 4 }}>
                Total Paid ({confirmedInvoice.paymentMethod}): ₹{confirmedInvoice.grandTotal}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.6rem' }}>
              <button
                type="button"
                onClick={() => window.print()}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '0.55rem 1rem', borderRadius: 6, background: '#111', color: '#fff', border: 'none', cursor: 'pointer' }}
              >
                <Printer size={15} /> Print / PDF
              </button>
              <button
                type="button"
                onClick={() => handleWhatsAppShare(confirmedInvoice)}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '0.55rem 1rem', borderRadius: 6, background: '#16a34a', color: '#fff', border: 'none', cursor: 'pointer' }}
              >
                <MessageCircle size={15} /> Share on WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
