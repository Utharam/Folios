import { useRegisterSW } from 'virtual:pwa-register/react'
import { useEffect } from 'react'
import { toast } from 'sonner'

const dismissToast = (id: string | number) => {
  if (typeof toast.dismiss === 'function') {
    toast.dismiss(id)
  }
}

/**
 * Prompts the user when a new service-worker build is available.
 * The update is applied only when the user accepts the `Reload` action —
 * never reload automatically (a reload mid-generation would interrupt a conversation).
 */
export default function PwaUpdateToast(): JSX.Element {
  const { offlineReady, needRefresh, updateServiceWorker } = useRegisterSW()

  useEffect(() => {
    if (offlineReady[0]) {
      const id = toast('Folios is ready to work offline.', {
        duration: 4000,
      })
      return () => dismissToast(id)
    }
    return undefined
  }, [offlineReady[0]])

  useEffect(() => {
    if (!needRefresh[0]) return
    const id = toast('A new version of Folios is available.', {
      duration: Infinity,
      action: {
        label: 'Reload',
        onClick: () => {
          updateServiceWorker(true)
        },
      },
    })
    return () => dismissToast(id)
  }, [needRefresh[0], updateServiceWorker])

  return <></>
}
