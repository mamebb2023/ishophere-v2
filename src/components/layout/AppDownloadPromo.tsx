import { useCallback, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Download, X } from 'lucide-react'
import { useSettings } from '@/hooks/useSettings'
import { isNativeApp } from '@/lib/platform'

const DISMISSED_KEY = 'app-download-promo-dismissed'
const HIDDEN_PATHS = ['/download']
const DISMISS_DAYS = 7

function readDismissed(): boolean {
  try {
    const stored = window.localStorage.getItem(DISMISSED_KEY)
    if (!stored) return false
    const at = Number(stored)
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
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-safe py-1.5 sm:gap-3 sm:py-2">
        <Download className="size-3.5 shrink-0 sm:size-4" aria-hidden />

        <span className="min-w-0 truncate text-xs font-medium sm:text-sm">
          Get the app
          <span className="hidden sm:inline md:hidden text-muted-foreground font-medium">
            — faster browsing, quick checkout
          </span>
          <span className="hidden md:inline text-muted-foreground font-medium">
            — faster browsing, live stock, quick checkout
          </span>
        </span>

        {/* Middle dot separates the text from the logo + store name (desktop/tablet) */}
        <span className="mx-1 text-muted-foreground/50 hidden sm:inline-block">
          ·
        </span>

        <img
          src="/logo.png"
          alt=""
          className="size-4 shrink-0 rounded-sm object-cover shadow-sm sm:size-5"
          aria-hidden
        />

        <span className="min-w-0 truncate text-xs font-medium sm:text-sm">
          {settings.shop_name}
        </span>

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
