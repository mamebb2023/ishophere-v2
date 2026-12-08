import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, ExternalLink, Eye, MapPin, Phone, ReceiptText, ShoppingBag, Sliders } from 'lucide-react'
import { toast } from 'sonner'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { AdminToolbar } from '@/components/admin/AdminToolbar'
import { AdminListState } from '@/components/admin/AdminListState'
import {
  ORDER_STATUS_OPTIONS,
  OrderStatusSelect,
} from '@/components/OrderStatusSelect'
import { ItemImage } from '@/components/shop/ItemImage'
import { Button } from '@/components/ui/button'
import { CircularProgressButton } from '@/components/ui/circular-progress-button'
import { Card, CardContent } from '@/components/ui/card'
import { Pagination } from '@/components/ui/pagination'
import { usePagination } from '@/hooks/usePagination'
import { useSettings } from '@/hooks/useSettings'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { notifyOrdersChanged } from '@/lib/events'
import { CHECKOUT_FEE_LABEL } from '@/lib/checkout-fee'
import { formatDate, getErrorMessage } from '@/lib/format'
import { downloadOrderPdf } from '@/lib/order-pdf'
import {
  openReceiptFile,
  receiptFileName,
  RECEIPT_SAVE_FOLDER,
  savesReceiptToDevice,
} from '@/lib/receipt-file'
import { Price } from '@/components/ui/price'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { Order, OrderStatus } from '@/lib/types'

interface DeliveryDetails {
  label: string | null
  note: string | null
  mapUrl: string | null
}

/** Only trust links this app generated for the selected map pin. */
function parseMapUrl(value: string): string | null {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:') return null
    if (url.hostname !== 'www.google.com' && url.hostname !== 'maps.google.com') {
      return null
    }
    if (!url.pathname.startsWith('/maps')) return null
    return url.toString()
  } catch {
    return null
  }
}

/** Checkout stores "label\nmap link\n\nnote"; older orders may only have a note. */
function parseDeliveryDetails(value: string | null): DeliveryDetails | null {
  const text = value?.trim()
  if (!text) return null

  const lines = text.split(/\r?\n/)
  const urlIndex = lines.findIndex((line) => parseMapUrl(line.trim()) !== null)

  if (urlIndex === -1) {
    return { label: null, note: text, mapUrl: null }
  }

  return {
    label: lines.slice(0, urlIndex).join('\n').trim() || null,
    note: lines.slice(urlIndex + 1).join('\n').trim() || null,
    mapUrl: parseMapUrl(lines[urlIndex].trim()),
  }
}

function OrderRow({
  order,
  variant,
  busyId,
  pdfId,
  pdfProgress,
  onStatusChange,
  onView,
  onDownload,
}: {
  order: Order
  variant: 'table' | 'card'
  busyId: string | null
  pdfId: string | null
  pdfProgress: number
  onStatusChange: (order: Order, status: OrderStatus) => void
  onView: (order: Order) => void
  onDownload: (order: Order) => void
}) {
  const statusSelect = (
    <OrderStatusSelect
      value={order.status}
      disabled={busyId === order.id}
      onChange={(status) => void onStatusChange(order, status)}
      ariaLabel={`Status for order ${order.id.slice(0, 8)}`}
      className={variant === 'table' ? 'w-36' : 'w-32 shrink-0'}
    />
  )

  const downloading = pdfId === order.id

  const viewButton = (
    <Button
      variant={variant === 'table' ? 'ghost' : 'outline'}
      size="sm"
      className={variant === 'card' ? 'w-full' : undefined}
      onClick={() => void onView(order)}
    >
      <Eye />
      View
    </Button>
  )

  const downloadButton =
    variant === 'table' ? (
      <CircularProgressButton
        variant="ghost"
        isDownloading={downloading}
        progress={pdfProgress}
        icon={<Download />}
        size="icon-sm"
        title="Download PDF"
        onClick={() => void onDownload(order)}
        disabled={pdfId !== null}
        aria-label={`Download PDF for order ${order.id.slice(0, 8).toUpperCase()}`}
      />
    ) : (
      <CircularProgressButton
        variant="outline"
        isDownloading={downloading}
        progress={pdfProgress}
        label="PDF"
        loadingLabel="PDF"
        icon={<Download />}
        size="sm"
        className="w-full"
        onClick={() => void onDownload(order)}
        disabled={pdfId !== null}
      />
    )

  const idLine = (
    <>
      <p className="font-mono text-xs font-semibold">
        #{order.id.slice(0, 8).toUpperCase()}
      </p>
      <p className="text-xs text-muted-foreground">
        {formatDate(order.created_at)}
      </p>
    </>
  )

  const contactLine = (
    <>
      <p className="font-semibold">{order.customer_name}</p>
      <p className="text-xs text-muted-foreground">
        {order.customer_phone}
      </p>
    </>
  )

  if (variant === 'table') {
    return (
      <tr key={order.id} className="hover:bg-muted/30">
        <td className="px-4 py-3">{idLine}</td>
        <td className="px-4 py-3">{contactLine}</td>
        <td className="px-4 py-3 font-semibold">
          <Price cents={order.total_cents} />
        </td>
        <td className="px-4 py-3">{statusSelect}</td>
        <td className="px-4 py-3">
          <div className="flex items-center justify-end gap-1">
            {downloadButton}
            {viewButton}
          </div>
        </td>
      </tr>
    )
  }

  return (
    <Card key={order.id}>
      <CardContent className="flex flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>{idLine}</div>
          {statusSelect}
        </div>
        <div className="flex items-center justify-between gap-3">
          <div>{contactLine}</div>
          <span className="text-sm font-bold">
            <Price cents={order.total_cents} />
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {viewButton}
          {downloadButton}
        </div>
      </CardContent>
    </Card>
  )
}

export function AdminOrders() {
  const { settings } = useSettings()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | OrderStatus>('all')
  const [query, setQuery] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [pdfId, setPdfId] = useState<string | null>(null)
  const [pdfProgress, setPdfProgress] = useState(0)
  const [selected, setSelected] = useState<Order | null>(null)
  const [saveOrder, setSaveOrder] = useState<Order | null>(null)

  const load = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)
    const { data, error: fetchError } = await supabase
      .from('orders')
      .select('*, order_items(*, item:items(id, name, name_ar, name_am, image_url))')
      .order('created_at', { ascending: false })
      .limit(200)

    if (fetchError) {
      setError(getErrorMessage(fetchError))
    } else {
      setOrders((data ?? []) as unknown as Order[])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return orders.filter((order) => {
      if (filter !== 'all' && order.status !== filter) return false
      if (!needle) return true
      return (
        order.customer_name.toLowerCase().includes(needle) ||
        order.customer_phone.toLowerCase().includes(needle) ||
        order.id.toLowerCase().includes(needle)
      )
    })
  }, [orders, filter, query])

  const { page, setPage, pageSize, setPageSize, totalPages, pageItems } =
    usePagination(filtered, {
      initialPageSize: 10,
      resetKey: `${query}|${filter}`,
    })

  const selectedSubtotalCents = (selected?.order_items ?? []).reduce(
    (sum, line) => sum + line.line_total_cents,
    0,
  )
  const selectedDelivery = parseDeliveryDetails(
    selected?.customer_address ?? null,
  )

  async function updateStatus(order: Order, status: OrderStatus) {
    setBusyId(order.id)
    try {
      const { error: updateError } = await supabase
        .from('orders')
        .update({ status })
        .eq('id', order.id)
      if (updateError) throw updateError
      setOrders((current) =>
        current.map((row) => (row.id === order.id ? { ...row, status } : row)),
      )
      setSelected((current) =>
        current && current.id === order.id ? { ...current, status } : current,
      )
      notifyOrdersChanged()
      toast.success(`Order #${order.id.slice(0, 8).toUpperCase()} updated`)
    } catch (updateError) {
      toast.error(getErrorMessage(updateError))
    } finally {
      setBusyId(null)
    }
  }

  function requestDownload(order: Order) {
    if (savesReceiptToDevice()) {
      setSaveOrder(order)
      return
    }
    void downloadPdf(order)
  }

  async function downloadPdf(order: Order) {
    if (pdfId) return
    const shortId = order.id.slice(0, 8).toUpperCase()
    setPdfId(order.id)
    setPdfProgress(0)
    try {
      const { savedPath, uri } = await downloadOrderPdf(
        order,
        settings,
        setPdfProgress,
      )
      if (savedPath && uri) {
        toast.success(`Order #${shortId} PDF saved`, {
          description: savedPath,
          duration: 8000,
          action: {
            label: 'Open',
            onClick: () => {
              void openReceiptFile(uri).catch((openError) =>
                toast.error(getErrorMessage(openError)),
              )
            },
          },
        })
      } else {
        toast.success(`Order #${shortId} PDF downloaded`)
      }
    } catch (downloadError) {
      toast.error(getErrorMessage(downloadError))
    } finally {
      setPdfId(null)
      setPdfProgress(0)
    }
  }

  return (
    <div>
      <AdminPageHeader
        icon={ReceiptText}
        title="Orders"
        description="Review customer details and move orders through fulfillment."
      />

      <AdminToolbar
        query={query}
        onQueryChange={(value) => setQuery(value)}
        onRefresh={() => void load()}
        count={filtered.length}
        label="order"
        placeholder="Search name, phone, or order…"
        filter={
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                aria-label="Filter orders by status"
                className="shrink-0"
              >
                <Sliders />
                <span className="ml-2 hidden sm:inline">Filter</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              <DropdownMenuLabel className="text-[11px]">Status</DropdownMenuLabel>
              <DropdownMenuCheckboxItem
                checked={filter === 'all'}
                onCheckedChange={() => setFilter('all')}
                onSelect={(event) => event.preventDefault()}
              >
                All statuses
              </DropdownMenuCheckboxItem>
              <DropdownMenuSeparator />
              {ORDER_STATUS_OPTIONS.map((option) => (
                <DropdownMenuCheckboxItem
                  key={option.value}
                  checked={filter === option.value}
                  onCheckedChange={() => setFilter(option.value as OrderStatus)}
                  onSelect={(event) => event.preventDefault()}
                >
                  {option.label}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        }
      />

      <AdminListState
        loading={loading}
        error={error}
        empty={filtered.length === 0}
        emptyTitle={orders.length === 0 ? 'No orders yet' : 'No matching orders'}
        emptyDescription={
          orders.length === 0
            ? 'Customer orders will appear here after checkout.'
            : 'Try a different search or status filter.'
        }
        icon={ReceiptText}
        skeletonCount={5}
        skeletonHeight="h-16"
      />
      {!loading && !error && filtered.length > 0 ? (
        <>
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/50 text-left">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Order</th>
                    <th className="px-4 py-3 font-semibold">Customer</th>
                    <th className="px-4 py-3 font-semibold">Total</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {pageItems.map((order) => (
                    <OrderRow
                      key={order.id}
                      order={order}
                      variant="table"
                      busyId={busyId}
                      pdfId={pdfId}
                      pdfProgress={pdfProgress}
                      onStatusChange={updateStatus}
                      onView={(o) => void setSelected(o)}
                      onDownload={requestDownload}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="grid gap-3 md:hidden">
            {pageItems.map((order) => (
              <OrderRow
                key={order.id}
                order={order}
                variant="card"
                busyId={busyId}
                pdfId={pdfId}
                pdfProgress={pdfProgress}
                onStatusChange={updateStatus}
                onView={(o) => void setSelected(o)}
                onDownload={requestDownload}
              />
            ))}
          </div>

          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={setPage}
            isLoading={loading}
            showItemsPerPageSelector
            itemsPerPage={pageSize}
            onItemsPerPageChange={setPageSize}
            itemsPerPageOptions={[10, 20, 50]}
          />
        </>
      ) : null}

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent>
          {selected ? (
            <>
              <DialogHeader>
                <DialogTitle>
                  Order #{selected.id.slice(0, 8).toUpperCase()}
                </DialogTitle>
                <DialogDescription>
                  {formatDate(selected.created_at)}
                </DialogDescription>
              </DialogHeader>

              <div className="flex items-center justify-between gap-2 rounded-xl bg-muted p-3 text-sm">
                <div>
                  <p className="font-semibold">{selected.customer_name}</p>
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Phone className="h-3 w-3 shrink-0 text-primary" />
                    <a
                      href={`tel:${selected.customer_phone}`}
                      className="text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      aria-label={`Call ${selected.customer_phone}`}
                    >
                      {selected.customer_phone}
                    </a>
                  </p>
                </div>
                <OrderStatusSelect
                  value={selected.status}
                  disabled={busyId === selected.id}
                  onChange={(status) => void updateStatus(selected, status)}
                  ariaLabel="Update order status"
                  className="w-32 shrink-0"
                />
              </div>

              <div className="divide-y">
                {(selected.order_items ?? []).map((line) => (
                  <div key={line.id} className="flex items-center gap-3 py-2.5">
                    <ItemImage
                      src={line.item?.image_url ?? null}
                      alt={line.item?.name ?? 'Item'}
                      size="h-11 w-11"
                      icon={ShoppingBag}
                      className="shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-sm font-medium">
                        {line.item?.name ?? 'Item'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Qty {line.quantity} · <Price cents={line.unit_price_cents} />
                      </p>
                    </div>
                    <span className="text-sm font-semibold">
                      <Price cents={line.line_total_cents} />
                    </span>
                  </div>
                ))}
              </div>

              {selectedDelivery ? (
                <div className="flex flex-col gap-3 rounded-xl border p-3 text-sm sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                      {selectedDelivery.mapUrl
                        ? 'Delivery location'
                        : 'Delivery / pickup note'}
                    </p>
                    {selectedDelivery.label ? (
                      <p className="mt-1.5 whitespace-pre-line">
                        {selectedDelivery.label}
                      </p>
                    ) : null}
                    {selectedDelivery.note ? (
                      <p className="mt-1.5 whitespace-pre-line text-muted-foreground">
                        {selectedDelivery.note}
                      </p>
                    ) : null}
                  </div>
                  {selectedDelivery.mapUrl ? (
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="shrink-0 self-start"
                    >
                      <a
                        href={selectedDelivery.mapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Open in Maps
                        <ExternalLink />
                      </a>
                    </Button>
                  ) : null}
                </div>
              ) : null}

              {selected.fee_cents > 0 ? (
                <div className="space-y-2 pt-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-semibold">
                      <Price cents={selectedSubtotalCents} />
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      {CHECKOUT_FEE_LABEL}
                    </span>
                    <span className="font-semibold">
                      <Price cents={selected.fee_cents} />
                    </span>
                  </div>
                </div>
              ) : null}

              <div className="flex items-center justify-between border-t pt-3 text-base font-bold">
                <span>Total</span>
                <Price cents={selected.total_cents} />
              </div>

              <CircularProgressButton
                variant="outline"
                size="lg"
                className="w-full"
                isDownloading={pdfId === selected.id}
                progress={pdfProgress}
                label="Download PDF"
                loadingLabel="Preparing PDF…"
                icon={<Download />}
                onClick={() => requestDownload(selected)}
                disabled={pdfId !== null}
              />
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog
        open={saveOrder !== null}
        onOpenChange={(open) => !open && setSaveOrder(null)}
      >
        <DialogContent className="max-w-md">
          {saveOrder ? (
            <>
              <DialogHeader>
                <DialogTitle>Save receipt</DialogTitle>
                <DialogDescription>
                  Order #{saveOrder.id.slice(0, 8).toUpperCase()} will be saved
                  to your device so you can open or share it later.
                </DialogDescription>
              </DialogHeader>

              <div className="rounded-xl border bg-muted/40 p-3 text-sm">
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  File location
                </p>
                <p className="mt-1 font-semibold break-all">
                  {RECEIPT_SAVE_FOLDER}/{receiptFileName(saveOrder.id)}
                </p>
              </div>

              <DialogFooter className="gap-2">
                <Button variant="outline" onClick={() => setSaveOrder(null)}>
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    const order = saveOrder
                    setSaveOrder(null)
                    void downloadPdf(order)
                  }}
                >
                  <Download />
                  Download
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
