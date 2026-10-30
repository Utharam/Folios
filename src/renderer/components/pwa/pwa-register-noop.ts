import type { Dispatch, SetStateAction } from 'react'

// No-op replacement for vite-plugin-pwa's `virtual:pwa-register/react`.
// The PWA plugin (and therefore its virtual modules) is only active in web
// builds, but PwaUpdateToast is mounted unconditionally from the root route —
// so desktop/mobile builds alias this specifier here to keep the static
// import resolvable. The no-op hook means the toast never fires off-web.
export function useRegisterSW(_options?: unknown): {
  needRefresh: [boolean, Dispatch<SetStateAction<boolean>>]
  offlineReady: [boolean, Dispatch<SetStateAction<boolean>>]
  updateServiceWorker: (reloadPage?: boolean) => Promise<void>
} {
  const noopSetState: Dispatch<SetStateAction<boolean>> = () => {}
  const noopUpdateServiceWorker = async (_reloadPage?: boolean) => {}
  return {
    needRefresh: [false, noopSetState],
    offlineReady: [false, noopSetState],
    updateServiceWorker: noopUpdateServiceWorker,
  }
}
