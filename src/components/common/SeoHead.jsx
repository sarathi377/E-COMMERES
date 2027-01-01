import { useEffect } from 'react'

const BASE_URL = 'https://vipmenswear.netlify.app'

export default function SeoHead({
  title = "VIP Menswear – Style That Defines You | Men's Streetwear Chennai",
  description = "Shop urban men's streetwear, oversized shirts, Korean baggy pants, cargos & combo deals at VIP Menswear, Mylapore, Chennai.",
  path = '/',
  image = '/logo.jpg',
  structuredData = null,
}) {
  useEffect(() => {
    document.title = title

    const setMeta = (selector, attr, value) => {
      let el = document.querySelector(selector)
      if (!el) {
        el = document.createElement('meta')
        if (attr === 'name') el.setAttribute('name', selector.match(/name="([^"]+)"/)?.[1] || '')
        if (attr === 'property') el.setAttribute('property', selector.match(/property="([^"]+)"/)?.[1] || '')
        document.head.appendChild(el)
      }
      el.setAttribute('content', value)
    }

    setMeta('meta[name="description"]', 'name', description)
    setMeta('meta[property="og:title"]', 'property', title)
    setMeta('meta[property="og:description"]', 'property', description)
    setMeta('meta[property="og:image"]', 'property', image.startsWith('http') ? image : `${BASE_URL}${image}`)
    setMeta('meta[name="twitter:card"]', 'name', 'summary_large_image')
    setMeta('meta[name="twitter:title"]', 'name', title)
    setMeta('meta[name="twitter:description"]', 'name', description)

    const canonicalUrl = `${BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
    let link = document.querySelector('link[rel="canonical"]')
    if (!link) {
      link = document.createElement('link')
      link.setAttribute('rel', 'canonical')
      document.head.appendChild(link)
    }
    link.setAttribute('href', canonicalUrl)

    const existingScript = document.getElementById('vip-dynamic-jsonld')
    if (existingScript) existingScript.remove()

    if (structuredData) {
      const script = document.createElement('script')
      script.id = 'vip-dynamic-jsonld'
      script.type = 'application/ld+json'
      script.textContent = JSON.stringify(structuredData)
      document.head.appendChild(script)
    }

    return () => {
      const s = document.getElementById('vip-dynamic-jsonld')
      if (s) s.remove()
    }
  }, [title, description, path, image, structuredData])

  return null
}
