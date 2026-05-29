// @ts-nocheck
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const ML_CLIENT_ID     = Deno.env.get('ML_CLIENT_ID')!
const ML_CLIENT_SECRET = Deno.env.get('ML_CLIENT_SECRET')!
const API_BASE         = 'https://api.mercadolibre.com'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

const ALLOWED_ORIGINS = (Deno.env.get('ALLOWED_ORIGIN') ?? '')
  .split(',').map((o: string) => o.trim()).filter(Boolean)

function getCorsHeaders(req: Request) {
  const origin = req.headers.get('origin') ?? ''
  const allowed = ALLOWED_ORIGINS.length === 0 || ALLOWED_ORIGINS.includes(origin)
    ? origin
    : ALLOWED_ORIGINS[0]
  return {
    'Access-Control-Allow-Origin':  allowed,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  }
}

async function getValidToken(): Promise<string> {
  const { data: row } = await supabase
    .from('ml_tokens')
    .select('access_token, refresh_token, expires_at')
    .eq('id', 1)
    .single()

  if (!row) throw new Error('MercadoLibre no conectado')

  const expiresAt = new Date(row.expires_at).getTime()
  if (expiresAt - Date.now() >= 5 * 60 * 1000) return row.access_token

  if (!row.refresh_token) throw new Error('Token expirado y sin refresh_token')

  const res = await fetch(`${API_BASE}/oauth/token`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type:    'refresh_token',
      client_id:     ML_CLIENT_ID,
      client_secret: ML_CLIENT_SECRET,
      refresh_token: row.refresh_token,
    }),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message ?? `Error refrescando token: ${res.status}`)
  }

  const tokens = await res.json()
  const expires_at = new Date(Date.now() + tokens.expires_in * 1000).toISOString()

  await supabase.from('ml_tokens').update({
    access_token:  tokens.access_token,
    refresh_token: tokens.refresh_token ?? row.refresh_token,
    expires_at,
  }).eq('id', 1)

  return tokens.access_token
}

serve(async (req) => {
  const CORS = getCorsHeaders(req)

  function json(body: unknown, status = 200) {
    return new Response(JSON.stringify(body), {
      status,
      headers: { ...CORS, 'Content-Type': 'application/json' },
    })
  }

  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })

  try {
    const { path, method = 'GET', body } = await req.json()
    if (!path) return json({ error: 'path requerido' }, 400)

    const token = await getValidToken()

    const mlRes = await fetch(`${API_BASE}${path}`, {
      method,
      headers: {
        Authorization:  `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: body != null ? JSON.stringify(body) : undefined,
    })

    const data = await mlRes.json().catch(() => ({}))

    if (!mlRes.ok) {
      return json({ error: data.message ?? data.error ?? `ML error ${mlRes.status}` }, mlRes.status)
    }

    return json(data)
  } catch (e) {
    console.error('ml-proxy error:', e)
    return json({ error: String(e) }, 500)
  }
})
