import { useCallback, useEffect, useState } from 'react'
import type { MLStatus, Notificacion, Toast, ToastType } from '../types'
import { UIContext } from './uiContextInstance'

let _toastSeq = 0

export function UIProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<string>(
    () => localStorage.getItem('sm-theme') || 'light'
  )
  const [toasts, setToasts]     = useState<Toast[]>([])
  const [notifs, setNotifs]     = useState<Notificacion[]>([])
  const [notifOpen, setNotifOpen] = useState(false)
  const [mlStatus, setMlStatus] = useState<MLStatus>('ok')

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('sm-theme', theme)
  }, [theme])

  useEffect(() => {
    if (!notifOpen) return
    const handler = () => setNotifOpen(false)
    document.addEventListener('click', handler)
    return () => document.removeEventListener('click', handler)
  }, [notifOpen])

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === 'light' ? 'dark' : 'light'))
  }, [])

  const pushToast = useCallback((t: { type: ToastType; title: string; body?: string }) => {
    const id = ++_toastSeq
    setToasts((arr) => [...arr, { ...t, id }])
    setTimeout(() => {
      setToasts((arr) => arr.map((x) => x.id === id ? { ...x, leaving: true } : x))
      setTimeout(() => setToasts((arr) => arr.filter((x) => x.id !== id)), 200)
    }, 4500)
  }, [])

  const closeToast = useCallback((id: number) => {
    setToasts((arr) => arr.map((x) => x.id === id ? { ...x, leaving: true } : x))
    setTimeout(() => setToasts((arr) => arr.filter((x) => x.id !== id)), 200)
  }, [])

  const markAllRead = useCallback(() => {
    setNotifs((n) => n.map((x) => ({ ...x, leida: true })))
  }, [])

  return (
    <UIContext.Provider value={{
      theme, toggleTheme,
      toasts, pushToast, closeToast,
      notifs, notifOpen, setNotifOpen, markAllRead,
      mlStatus, setMlStatus,
    }}>
      {children}
    </UIContext.Provider>
  )
}
