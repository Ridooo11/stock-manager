import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Mail, Lock, Eye, EyeOff, Sun, Moon, TrendingUp, Package, ShoppingCart } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useUI } from '../hooks/useUI'

export default function LoginPage() {
  const navigate = useNavigate()
  const { signIn } = useAuth()
  const { theme, toggleTheme } = useUI()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [remember, setRemember] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const emailError = email && !email.includes('@') ? 'Ingresá un email válido' : null
  const passError = password && password.length < 8 ? 'Mínimo 8 caracteres' : null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (emailError || passError || !email || !password) return
    setLoading(true)
    setError(null)
    const { error: err } = await signIn(email, password, remember)
    if (err) {
      setError('Credenciales incorrectas. Verificá tu email y contraseña.')
      setLoading(false)
    } else {
      navigate('/dashboard', { replace: true })
    }
  }

  return (
    <div className="login-shell">
      {/* Form side */}
      <div className="login-form-side" style={{ position: 'relative' }}>
        <button
          className="btn btn-icon btn-ghost"
          onClick={toggleTheme}
          style={{ position: 'absolute', top: 20, right: 20 }}
          title="Cambiar tema"
        >
          {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
        </button>

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          {/* Brand */}
          <div className="col" style={{ gap: 4, marginBottom: 8 }}>
            <div className="row" style={{ gap: 8 }}>
              <div className="brand-mark">SM</div>
              <span style={{ fontWeight: 600, fontSize: 15, letterSpacing: '-0.01em' }}>Stock Manager</span>
            </div>
            <p className="small muted" style={{ margin: 0 }}>Sistema de gestión de depósito</p>
          </div>

          {/* Error global */}
          {error && (
            <div style={{
              background: 'var(--danger-soft)',
              color: 'var(--danger-text)',
              border: '1px solid color-mix(in oklab, var(--danger) 30%, transparent)',
              borderRadius: 'var(--r-sm)',
              padding: '10px 12px',
              fontSize: 13,
            }}>
              {error}
            </div>
          )}

          {/* Email */}
          <div className="field">
            <div className="flex items-center justify-between">
              <label className="field-label" htmlFor="email">Email</label>
            </div>
            <div className="input-group">
              <span className="prefix"><Mail size={14} /></span>
              <input
                id="email"
                type="email"
                className="input"
                placeholder="tu@empresa.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                autoFocus
              />
            </div>
            {emailError && <span className="field-error">{emailError}</span>}
          </div>

          {/* Password */}
          <div className="field">
            <div className="flex items-center justify-between">
              <label className="field-label" htmlFor="password">Contraseña</label>
              <button type="button" className="btn btn-ghost btn-sm" style={{ height: 'auto', padding: '0', fontSize: 12, color: 'var(--accent-text)' }}>
                ¿Olvidaste tu contraseña?
              </button>
            </div>
            <div className="input-group">
              <span className="prefix"><Lock size={14} /></span>
              <input
                id="password"
                type={showPass ? 'text' : 'password'}
                className="input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="suffix"
                onClick={() => setShowPass((v) => !v)}
                style={{ cursor: 'pointer', padding: '0 2px' }}
              >
                {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
            {passError && <span className="field-error">{passError}</span>}
          </div>

          {/* Remember */}
          <label className="row" style={{ gap: 8, cursor: 'pointer', userSelect: 'none' }}>
            <input
              type="checkbox"
              className="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            <span style={{ fontSize: 13 }}>Mantener sesión iniciada en este dispositivo</span>
          </label>

          {/* Submit */}
          <button
            type="submit"
            className="btn btn-accent btn-lg w-full"
            disabled={loading || !!emailError || !!passError || !email || !password}
          >
            {loading
              ? <><span className="spin" style={{ display: 'inline-block', width: 14, height: 14, border: '2px solid var(--accent-fg)', borderTopColor: 'transparent', borderRadius: '50%' }} /> Verificando...</>
              : 'Ingresar →'
            }
          </button>

          <p className="small muted text-center" style={{ marginTop: 8 }}>
            ¿Necesitás ayuda?{' '}
            <button type="button" className="btn btn-ghost btn-sm" style={{ height: 'auto', padding: 0, fontSize: 12, color: 'var(--accent-text)' }}>
              Contactar soporte
            </button>
          </p>
        </form>
      </div>

      {/* Art side */}
      <div className="login-art-side">
        <div className="col" style={{ gap: 4 }}>
          <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-4)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Stock Manager
          </span>
          <p style={{ fontSize: 22, fontWeight: 600, margin: 0, letterSpacing: '-0.02em', color: 'var(--text)', lineHeight: 1.3 }}>
            Gestión de depósito<br />con integración ML
          </p>
        </div>

        {/* Fake dashboard preview */}
        <div className="col" style={{ gap: 12, flex: 1, justifyContent: 'center' }}>
          <div className="grid grid-2" style={{ gap: 10 }}>
            {[
              { label: 'Ventas hoy', value: '$284.600', delta: '+12%', icon: ShoppingCart },
              { label: 'Productos activos', value: '148', delta: '6 críticos', icon: Package },
              { label: 'Órdenes ML', value: '23', delta: '4 pendientes', icon: TrendingUp },
              { label: 'Stock total', value: '3.840', delta: 'unidades', icon: Package },
            ].map(({ label, value, delta, icon: Icon }) => (
              <div key={label} className="stat" style={{ opacity: 0.85 }}>
                <div className="stat-label"><Icon size={12} />{label}</div>
                <div className="stat-value" style={{ fontSize: 20 }}>{value}</div>
                <div className="stat-delta flat">{delta}</div>
              </div>
            ))}
          </div>

          {/* Fake bar chart */}
          <div className="card" style={{ padding: '14px 16px' }}>
            <div className="small fw-600 mb-2">Ingresos últimos 7 días</div>
            <div className="row" style={{ alignItems: 'flex-end', gap: 6, height: 60 }}>
              {[40, 65, 52, 78, 90, 55, 82].map((h, i) => (
                <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, height: '100%', justifyContent: 'flex-end' }}>
                  <div style={{ width: '100%', height: `${h}%`, background: 'var(--accent)', borderRadius: 3, opacity: 0.7 + i * 0.04 }} />
                </div>
              ))}
            </div>
          </div>
        </div>

        <p className="tiny muted">Acceso restringido a personal autorizado</p>
      </div>
    </div>
  )
}
