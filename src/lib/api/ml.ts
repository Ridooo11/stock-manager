import { supabase } from '../supabase'

const CLIENT_ID      = import.meta.env.VITE_ML_CLIENT_ID as string
const REDIRECT_URI   = import.meta.env.VITE_ML_REDIRECT_URI as string
const SUPABASE_URL   = import.meta.env.VITE_SUPABASE_URL as string
const SUPABASE_ANON  = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string
const AUTH_BASE      = 'https://auth.mercadolibre.com.ar'
const ML_OAUTH_URL   = `${SUPABASE_URL}/functions/v1/ml-oauth`
const ML_PROXY_URL   = `${SUPABASE_URL}/functions/v1/ml-proxy`

// ── Tipos ────────────────────────────────────────────────────────────────────

export type MLTokens = {
  access_token:  string
  refresh_token: string
  expires_at:    string
  ml_user_id:    string
  ml_nickname:   string
}

export type MLConnectionStatus = {
  connected: boolean
  nickname?: string
  expires_at?: string
}

// ── OAuth ────────────────────────────────────────────────────────────────────

export const ML_NO_CONECTADO = 'MercadoLibre no conectado'
const ML_OAUTH_STATE_KEY = 'ml_oauth_state'

export function getMLAuthUrl(): string {
  const state = crypto.randomUUID()
  sessionStorage.setItem(ML_OAUTH_STATE_KEY, state)
  const params = new URLSearchParams({
    response_type: 'code',
    client_id:     CLIENT_ID,
    redirect_uri:  REDIRECT_URI,
    state,
  })
  return `${AUTH_BASE}/authorization?${params}`
}

export function verifyMLOAuthState(state: string | null): boolean {
  const stored = sessionStorage.getItem(ML_OAUTH_STATE_KEY)
  sessionStorage.removeItem(ML_OAUTH_STATE_KEY)
  return !!state && !!stored && state === stored
}

export async function exchangeCode(code: string): Promise<void> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error('Sin sesión activa')

  const res = await fetch(ML_OAUTH_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON,
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({ action: 'exchange', code }),
  })
  const data = await res.json()
  if (!res.ok || data?.error) throw new Error(data?.error ?? `Error ${res.status}`)
}

// ── Cliente autenticado ──────────────────────────────────────────────────────

async function mlFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const { data: { session } } = await supabase.auth.getSession()
  const res = await fetch(ML_PROXY_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON,
      ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
    },
    body: JSON.stringify({
      path,
      method: options?.method ?? 'GET',
      body:   options?.body ? JSON.parse(options.body as string) : undefined,
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error ?? err.message ?? `ML API error ${res.status}`)
  }
  return res.json()
}

// ── Tokens en Supabase ───────────────────────────────────────────────────────


export async function getConnectionStatus(): Promise<MLConnectionStatus> {
  const { data } = await supabase
    .from('ml_tokens')
    .select('ml_nickname, expires_at')
    .eq('id', 1)
    .single()

  if (!data) return { connected: false }
  return { connected: true, nickname: data.ml_nickname, expires_at: data.expires_at }
}

export async function disconnectML(): Promise<void> {
  const { error } = await supabase.from('ml_tokens').delete().eq('id', 1)
  if (error) throw error
}

// ── Publicaciones ────────────────────────────────────────────────────────────

export type MLItem = {
  id:                 string
  title:              string
  price:              number
  available_quantity: number
  status:             'active' | 'paused' | 'closed'
  health:             number | null
  permalink:          string
  thumbnail:          string
  sold_quantity:      number
}

export async function fetchMLPublicaciones(): Promise<MLItem[]> {
  const { data: tokenRow } = await supabase
    .from('ml_tokens')
    .select('ml_user_id')
    .eq('id', 1)
    .single()
  if (!tokenRow?.ml_user_id) throw new Error(ML_NO_CONECTADO)

  const search = await mlFetch<{ results: string[] }>(
    `/users/${tokenRow.ml_user_id}/items/search?limit=100`
  )
  if (!search.results?.length) return []

  // ML permite hasta 20 IDs por request
  const chunks: string[][] = []
  for (let i = 0; i < search.results.length; i += 20) {
    chunks.push(search.results.slice(i, i + 20))
  }

  const items: MLItem[] = []
  for (const chunk of chunks) {
    const res = await mlFetch<{ body: any }[]>(
      `/items?ids=${chunk.join(',')}&attributes=id,title,price,available_quantity,status,health,permalink,thumbnail,sold_quantity`
    )
    res.forEach((r) => { if (r.body) items.push(r.body) })
  }
  return items
}

export async function pauseMLItem(itemId: string): Promise<void> {
  await mlFetch(`/items/${itemId}`, {
    method: 'PUT',
    body: JSON.stringify({ status: 'paused' }),
  })
}

export async function activateMLItem(itemId: string): Promise<void> {
  await mlFetch(`/items/${itemId}`, {
    method: 'PUT',
    body: JSON.stringify({ status: 'active' }),
  })
}

export async function updateMLStock(itemId: string, quantity: number): Promise<void> {
  await mlFetch(`/items/${itemId}`, {
    method: 'PUT',
    body: JSON.stringify({ available_quantity: quantity }),
  })
}

export async function updateMLPrice(itemId: string, price: number): Promise<void> {
  await mlFetch(`/items/${itemId}`, {
    method: 'PUT',
    body: JSON.stringify({ price }),
  })
}

export async function vincularProductoML(productoId: string, mlItemId: string): Promise<void> {
  const item = await mlFetch<MLItem>(`/items/${mlItemId}`)
  const { error } = await supabase
    .from('productos')
    .update({ ml_item_id: item.id, ml_precio: item.price, ml_estado: item.status })
    .eq('id', productoId)
  if (error) throw error
}

export async function desvincularProductoML(productoId: string): Promise<void> {
  const { error } = await supabase
    .from('productos')
    .update({ ml_item_id: null, ml_precio: null, ml_estado: null })
    .eq('id', productoId)
  if (error) throw error
}

// ── Órdenes ──────────────────────────────────────────────────────────────────

export type MLOrder = {
  id:           number
  status:       string
  date_created: string
  buyer:        { id: number; nickname: string }
  order_items:  { item: { id: string; title: string }; quantity: number; unit_price: number }[]
  total_amount: number
  payments:     { total_paid_amount: number; shipping_cost: number }[]
}

export async function fetchMLOrdenes(limit = 50): Promise<MLOrder[]> {
  const { data: tokenRow } = await supabase
    .from('ml_tokens')
    .select('ml_user_id')
    .eq('id', 1)
    .single()
  if (!tokenRow?.ml_user_id) throw new Error(ML_NO_CONECTADO)

  const res = await mlFetch<{ results: MLOrder[] }>(
    `/orders/search?seller=${tokenRow.ml_user_id}&sort=date_desc&limit=${limit}`
  )
  return res.results ?? []
}

// ── Preguntas ────────────────────────────────────────────────────────────────

export type MLPregunta = {
  id:           number
  item_id:      string
  text:         string
  status:       'UNANSWERED' | 'ANSWERED' | 'CLOSED_UNANSWERED'
  date_created: string
  from:         { id: number; answered_questions: number }
  answer?:      { text: string; date_created: string } | null
  item_title?:  string
}

export async function fetchMLPreguntas(): Promise<MLPregunta[]> {
  const { data: tokenRow } = await supabase
    .from('ml_tokens')
    .select('ml_user_id')
    .eq('id', 1)
    .single()
  if (!tokenRow?.ml_user_id) throw new Error(ML_NO_CONECTADO)

  const res = await mlFetch<{ questions: MLPregunta[] }>(
    `/questions/search?seller_id=${tokenRow.ml_user_id}&limit=50&sort_fields=date_created&sort_types=DESC`
  )
  return res.questions ?? []
}

export async function responderPregunta(questionId: number, text: string): Promise<void> {
  await mlFetch('/answers', {
    method: 'POST',
    body: JSON.stringify({ question_id: questionId, text }),
  })
}
