import { createContext } from 'react'
import type { MLStatus, Notificacion, Toast, ToastType } from '../types'

export interface UIContextValue {
  theme: string
  toggleTheme: () => void
  toasts: Toast[]
  pushToast: (t: { type: ToastType; title: string; body?: string }) => void
  closeToast: (id: number) => void
  notifs: Notificacion[]
  notifOpen: boolean
  setNotifOpen: (v: boolean) => void
  markAllRead: () => void
  mlStatus: MLStatus
  setMlStatus: (s: MLStatus) => void
}

export const UIContext = createContext<UIContextValue | null>(null)
