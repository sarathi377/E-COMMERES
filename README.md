# VIP Menswear — E-Commerce & Store Management

Responsive men's streetwear and fashion e-commerce web application built with **React**, **Vite**, **CSS**, **Lucide React**, and optional **Supabase** backend sync. Includes a customer storefront, shopping cart & wishlist, bundle offers, a customer portal, an admin portal, and printable POS invoicing.

---

## Features

### Storefront
- **Home Page** — Hero showcase, featured drops, category navigation, and bundle highlights
- **Shop & Category Filtering** — Browse across `Baggy Pants`, `Korean Baggy Pants`, `Cargo Pants`, `Oversized T-Shirts`, `Casual Shirts`, `Premium Shirts`, and `Combos`
- **Product Details** — Detailed product view with sizes, pricing, and quick add-to-cart / wishlist actions
- **Special Offers & Combos** — Curated mix-and-match bundle deals (e.g., 3 Baggy Pants, 3 Korean Baggy Pants, Any 3 Pants, 3 Premium Shirts)
- **About & Contact Pages** — Store location, map link, opening hours, phone, WhatsApp, and Instagram links
- **Responsive Design & SEO** — Mobile-friendly navigation, Open Graph metadata, `robots.txt`, `sitemap.xml`, and `ClothingStore` JSON-LD structured data

### Customer Portal
- Unified login & session persistence
- Order history and status tracking
- Feedback submission
- Persistent cart and wishlist stored in `localStorage`

### Admin Portal & POS
- Manage products, bundle offers, orders, customers, and feedback
- Update order statuses
- Printable **POS Invoice** generation (`src/components/PosInvoice.jsx`)
- Integration settings management

### Data Persistence (Supabase + Local Fallback)
- Works **out of the box** without a backend using browser `localStorage` and seed data from `src/data/storeData.js`
- When Supabase credentials are provided in `.env`, the app automatically syncs products, offers, orders, and feedback via `@supabase/supabase-js`

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| UI Framework | React 18 |
| Build Tool | Vite 6 |
| Styling | CSS3 (`src/styles/streetwear.css`, `src/App.css`) |
| Icons | Lucide React |
| Backend / DB (Optional) | Supabase (`@supabase/supabase-js`) |
| Hosting | Netlify (`netlify.toml` included) |

---

## Project Structure

```text
vip-menswear-website/
├── public/                 # Favicons, logos, robots.txt, sitemap.xml
├── src/
│   ├── components/
│   │   ├── AboutContactPages.jsx
│   │   ├── AdminPortal.jsx
│   │   ├── CustomerPortal.jsx
│   │   ├── HomePage.jsx
│   │   ├── OffersPage.jsx
│   │   ├── PosInvoice.jsx
│   │   ├── ProductCard.jsx
│   │   ├── ProductDetailsPage.jsx
│   │   ├── ShopPage.jsx
│   │   └── UnifiedLogin.jsx
│   ├── data/
│   │   └── storeData.js    # Store info, categories, seed products & offers
│   ├── services/
│   │   ├── storeStorage.js # LocalStorage persistence helpers
│   │   ├── supabaseClient.js
│   │   └── supabaseDb.js   # Supabase read/write queries
│   ├── styles/
│   │   └── streetwear.css
│   ├── App.css
│   ├── App.jsx
│   └── main.jsx
├── .env.example            # Supabase environment variable template
├── index.html              # SEO meta tags & Google Fonts (DM Sans, Oswald)
├── netlify.toml            # Build config, SPA redirects & security headers
├── package.json
└── vite.config.js
```

---

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (LTS recommended)
- npm (included with Node.js)

### Installation

```bash
git clone https://github.com/sarathi377/E-COMMERES.git
cd E-COMMERES
npm install
```

### Run Locally

```bash
npm run dev
```

Open the local URL shown in the terminal (typically `http://localhost:5173`).

### Build for Production

```bash
npm run build
```

Production assets are output to the `dist/` folder. To preview the production build locally:

```bash
npm run preview
```

---

## Optional: Supabase Configuration

To enable cloud database sync instead of `localStorage`-only mode:

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Fill in your Supabase project credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   ```
3. Restart the dev server (`npm run dev`).

> `.env` is listed in `.gitignore` and will not be committed to Git.

---

## Deployment (Netlify)

This repository includes a pre-configured `netlify.toml` with:
- Build command: `npm run build`
- Publish directory: `dist`
- SPA fallback redirect (`/* -> /index.html`, status `200`)
- Security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-XSS-Protection`)

Connect the GitHub repository to Netlify and (if using Supabase) add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` under **Site configuration → Environment variables**.

---

## Before Publishing Checklist

- Update store contact details, phone/WhatsApp number, GSTIN, and sample credentials in `src/data/storeData.js`
- Replace placeholder product images with approved store photography
- Verify SEO metadata and `ClothingStore` JSON-LD details in `index.html`
- Update `public/sitemap.xml` with your live production domain

---

## Store Info

- **Name:** VIP Menswear
- **Location:** 17–21, Karaneeswarar Koil Street, Basha Garden, Mylapore, Chennai, Tamil Nadu – 600004
- **Hours:** 10:00 AM – 8:00 PM
- **Instagram:** [@vip_menswearrrrrr](https://www.instagram.com/vip_menswearrrrrr/)
