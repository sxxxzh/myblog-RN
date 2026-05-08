type ToastPayload = {
  title: string
  message?: string
  routeName?: string
  params?: any
}

type Listener = (payload: ToastPayload) => void

class ToastBus {
  private listeners = new Set<Listener>()

  show(payload: ToastPayload) {
    this.listeners.forEach((l) => {
      try {
        l(payload)
      } catch {
      }
    })
  }

  subscribe(listener: Listener) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }
}

export const inAppToast = new ToastBus()
export type { ToastPayload }

