import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  Check,
  ChevronDown,
  Languages,
  Palette,
  RotateCcw,
  Save,
  Settings,
  Store,
} from 'lucide-react'
import { toast } from 'sonner'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { useSettings } from '@/hooks/useSettings'
import { normalizeHex } from '@/lib/color'
import { CURRENCIES, getCurrency, type CurrencyCode } from '@/lib/currencies'
import {
  LANGUAGES,
  normalizeLanguage,
  type AppLanguage,
} from '@/lib/languages'
import { applyTheme } from '@/lib/theme'
import { getErrorMessage } from '@/lib/format'
import { Price } from '@/components/ui/price'
import { DEFAULT_SETTINGS } from '@/lib/types'

export function AdminSettings() {
  const { settings, loading, saveSettings } = useSettings()
  const [shopName, setShopName] = useState(settings.shop_name)
  const [primary, setPrimary] = useState(settings.primary_color)
  const [secondary, setSecondary] = useState(settings.secondary_color)
  const [accent, setAccent] = useState(settings.accent_color)
  const [currency, setCurrency] = useState<CurrencyCode>(settings.currency)
  const [shopPhone, setShopPhone] = useState(settings.shop_phone ?? '')
  const [shopEmail, setShopEmail] = useState(settings.shop_email ?? '')
  const [shopAddress, setShopAddress] = useState(settings.shop_address ?? '')
  const [receiptLanguage, setReceiptLanguage] = useState<AppLanguage>(
    normalizeLanguage(settings.receipt_language),
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const savedRef = useRef(settings)

  useEffect(() => {
    setShopName(settings.shop_name)
    setPrimary(settings.primary_color)
    setSecondary(settings.secondary_color)
    setAccent(settings.accent_color)
    setCurrency(settings.currency)
    setShopPhone(settings.shop_phone ?? '')
    setShopEmail(settings.shop_email ?? '')
    setShopAddress(settings.shop_address ?? '')
    setReceiptLanguage(normalizeLanguage(settings.receipt_language))
    savedRef.current = settings
  }, [settings])

  useEffect(() => {
    const primaryHex = normalizeHex(primary)
    const secondaryHex = normalizeHex(secondary)
    const accentHex = normalizeHex(accent)
    if (primaryHex && secondaryHex && accentHex) {
      applyTheme({
        ...settings,
        primary_color: primaryHex,
        secondary_color: secondaryHex,
        accent_color: accentHex,
      })
    }
  }, [primary, secondary, accent, settings])

  useEffect(() => {
    return () => {
      const saved = savedRef.current
      applyTheme(saved)
    }
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (shopName.trim().length < 2) {
      setError('Shop name must be at least 2 characters.')
      return
    }
    const email = shopEmail.trim()
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter a valid shop email address.')
      return
    }
    if (
      !normalizeHex(primary) ||
      !normalizeHex(secondary) ||
      !normalizeHex(accent)
    ) {
      setError('Colors must be 6-digit hex values, e.g. #ea580c.')
      return
    }

    setSaving(true)
    try {
      await saveSettings({
        shop_name: shopName.trim(),
        shop_phone: shopPhone.trim() || null,
        shop_email: shopEmail.trim() || null,
        shop_address: shopAddress.trim() || null,
        receipt_language: receiptLanguage,
        primary_color: primary.toLowerCase(),
        secondary_color: secondary.toLowerCase(),
        accent_color: accent.toLowerCase(),
        currency,
      })
      toast.success('Shop settings saved')
    } catch (submitError) {
      const message = getErrorMessage(submitError)
      setError(message)
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  function resetToDefaults() {
    setPrimary(DEFAULT_SETTINGS.primary_color)
    setSecondary(DEFAULT_SETTINGS.secondary_color)
    setAccent(DEFAULT_SETTINGS.accent_color)
  }

  const selectedCurrency = getCurrency(currency)
  const selectedLanguage =
    LANGUAGES.find((option) => option.code === receiptLanguage) ?? LANGUAGES[0]

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  return (
    <div>
      <AdminPageHeader
        icon={Settings}
        title="Settings"
        description="Update the shop name, contact details, brand colors, and receipt language."
        action={
          <Button variant="outline" size="sm" onClick={resetToDefaults}>
            <RotateCcw />
            Reset colors
          </Button>
        }
      />

      {error ? (
        <Alert variant="error" title="Could not save settings" className="mb-4">
          <p>{error}</p>
        </Alert>
      ) : null}

      <form
        onSubmit={handleSubmit}
        className="grid gap-6 lg:grid-cols-[1fr_360px]"
      >
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader className="flex-row items-center gap-2 space-y-0">
              <Store className="h-5 w-5 text-primary" />
              <CardTitle>Store details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-start gap-3">
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <Label htmlFor="shop-name">Shop name</Label>
                  <Input
                    id="shop-name"
                    value={shopName}
                    onChange={(event) => setShopName(event.target.value)}
                    maxLength={60}
                    placeholder="Tofik Store"
                  />
                  <p className="text-xs text-muted-foreground">
                    Shown in the header, footer, and browser tab.
                  </p>
                </div>

                <div className="flex shrink-0 flex-col gap-1.5">
                  <Label htmlFor="currency">Currency</Label>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        id="currency"
                        type="button"
                        aria-label={`Currency: ${selectedCurrency.name}`}
                        className="flex h-11 w-14 cursor-pointer items-center justify-center rounded-lg border border-input bg-card text-foreground transition-[border-color,box-shadow] duration-150 hover:border-foreground/20 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-card max-sm:h-10 max-sm:w-12"
                      >
                        <selectedCurrency.icon className="h-5 w-5" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-52">
                      {CURRENCIES.map((option) => {
                        const OptionIcon = option.icon
                        const selected = option.code === currency

                        return (
                          <DropdownMenuItem
                            key={option.code}
                            onSelect={() => setCurrency(option.code)}
                            className="cursor-pointer"
                            aria-checked={selected}
                            role="menuitemradio"
                          >
                            <OptionIcon className="text-muted-foreground" />
                            <span className="flex-1">{option.name}</span>
                            {selected ? (
                              <Check className="text-primary" />
                            ) : (
                              <span className="h-4 w-4" aria-hidden />
                            )}
                          </DropdownMenuItem>
                        )
                      })}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="shop-phone">Shop phone</Label>
                  <Input
                    id="shop-phone"
                    value={shopPhone}
                    onChange={(event) => setShopPhone(event.target.value)}
                    maxLength={32}
                    placeholder="+966 5X XXX XXXX"
                  />
                  <p className="text-xs text-muted-foreground">
                    Printed on order PDFs so customers can call the shop.
                  </p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="shop-email">Shop email</Label>
                  <Input
                    id="shop-email"
                    type="email"
                    value={shopEmail}
                    onChange={(event) => setShopEmail(event.target.value)}
                    maxLength={120}
                    placeholder="shop@example.com"
                  />
                  <p className="text-xs text-muted-foreground">
                    Optional contact address for receipts.
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-1.5">
                <Label htmlFor="shop-address">Shop address</Label>
                <Textarea
                  id="shop-address"
                  value={shopAddress}
                  onChange={(event) => setShopAddress(event.target.value)}
                  maxLength={300}
                  rows={3}
                  placeholder="Street, district, city"
                />
                <p className="text-xs text-muted-foreground">
                  Printed at the top of every order PDF.
                </p>
              </div>

              <div className="mt-4 flex flex-col gap-1.5">
                <Label htmlFor="receipt-language">PDF language</Label>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      id="receipt-language"
                      type="button"
                      aria-label={`PDF language: ${selectedLanguage.nativeName}`}
                      className="flex h-11 w-full cursor-pointer items-center justify-between rounded-lg border border-input bg-card px-3 text-sm text-foreground transition-[border-color,box-shadow] duration-150 hover:border-foreground/20 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-card max-sm:h-10"
                    >
                      <span className="flex items-center gap-2">
                        <Languages className="h-4 w-4 text-muted-foreground" />
                        {selectedLanguage.nativeName}
                      </span>
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-52">
                    {LANGUAGES.map((option) => {
                      const selected = option.code === receiptLanguage

                      return (
                        <DropdownMenuItem
                          key={option.code}
                          onSelect={() => setReceiptLanguage(option.code)}
                          className="cursor-pointer"
                          aria-checked={selected}
                          role="menuitemradio"
                        >
                          <Languages className="text-muted-foreground" />
                          <span className="flex-1">{option.nativeName}</span>
                          {selected ? (
                            <Check className="text-primary" />
                          ) : (
                            <span className="h-4 w-4" aria-hidden />
                          )}
                        </DropdownMenuItem>
                      )
                    })}
                  </DropdownMenuContent>
                </DropdownMenu>
                <p className="text-xs text-muted-foreground">
                  Language used for downloaded order PDFs.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center gap-2 space-y-0">
              <Palette className="h-5 w-5 text-primary" />
              <CardTitle>Brand colors</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <div className="grid grid-cols-3 gap-3 sm:gap-4">
                {[
                  {
                    id: 'primary',
                    label: 'Primary',
                    value: primary,
                    set: setPrimary,
                    hint: 'Buttons, links, and price text.',
                  },
                  {
                    id: 'secondary',
                    label: 'Secondary',
                    value: secondary,
                    set: setSecondary,
                    hint: 'Gradient partner and highlights.',
                  },
                  {
                    id: 'accent',
                    label: 'Accent',
                    value: accent,
                    set: setAccent,
                    hint: 'Small accents and badges.',
                  },
                ].map((color) => (
                  <div
                    key={color.id}
                    className="flex min-w-0 flex-col items-center gap-2 text-center"
                  >
                    <Label
                      htmlFor={`color-${color.id}`}
                      className="w-full text-center"
                    >
                      {color.label}
                    </Label>
                    <input
                      id={`color-${color.id}`}
                      type="color"
                      value={color.value}
                      onChange={(event) => color.set(event.target.value)}
                      className="h-16 w-full cursor-pointer rounded-xl border border-input bg-background p-1 sm:h-20"
                      aria-label={`${color.label} color picker`}
                    />
                    <Input
                      value={color.value}
                      onChange={(event) => color.set(event.target.value)}
                      maxLength={7}
                      className="text-center font-mono"
                      aria-label={`${color.label} hex value`}
                    />
                    <p className="text-xs leading-snug text-muted-foreground">
                      {color.hint}
                    </p>
                  </div>
                ))}
              </div>

              <Button type="submit" size="lg" disabled={saving}>
                {saving ? <Spinner /> : <Save />}
                {saving ? 'Saving…' : 'Save settings'}
              </Button>
            </CardContent>
          </Card>
        </div>

        <Card className="h-fit lg:sticky lg:top-24">
          <CardHeader>
            <CardTitle>Live preview</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="rounded-2xl bg-[linear-gradient(135deg,var(--brand),var(--brand-2))] p-5 text-white shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-widest text-white/80">
                {shopName || 'Your shop'}
              </p>
              <p className="mt-2 text-xl font-semibold">Fresh finds, right here.</p>
              <p className="mt-1 text-sm text-white/90">
                This is how the storefront hero will look.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm">
                Primary
              </Button>
              <Button type="button" size="sm" variant="secondary">
                Secondary
              </Button>
              <Badge variant="default">Only 3 left</Badge>
            </div>

            <div className="rounded-xl border bg-card p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Sample item</span>
                <span className="text-sm font-bold text-primary">
                  <Price cents={1299} currency={currency} />
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Prices and actions follow the primary color.
              </p>
            </div>

            <Button type="button" variant="outline" onClick={resetToDefaults}>
              <RotateCcw />
              Reset to defaults
            </Button>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
