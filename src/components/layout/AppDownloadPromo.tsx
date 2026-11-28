import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Download, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { isNativeApp } from '@/lib/platform'

const DISMISSED_KEY = 'app-download-promo-dismissed'
const HIDDEN_PATHS = ['/download']

export function AppDownloadPromo() {
  const { pathname } = useLocation()
  const [dismissed, setDismissed] = useState(false)
  const native = isNativeApp()

  useEffect(() => {
    try {
      setDismissed(window.localStorage.getItem(DISMISSED_KEY) === '1')
    } catch {}
  }, [])

  const dismiss = useCallback(() => {
    setDismissed(true)
    try {
      window.localStorage.setItem(DISMISSED_KEY, '1')
    } catch {}
  }, [])

  const show = !native && !dismissed && !HIDDEN_PATHS.includes(pathname)

  if (!show) return null

  return (
    <div
      role="banner"
      aria-label="Download the mobile app"
      className="bg-brand text-primary-foreground sm:hidden"
    >
      <div className="mx-auto max-w-7xl px-safe">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Download className="h-4 w-4 flex-shrink-0" />
            <span>
              Get the Tofik Store app &mdash; faster browsing, live stock, and
              quick checkout.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/download"
              className="underline underline-offset-2 hover:text-brand-accent text-sm font-semibold"
            >
              Download APK
            </Link>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="-mr-1 text-white/80 hover:text-white"
              onClick={dismiss}
              aria-label="Dismiss app download promo"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
