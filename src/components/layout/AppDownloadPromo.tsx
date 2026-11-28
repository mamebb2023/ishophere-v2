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
        <div className="flex items-center gap-2 px-3 py-1.5 sm:px-4 sm:py-2">
          <Download className="h-3.5 w-3.5 flex-shrink-0" />
          <span className="text-xs font-medium">
            Get the app &mdash; faster browsing, live stock, quick checkout
          </span>
          <Link
            to="/download"
            className="underline underline-offset-2 hover:text-brand-accent text-xs font-semibold"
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
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  )
}
