import { useState } from 'react'
import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react'
import { ADMIN_CREDENTIALS, SHOP_INFO } from '../data/storeData'

export default function UnifiedLogin({
  customers,
  onLoginSuccess,
  onRegisterCustomer,
  onGuestBrowse,
}) {
  const [mode, setMode] = useState('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  // Registration state
  const [regName, setRegName] = useState('')
  const [regUsername, setRegUsername] = useState('')
  const [regPassword, setRegPassword] = useState('')
  const [regPhone, setRegPhone] = useState('')
  const [regAddress, setRegAddress] = useState('')

  function handleSignIn(e) {
    e.preventDefault()
    setError('')
    const u = username.trim().toLowerCase()
    const p = password.trim()

    if (!u || !p) {
      setError('Please enter both username and password.')
      return
    }

    // 1. Check Admin credentials
    if (
      (u === ADMIN_CREDENTIALS.username || u === 'vipadmin') &&
      p === ADMIN_CREDENTIALS.password
    ) {
      onLoginSuccess({
        role: 'admin',
        user: {
          username: ADMIN_CREDENTIALS.username,
          fullName: ADMIN_CREDENTIALS.displayName,
        },
      })
      return
    }

    // 2. Check Customer accounts
    const matchedCustomer = customers.find(
      (c) => c.username.toLowerCase() === u && c.password === p
    )
    if (matchedCustomer) {
      onLoginSuccess({
        role: 'customer',
        user: matchedCustomer,
      })
      return
    }

    setError('Invalid username or password. Check the demo credentials below.')
  }

  function handleRegister(e) {
    e.preventDefault()
    setError('')
    const u = regUsername.trim().toLowerCase()
    if (!regName.trim() || !u || !regPassword.trim() || !regPhone.trim()) {
      setError('Please complete full name, username, password, and phone number.')
      return
    }
    if (u === ADMIN_CREDENTIALS.username || u === 'vipadmin') {
      setError('That username is reserved. Please pick a different username.')
      return
    }
    if (customers.some((c) => c.username.toLowerCase() === u)) {
      setError('This username is already registered. Please sign in or pick another.')
      return
    }

    onRegisterCustomer({
      username: u,
      password: regPassword.trim(),
      fullName: regName.trim(),
      phone: regPhone.trim(),
      address: regAddress.trim() || SHOP_INFO.location,
    })
  }

  function fillDemo(type) {
    setMode('login')
    setError('')
    if (type === 'admin') {
      setUsername(ADMIN_CREDENTIALS.username)
      setPassword(ADMIN_CREDENTIALS.password)
    } else {
      setUsername('customer')
      setPassword('vip123')
    }
  }

  return (
    <div className="login-gateway">
      <div className="login-showcase">
        <img
          src="https://images.unsplash.com/photo-1516257984-b1b4d707412e?auto=format&fit=crop&w=1800&q=90"
          alt="VIP Menswear luxury editorial"
          className="login-bg-image"
        />
        <div className="login-bg-shade" />

        <div className="login-showcase-inner">
          <div className="logo">
            <span className="logo-v">V</span>
            <span>
              <b>VIP</b>
              <small>MEN&apos;SWEAR</small>
            </span>
          </div>

          <div className="login-copy">
            <p className="eyebrow">
              <span /> UNIFIED PORTAL GATEWAY
            </p>
            <h1>
              DRESS WITH
              <br />
              <em>CONFIDENCE.</em>
            </h1>
            <p className="login-lead">
              Sign in once to access your personalized <strong>Customer Portal</strong>{' '}
              or the <strong>Store Admin Dashboard</strong>.
            </p>

            <div className="login-highlights">
              <a href={SHOP_INFO.mapUrl} target="_blank" rel="noreferrer">
                <MapPin size={15} /> {SHOP_INFO.location}
              </a>
              <a href={SHOP_INFO.phoneHref}>
                <Phone size={15} /> {SHOP_INFO.phoneDisplay}
              </a>
              <span>
                Everyday Essentials: <strong>{SHOP_INFO.priceRange}</strong> · Combos:{' '}
                <strong>{SHOP_INFO.comboRange}</strong>
              </span>
            </div>
          </div>

          <div className="login-foot-note">
            CONTEMPORARY MENSWEAR · MYLAPORE, CHENNAI
          </div>
        </div>
      </div>

      <div className="login-panel-col">
        <div className="login-form-box">
          <div className="login-box-head">
            <div className="section-label">SINGLE SIGN-ON</div>
            <h2>{mode === 'login' ? 'PORTAL SIGN IN' : 'CUSTOMER SIGN UP'}</h2>
            <p>
              {mode === 'login'
                ? 'Enter your username and password. Your account automatically opens your Customer or Admin view.'
                : 'Create a customer account for instant catalog checkout and live order tracking.'}
            </p>
          </div>

          <div className="login-mode-switch" role="tablist">
            <button
              type="button"
              className={mode === 'login' ? 'mode-tab active' : 'mode-tab'}
              onClick={() => {
                setMode('login')
                setError('')
              }}
            >
              <Lock size={14} /> Sign In
            </button>
            <button
              type="button"
              className={mode === 'register' ? 'mode-tab active' : 'mode-tab'}
              onClick={() => {
                setMode('register')
                setError('')
              }}
            >
              <UserPlus size={14} /> New Customer
            </button>
          </div>

          {mode === 'login' ? (
            <form onSubmit={handleSignIn} className="auth-form">
              <label>
                Username
                <input
                  type="text"
                  autoComplete="username"
                  placeholder="Enter username (customer or admin)"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
              </label>

              <label>
                Password
                <div className="password-field">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="eye-btn"
                    aria-label="Toggle password visibility"
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </label>

              {error && <p className="form-error">{error}</p>}

              <button type="submit" className="gold-button full-btn">
                Continue to Portal <ArrowRight size={15} />
              </button>

              <div className="quick-demo-panel">
                <span className="quick-demo-title">QUICK DEMO ACCESS</span>
                <div className="quick-demo-grid">
                  <button
                    type="button"
                    className="demo-role-btn"
                    onClick={() => fillDemo('customer')}
                  >
                    <User size={15} />
                    <div>
                      <strong>Customer View</strong>
                      <small>
                        <code>customer</code> / <code>vip123</code>
                      </small>
                    </div>
                  </button>
                  <button
                    type="button"
                    className="demo-role-btn"
                    onClick={() => fillDemo('admin')}
                  >
                    <ShieldCheck size={15} />
                    <div>
                      <strong>Admin View</strong>
                      <small>
                        <code>admin</code> / <code>vip@2026</code>
                      </small>
                    </div>
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="auth-form">
              <label>
                Full Name *
                <input
                  type="text"
                  placeholder="e.g. Karthik Sundaram"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  required
                />
              </label>
              <div className="two-col-inputs">
                <label>
                  Username *
                  <input
                    type="text"
                    placeholder="Choose username"
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    required
                  />
                </label>
                <label>
                  Password *
                  <input
                    type="password"
                    placeholder="Create password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    required
                  />
                </label>
              </div>
              <label>
                Phone Number (WhatsApp) *
                <input
                  type="tel"
                  placeholder="+91 98XXX XXXXX"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  required
                />
              </label>
              <label>
                Delivery Address
                <input
                  type="text"
                  placeholder="Mylapore, Chennai"
                  value={regAddress}
                  onChange={(e) => setRegAddress(e.target.value)}
                />
              </label>

              {error && <p className="form-error">{error}</p>}

              <button type="submit" className="gold-button full-btn">
                Create Account &amp; Enter Store <ArrowRight size={15} />
              </button>
            </form>
          )}

          <button
            type="button"
            className="guest-browse-btn"
            onClick={onGuestBrowse}
          >
            Browse Storefront as Guest →
          </button>
        </div>
      </div>
    </div>
  )
}
