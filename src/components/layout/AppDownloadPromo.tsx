import { useCallback, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Download, X } from 'lucide-react'
import { useSettings } from '@/hooks/useSettings'
import { isNativeApp } from '@/lib/platform'

const DISMISSED_KEY = 'app-download-promo-dismissed'
const HIDDEN_PATHS = ['/download']
const DISMISS_DAYS = 7

/**
 * Read the dismissal during render rather than in an effect. Reading it in an
 * effect painted the bar first and hid it a frame later, which looked like the
 * bar flashing and vanishing on every visit.
 */
function readDismissed(): boolean {
  try {
    const stored = window.localStorage.getItem(DISMISSED_KEY)
    if (!stored) return false
    const at = Number(stored)
    // Older builds stored `'1'`, which has no timestamp; let those expire so a
    // dismissal cannot hide the promo forever.
    if (!Number.isFinite(at)) return false
    return Date.now() - at < DISMISS_DAYS * 24 * 60 * 60 * 1000
  } catch {
    return false
  }
}

export function AppDownloadPromo() {
  const { pathname } = useLocation()
  const { settings } = useSettings()
  const [dismissed, setDismissed] = useState(readDismissed)
  const native = isNativeApp()

  const dismiss = useCallback(() => {
    setDismissed(true)
    try {
      window.localStorage.setItem(DISMISSED_KEY, String(Date.now()))
    } catch {}
  }, [])

  const show = !native && !dismissed && !HIDDEN_PATHS.includes(pathname)

  if (!show) return null

  return (
    <div
      role="banner"
      aria-label="Download the mobile app"
      data-app-promo
      className="relative bg-brand text-primary-foreground"
    >
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-safe py-1.5 sm:justify-center sm:gap-3 sm:py-2">
        <img
          src="/logo.png"
          alt=""
          className="size-5 shrink-0 rounded-sm object-cover shadow-sm sm:size-6"
          aria-hidden
        />
        <Download className="size-3.5 shrink-0 sm:size-4" aria-hidden />
        <p className="min-w-0 truncate text-xs font-medium sm:text-sm">
          Get the app
          <span className="font-semibold sm:hidden">
            {' '}
            &middot; {settings.shop_name}
          </span>
          <span className="hidden sm:inline">
            {' '}
            &mdash; faster browsing, live stock, quick checkout
          </span>
        </p>
        <Link
          to="/download"
          className="shrink-0 text-xs font-semibold underline underline-offset-2 hover:text-brand-accent sm:text-sm"
        >
          Download APK
        </Link>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss app download promo"
          className="ml-auto -mr-1 flex size-6 shrink-0 items-center justify-center rounded-md text-primary-foreground/70 transition-colors hover:bg-primary-foreground/10 hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:absolute sm:right-3 sm:top-1/2 sm:-translate-y-1/2"
        >
          <X className="size-3.5" />
        </button>
      </div>
    </div>
  )
}
