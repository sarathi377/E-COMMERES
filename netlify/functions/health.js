export default async () => {
  return new Response(
    JSON.stringify({
      status: 'ok',
      service: 'vip-menswear-netlify-edge',
      timestamp: new Date().toISOString(),
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    }
  )
}
