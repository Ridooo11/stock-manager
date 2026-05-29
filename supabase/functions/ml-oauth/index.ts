// @ts-nocheck
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const ML_CLIENT_ID     = Deno.env.get('ML_CLIENT_ID')!
const ML_CLIENT_SECRET = Deno.env.get('ML_CLIENT_SECRET')!
const ML_REDIRECT_URI  = Deno.env.get('ML_REDIRECT_URL')!
const API_BASE         = 'https://api.mercadolibre.com'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

const ALLOWED_ORIGINS = (Deno.env.get('ALLOWED_ORIGIN') ?? '')
  .split(',').map((o) => o.trim()).filter(Boolean)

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
    const { action, code, refresh_token } = await req.json()

    // ── exchange: authorization code → tokens + guardar en DB ───────────────
    if (action === 'exchange') {
      console.log('STEP 1: calling ML /oauth/token')
      const res = await fetch(`${API_BASE}/oauth/token`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type:    'authorization_code',
          client_id:     ML_CLIENT_ID,
          client_secret: ML_CLIENT_SECRET,
          code,
          redirect_uri:  ML_REDIRECT_URI,
        }),
      })
      console.log('STEP 1 status:', res.status)

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        console.error('STEP 1 error:', JSON.stringify(err))
        return json({ error: err.message ?? `ML OAuth error ${res.status}` }, res.status)
      }

      const tokens = await res.json()
      console.log('STEP 2: calling /users/me')

      const userRes = await fetch(`${API_BASE}/users/me`, {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      })
      const user = userRes.ok ? await userRes.json() : {}
      console.log('STEP 2 nickname:', user.nickname)

      const expires_at = new Date(Date.now() + tokens.expires_in * 1000).toISOString()

      console.log('STEP 3: saving to ml_tokens')
      const upsertData: Record<string, unknown> = {
        id:             1,
        access_token:   tokens.access_token,
        expires_at,
        ml_user_id:     String(tokens.user_id ?? user.id ?? ''),
        ml_nickname:    user.nickname ?? '',
        actualizado_en: new Date().toISOString(),
      }
      if (tokens.refresh_token) upsertData.refresh_token = tokens.refresh_token

      const { error: dbError } = await supabase.from('ml_tokens').upsert(upsertData)
      if (dbError) {
        console.error('STEP 3 DB error code:', dbError.code)
        console.error('STEP 3 DB error msg:', dbError.message)
        console.error('STEP 3 DB error detail:', dbError.details)
        console.error('STEP 3 DB error hint:', dbError.hint)
        return json({ error: dbError.message, code: dbError.code, detail: dbError.details }, 500)
      }

      console.log('STEP 3: done')
      return json({ ok: true })
    }

    // ── refresh: refresh token → nuevo access token + actualizar DB ──────────
    if (action === 'refresh') {
      const res = await fetch(`${API_BASE}/oauth/token`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type:    'refresh_token',
          client_id:     ML_CLIENT_ID,
          client_secret: ML_CLIENT_SECRET,
          refresh_token,
        }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        return json({ error: err.message ?? `ML refresh error ${res.status}` }, res.status)
      }

      const tokens = await res.json()
      const expires_at = new Date(Date.now() + tokens.expires_in * 1000).toISOString()

      const { error: dbError } = await supabase.from('ml_tokens').update({
        access_token:  tokens.access_token,
        refresh_token: tokens.refresh_token,
        expires_at,
      }).eq('id', 1)
      if (dbError) return json({ error: dbError.message }, 500)

      return json({ access_token: tokens.access_token })
    }

    return json({ error: 'Acción no reconocida' }, 400)
  } catch (e) {
    console.error('ml-oauth error:', e)
    return json({ error: String(e) }, 500)
  }
})
