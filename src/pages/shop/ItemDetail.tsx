import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  MinusCircle,
  RefreshCw,
  Share2,
  ShoppingBag,
  ShoppingCart,
} from 'lucide-react'
import { toast } from 'sonner'
import { EmptyState } from '@/components/EmptyState'
import { QuantityStepper } from '@/components/shop/QuantityStepper'
import { ItemImage } from '@/components/shop/ItemImage'
import { FeaturedBadge } from '@/components/shop/FeaturedBadge'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { useAuth } from '@/hooks/useAuth'
import { useAddToCart } from '@/hooks/useAddToCart'
import {
  absoluteUrl,
  metaDescription,
  SITE_NAME,
  useSeo,
} from '@/hooks/useSeo'
import { getErrorMessage } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { shareLink, tapFeedback } from '@/lib/native'
import { fetchItem } from '@/lib/catalog'
import { categoryColor, categoryForeground, categoryIcon } from '@/lib/category-icons'
import { isReservedCategory } from '@/lib/category-keywords'
import type { Item } from '@/lib/types'

export function ItemDetail() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const addToCart = useAddToCart()
  const [item, setItem] = useState<Item | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [adding, setAdding] = useState(false)

  const load = useCallback(async () => {
    if (!id) {
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const itemData = await fetchItem(id)
      setItem(itemData)
    } catch (fetchError) {
      setError(getErrorMessage(fetchError))
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    setQuantity(1)
  }, [id])

  const fallbackDescription = item
    ? `Buy ${item.name} at ${SITE_NAME}. ${formatMoney(item.price_cents)}. ${
        item.stock > 0 ? 'In stock and ready to order.' : 'Currently out of stock.'
      }`
    : 'Shop everyday essentials at Tofik Store. Browse products, see live prices and stock, and check out quickly with your phone or email.'

  const productJsonLd = item
    ? {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: item.name,
        description: item.description ?? fallbackDescription,
        sku: item.id,
        ...(item.image_url ? { image: [absoluteUrl(item.image_url)] } : {}),
        ...(item.category?.name ? { category: item.category.name } : {}),
        brand: { '@type': 'Brand', name: SITE_NAME },
        offers: {
          '@type': 'Offer',
          url: absoluteUrl(`/item/${item.id}`),
          priceCurrency: 'SAR',
          price: (item.price_cents / 100).toFixed(2),
          availability:
            item.is_available && item.stock > 0
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
          itemCondition: 'https://schema.org/NewCondition',
          seller: { '@type': 'Organization', name: SITE_NAME },
        },
      }
    : null

  const breadcrumbJsonLd = item
    ? {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: absoluteUrl('/'),
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: item.name,
            item: absoluteUrl(`/item/${item.id}`),
          },
        ],
      }
    : null

  useSeo({
    title: item ? item.name : loading ? 'Shop items' : 'Item not found',
    description: metaDescription(item?.description, fallbackDescription),
    path: id ? `/item/${id}` : '/',
    image: item?.image_url,
    type: item ? 'product' : 'website',
    noIndex: !loading && !item,
    jsonLd:
      productJsonLd && breadcrumbJsonLd
        ? [productJsonLd, breadcrumbJsonLd]
        : null,
  })

  async function handleAddToCart() {
    if (!item) return

    setAdding(true)
    try {
      await addToCart(item.id, item.name, quantity)
      setQuantity(1)
    } finally {
      setAdding(false)
    }
  }

  async function handleShare() {
    if (!item) return
    void tapFeedback()
    const result = await shareLink({
      title: item.name,
      text: `Check out ${item.name} at ${SITE_NAME}`,
      url: absoluteUrl(`/item/${item.id}`),
    })
    if (result === 'copied') toast.success('Link copied to clipboard')
    else if (result === 'unavailable') toast.error('Could not share this item')
  }

  if (loading) {
    return (
      <div className="grid gap-6 md:grid-cols-2">
        <Skeleton className="aspect-square w-full" />
        <div className="space-y-4">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-11 w-48" />
        </div>
      </div>
    )
  }

  if (!item) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Item not found"
        description={
          error ?? 'This item may have been removed or is no longer available.'
        }
        action={
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button asChild>
              <Link to="/">Back to shop</Link>
            </Button>
            {error ? (
              <Button
                variant="outline"
                onClick={() => {
                  void load()
                }}
              >
                <RefreshCw />
                Try again
              </Button>
            ) : null}
          </div>
        }
      />
    )
  }

  const soldOut = item.stock <= 0
  const maxQuantity = Math.max(1, Math.min(item.stock, 99))
  const featured = isReservedCategory(item.category)
  const CategoryIcon = categoryIcon(item.category?.icon)

  return (
    <div className="flex flex-col gap-6">
      <Link
        to="/"
        className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to shop
      </Link>

      {error ? (
        <Alert variant="error" title="Could not refresh item">
          <p>{error}</p>
        </Alert>
      ) : null}

      <div className="grid gap-6 md:grid-cols-2 md:gap-10">
          <div className="relative overflow-hidden rounded-3xl border bg-muted shadow-sm">
            <ItemImage
              src={item.image_url}
              alt={item.name}
              size="card"
              fill
              label="No image available"
            />
            {featured && item.category ? (
              <div className="pointer-events-none absolute left-3 top-3 z-10 flex max-w-[calc(100%-1.5rem)] items-start sm:left-4 sm:top-4 sm:max-w-[calc(100%-2rem)]">
                <FeaturedBadge category={item.category} />
              </div>
            ) : null}
          </div>

        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2">
            {item.category && !featured ? (
              <span
                className="inline-flex w-fit max-w-full items-center gap-1 rounded-full py-0.5 pl-1.5 pr-2 text-[10px] font-medium sm:text-[11px]"
              style={{
                backgroundColor: categoryColor(item.category?.color),
                color: categoryForeground(item.category?.color),
              }}
            >
              <CategoryIcon
                size={12}
                color={categoryForeground(item.category?.color)}
              />
                <span className="truncate">{item.category.name}</span>
              </span>
            ) : null}
            {soldOut ? (
              <Badge variant="destructive">Out of stock</Badge>
            ) : item.stock < 5 ? (
              <Badge variant="warning">
                <MinusCircle className="h-3 w-3" />
                Only {item.stock} left
              </Badge>
            ) : (
              <Badge variant="success">
                <Check className="h-3 w-3" />
                In stock
              </Badge>
            )}
          </div>

          <div>
            <h1 className="text-balance text-2xl font-semibold leading-tight sm:text-3xl">
              {item.name}
            </h1>
            <p className="mt-2 text-3xl font-semibold text-primary">
              {formatMoney(item.price_cents)}
            </p>
          </div>

          {item.description ? (
            <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground sm:text-base">
              {item.description}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              No description provided for this item.
            </p>
          )}

          <div className="rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">Quantity</p>
                <p className="text-xs text-muted-foreground">
                  {soldOut
                    ? 'This item is currently unavailable.'
                    : `${item.stock} available`}
                </p>
              </div>
              <QuantityStepper
                value={quantity}
                onChange={setQuantity}
                max={maxQuantity}
                disabled={soldOut}
              />
            </div>

            <Button
              size="lg"
              className="mt-4 w-full"
              disabled={soldOut || adding}
              onClick={() => {
                void handleAddToCart()
              }}
            >
              {adding ? <Spinner /> : <ShoppingCart />}
              {soldOut
                ? 'Out of stock'
                : user
                  ? `Add to cart · ${formatMoney(item.price_cents * quantity)}`
                  : 'Sign in to add to cart'}
            </Button>

            <Button
              variant="outline"
              size="lg"
              className="mt-2 w-full"
              onClick={() => {
                void handleShare()
              }}
            >
              <Share2 />
              Share this item
            </Button>

            <p className="mt-3 text-center text-xs text-muted-foreground">
              No online payment required — the shop confirms your order.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
