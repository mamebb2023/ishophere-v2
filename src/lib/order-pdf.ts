import { formatDate } from "@/lib/format";
import { normalizeLanguage, type AppLanguage } from "@/lib/languages";
import { formatMoney } from "@/lib/money";
import { getSiteOrigin } from "@/lib/platform";
import {
  receiptFileName,
  saveReceiptToDevice,
  savesReceiptToDevice,
} from "@/lib/receipt-file";
import type { Order, OrderItem, OrderStatus, ShopSettings } from "@/lib/types";
import am from "@/locales/am";
import ar from "@/locales/ar";
import en from "@/locales/en";

/**
 * Order receipts are rendered as HTML and rasterized because PDF text engines
 * do not shape Arabic and do not ship the app's Ethiopic font. Rendering in the
 * browser lets the existing Alexandria / Noto Sans Ethiopic faces do the work,
 * so every supported shop language prints correctly.
 */
const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = Math.floor((A4_WIDTH_PX * 297) / 210);
const PAGE_BOTTOM_SAFE_PX = 36;
const PAGE_TOP_PAD_PX = 28;
const CAPTURE_SCALE = 2;
const PAGE_WIDTH_MM = 210;
const PAGE_HEIGHT_MM = 297;
const DEFAULT_PRIMARY = "#5b3a1e";

const LOCALES: Record<AppLanguage, typeof en> = { en, ar, am };

const STATUS_COLORS: Record<
  OrderStatus,
  { background: string; color: string }
> = {
  new: { background: "#e8f0f7", color: "#2b5f8a" },
  confirmed: { background: "#faf0dd", color: "#8a5a00" },
  shipped: { background: "#e7f2ec", color: "#2f6b4f" },
  cancelled: { background: "#f9e7e5", color: "#b23a2e" },
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function fill(template: string, values: Record<string, string>): string {
  return template.replace(
    /\{\{\s*(\w+)\s*\}\}/g,
    (_, key: string) => values[key] ?? "",
  );
}

function safeHex(value: string | undefined, fallback = DEFAULT_PRIMARY): string {
  return value && /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
}

function itemName(
  line: OrderItem,
  language: AppLanguage,
  fallback: string,
): string {
  const item = line.item;
  if (!item) return fallback;
  if (language === "ar") return item.name_ar?.trim() || item.name;
  if (language === "am") return item.name_am?.trim() || item.name;
  return item.name;
}

const ITEM_PLACEHOLDER_HTML = `<div class="r-item-placeholder"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg></div>`;

/**
 * Eases the displayed percentage toward each stage target with rAF so progress
 * moves continuously instead of jumping between the discrete build stages.
 */
function createProgressReporter(onProgress?: (percent: number) => void) {
  let current = 0;
  let target = 0;
  let lastFrame = 0;
  let frame: number | null = null;
  const waiters: Array<() => void> = [];

  const settle = () => {
    while (waiters.length > 0) waiters.shift()?.();
  };

  const tick = (now: number) => {
    const delta = lastFrame ? Math.min(100, now - lastFrame) : 16;
    lastFrame = now;
    const difference = target - current;

    if (Math.abs(difference) < 0.5) {
      current = target;
      frame = null;
      onProgress?.(Math.round(current));
      settle();
      return;
    }

    current += difference * (1 - Math.exp(-delta / 90));
    onProgress?.(Math.round(current));
    frame = requestAnimationFrame(tick);
  };

  const ensureFrame = () => {
    if (frame === null) {
      lastFrame = 0;
      frame = requestAnimationFrame(tick);
    }
  };

  return {
    set(percent: number) {
      target = Math.max(current, Math.min(100, percent));
      ensureFrame();
    },
    finish(): Promise<void> {
      target = 100;
      ensureFrame();
      return new Promise<void>((resolve) => waiters.push(resolve));
    },
    stop() {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      settle();
    },
  };
}

/** Convert a fetched image into a small, same-origin data URL for the canvas. */
async function imageBlobToDataUrl(blob: Blob): Promise<string> {
  const bitmap = await createImageBitmap(blob);
  try {
    const size = 96;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not prepare an item image.");

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, size, size);
    const scale = Math.max(size / bitmap.width, size / bitmap.height);
    const width = bitmap.width * scale;
    const height = bitmap.height * scale;
    context.drawImage(
      bitmap,
      (size - width) / 2,
      (size - height) / 2,
      width,
      height,
    );
    return canvas.toDataURL("image/jpeg", 0.85);
  } finally {
    bitmap.close();
  }
}

/**
 * Fetch a cross-origin image into a data URL so html2canvas can capture it
 * without CORS tainting. Falls back to the Supabase image-proxy function for
 * hosts that do not send CORS headers. Returns null when neither works.
 */
async function loadCorsSafeImage(url: string): Promise<string | null> {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.replace(/\/+$/, "");
  const candidates = supabaseUrl
    ? [
        url,
        `${supabaseUrl}/functions/v1/image-proxy?url=${encodeURIComponent(url)}`,
      ]
    : [url];

  for (const candidate of candidates) {
    try {
      const response = await fetch(candidate, {
        mode: "cors",
        cache: "force-cache",
        signal: AbortSignal.timeout(6000),
      });
      if (!response.ok) continue;
      if (!(response.headers.get("content-type") ?? "").startsWith("image/")) {
        continue;
      }
      return await imageBlobToDataUrl(await response.blob());
    } catch {
      // Try the next source (direct CORS fetch, then proxy).
    }
  }
  return null;
}

/** Replace cross-origin item images with canvas-safe copies before capture. */
async function prepareItemImages(root: HTMLElement): Promise<void> {
  const siteOrigin = getSiteOrigin();
  const images = Array.from(
    root.querySelectorAll<HTMLImageElement>("img.r-item-image"),
  );

  await Promise.all(
    images.map(async (img) => {
      const src = img.getAttribute("src") ?? "";
      if (!/^https?:\/\//i.test(src)) return;

      let parsed: URL;
      try {
        parsed = new URL(src);
      } catch {
        return;
      }
      if (parsed.origin === siteOrigin || parsed.origin === window.location.origin) {
        return;
      }

      const safeSource = await loadCorsSafeImage(src);
      if (safeSource) {
        img.src = safeSource;
        img.removeAttribute("crossorigin");
        return;
      }

      // Never leave a broken or canvas-tainting image in the receipt.
      const placeholder = document.createElement("div");
      placeholder.className = "r-item-placeholder";
      placeholder.innerHTML = ITEM_PLACEHOLDER_HTML;
      img.replaceWith(placeholder);
    }),
  );
}

function receiptStyles(primary: string): string {
  return `
    .r-receipt, .r-receipt * { box-sizing: border-box; }
    .r-receipt {
      width: ${A4_WIDTH_PX}px;
      padding: 42px 46px 34px;
      background: #ffffff;
      color: #241a14;
      font-family: "Alexandria", "Noto Sans Ethiopic", ui-sans-serif, system-ui, sans-serif;
      font-size: 12px;
      line-height: 1.45;
      -webkit-font-smoothing: antialiased;
    }
    .r-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 28px; }
    .r-brand { display: flex; align-items: flex-start; gap: 14px; min-width: 0; }
    .r-logo { width: 62px; height: 62px; object-fit: contain; border-radius: 14px; flex: none; }
    .r-shop { font-size: 24px; font-weight: 700; line-height: 1.15; letter-spacing: -0.02em; }
    .r-tagline { margin-top: 4px; max-width: 360px; color: #6d5c4c; font-size: 11px; line-height: 1.45; }
    .r-contact { margin-top: 2px; color: #6d5c4c; font-size: 10.5px; }
    .r-meta { flex: none; min-width: 180px; text-align: end; }
    .r-title { color: ${primary}; font-size: 10px; font-weight: 700; letter-spacing: 0.18em; text-transform: uppercase; }
    .r-order-label { margin-top: 10px; color: #8a7663; font-size: 9px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; }
    .r-order { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 15px; font-weight: 700; letter-spacing: 0.02em; }
    .r-meta-row { display: flex; justify-content: space-between; gap: 12px; margin-top: 5px; color: #6d5c4c; font-size: 10.5px; }
    .r-meta-row strong { color: #241a14; font-weight: 600; }
    .r-status-row { display: flex; align-items: center; justify-content: flex-end; gap: 8px; margin-top: 8px; }
    .r-status { padding: 3px 9px; border-radius: 999px; font-size: 10px; font-weight: 700; }
    .r-accent { height: 4px; margin: 18px 0 20px; border-radius: 999px; background: ${primary}; }
    .r-info { display: grid; grid-template-columns: 1.25fr 0.75fr; gap: 24px; padding: 16px 18px; border: 1px solid #eee4d6; border-radius: 12px; background: #faf7f2; }
    .r-label { color: #8a7663; font-size: 9px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; }
    .r-value { margin-top: 2px; font-size: 11.5px; line-height: 1.5; white-space: pre-line; overflow-wrap: anywhere; }
    .r-value.r-strong { font-size: 13px; font-weight: 700; }
    .r-spaced { margin-top: 10px; }
    .r-table { width: 100%; margin-top: 22px; border-collapse: collapse; }
    .r-table th { padding: 8px; border-bottom: 1px solid #e4d6c3; background: #fbf9f5; color: #8a7663; font-size: 9px; font-weight: 700; letter-spacing: 0.12em; text-align: start; text-transform: uppercase; }
    .r-table th:first-child { border-start-start-radius: 6px; }
    .r-table th:last-child { border-start-end-radius: 6px; }
    .r-table td { padding: 9px 8px; border-bottom: 1px solid #f0e9de; font-size: 11.5px; vertical-align: middle; }
    .r-table .r-num { text-align: end; white-space: nowrap; }
    .r-table .r-item-cell { font-weight: 600; overflow-wrap: anywhere; }
    .r-table .r-line-total { font-weight: 700; }
    .r-table .r-image-cell { width: 60px; padding-inline-end: 12px; vertical-align: middle; }
    .r-item-image { display: block; width: 48px; height: 48px; object-fit: cover; border-radius: 8px; border: 1px solid #f0e9de; background: #fbf9f5; flex: none; }
    .r-item-placeholder { display: flex; align-items: center; justify-content: center; width: 48px; height: 48px; border-radius: 8px; border: 1px solid #eee4d6; background: #fbf9f5; color: #b5a392; }
    .r-table .r-repeat-head th { padding: 8px; border-bottom: 1px solid #e4d6c3; background: #fbf9f5; color: #8a7663; font-size: 9px; font-weight: 700; letter-spacing: 0.12em; text-align: start; text-transform: uppercase; }
    .r-table .r-repeat-head th.r-num { text-align: end; }
    .r-empty { color: #8a7663; text-align: center; }
    .r-totals { width: 320px; margin-inline-start: auto; margin-top: 14px; }
    .r-total-row { display: flex; align-items: baseline; justify-content: space-between; gap: 18px; padding: 4px 0; font-size: 11.5px; }
    .r-total-row span:first-child { color: #6d5c4c; }
    .r-total-row span:last-child { font-weight: 600; }
    .r-grand { display: flex; align-items: baseline; justify-content: space-between; gap: 18px; margin-top: 8px; padding-top: 10px; border-top: 2px solid #241a14; }
    .r-grand span:first-child { font-size: 15px; font-weight: 700; }
    .r-grand span:last-child { color: ${primary}; font-size: 22px; font-weight: 700; letter-spacing: -0.02em; }
    .r-foot { display: flex; justify-content: space-between; gap: 20px; margin-top: 30px; padding-top: 13px; border-top: 1px solid #e4d6c3; color: #8a7663; font-size: 10px; }
    .r-foot div { max-width: 48%; }
  `;
}

function buildReceiptHtml(
  order: Order,
  settings: ShopSettings,
  language: AppLanguage,
  labels: typeof en.receipt,
): string {
  const dir = language === "ar" ? "rtl" : "ltr";
  const shortId = order.id.slice(0, 8).toUpperCase();
  const subtotal = (order.order_items ?? []).reduce(
    (sum, line) => sum + line.line_total_cents,
    0,
  );
  const status = LOCALES[language].orderStatus[order.status];
  const statusColors = STATUS_COLORS[order.status];
  const tagline = LOCALES[language].footer.tagline;
  const website = getSiteOrigin().replace(/^https?:\/\//, "");
  const origin = getSiteOrigin();

  function imageUrl(value: string | null): string {
    if (!value) return "";
    if (/^https?:\/\//i.test(value)) return value;
    if (value.startsWith("/")) return `${origin}${value}`;
    return `${origin}/${value}`;
  }
  const contact: string[] = [];
  if (settings.shop_phone?.trim()) {
    contact.push(
      `<div class="r-contact"><bdi dir="ltr">${escapeHtml(
        settings.shop_phone.trim(),
      )}</bdi></div>`,
    );
  }
  if (settings.shop_email?.trim()) {
    contact.push(
      `<div class="r-contact"><bdi dir="ltr">${escapeHtml(
        settings.shop_email.trim(),
      )}</bdi></div>`,
    );
  }
  if (settings.shop_address?.trim()) {
    contact.push(
      `<div class="r-contact">${escapeHtml(
        settings.shop_address.trim(),
      )}</div>`,
    );
  }

  const money = (cents: number) =>
    formatMoney(cents, settings.currency, language);

  const rows = (order.order_items ?? [])
    .map(
      (line) => {
        const item = line.item;
        const url = item ? imageUrl(item.image_url) : "";
        const imageCell = url
          ? `<td class="r-image-cell"><img class="r-item-image" src="${escapeHtml(url)}" alt="" /></td>`
          : `<td class="r-image-cell">${ITEM_PLACEHOLDER_HTML}</td>`;
        return `
          <tr>
            ${imageCell}
            <td class="r-item-cell">${escapeHtml(
              itemName(line, language, labels.item),
            )}</td>
            <td class="r-num">${line.quantity}</td>
            <td class="r-num">${escapeHtml(money(line.unit_price_cents))}</td>
            <td class="r-num r-line-total">${escapeHtml(
              money(line.line_total_cents),
            )}</td>
          </tr>`;
      },
    )
    .join("");

  return `
    <div class="r-receipt" dir="${dir}">
      <header class="r-head">
        <div class="r-brand">
          <img class="r-logo" src="/logo.png" alt="" />
          <div>
            <div class="r-shop">${escapeHtml(settings.shop_name)}</div>
            <div class="r-tagline">${escapeHtml(tagline)}</div>
            ${contact.join("")}
            <div class="r-contact"><bdi dir="ltr">${escapeHtml(
              website,
            )}</bdi></div>
          </div>
        </div>

        <div class="r-meta">
          <div class="r-title">${escapeHtml(labels.title)}</div>
          <div class="r-order-label">${escapeHtml(labels.orderNumber)}</div>
          <div class="r-order"><bdi dir="ltr">#${escapeHtml(
            shortId,
          )}</bdi></div>
          <div class="r-meta-row">
            <span>${escapeHtml(labels.date)}</span>
            <strong>${escapeHtml(formatDate(order.created_at, language))}</strong>
          </div>
          <div class="r-status-row">
            <span class="r-label">${escapeHtml(labels.status)}</span>
            <span class="r-status" style="background:${statusColors.background};color:${statusColors.color}">${escapeHtml(status)}</span>
          </div>
        </div>
      </header>

      <div class="r-accent"></div>

      <section class="r-info">
        <div>
          <div class="r-label">${escapeHtml(labels.customer)}</div>
          <div class="r-value r-strong">${escapeHtml(order.customer_name)}</div>
          <div class="r-value">${escapeHtml(labels.phone)}: <bdi dir="ltr">${escapeHtml(
            order.customer_phone,
          )}</bdi></div>
          <div class="r-label r-spaced">${escapeHtml(labels.deliveryAddress)}</div>
          <div class="r-value">${escapeHtml(
            order.customer_address?.trim() || labels.noAddress,
          )}</div>
        </div>
        <div>
          <div class="r-label">${escapeHtml(labels.payment)}</div>
          <div class="r-value">${escapeHtml(labels.payOnConfirmation)}</div>
        </div>
      </section>

      <table class="r-table">
        <thead>
          <tr>
            <th style="width:60px;"></th>
            <th>${escapeHtml(labels.item)}</th>
            <th class="r-num">${escapeHtml(labels.qty)}</th>
            <th class="r-num">${escapeHtml(labels.unitPrice)}</th>
            <th class="r-num">${escapeHtml(labels.lineTotal)}</th>
          </tr>
        </thead>
        <tbody>
          ${rows || `<tr><td class="r-empty" colspan="5">—</td></tr>`}
        </tbody>
      </table>

      <section class="r-totals">
        <div class="r-total-row">
          <span>${escapeHtml(labels.subtotal)}</span>
          <span>${escapeHtml(money(subtotal))}</span>
        </div>
        <div class="r-total-row">
          <span>${escapeHtml(labels.deliveryFee)}</span>
          <span>${escapeHtml(money(order.fee_cents))}</span>
        </div>
        <div class="r-grand">
          <span>${escapeHtml(labels.total)}</span>
          <span>${escapeHtml(money(order.total_cents))}</span>
        </div>
      </section>

      <footer class="r-foot">
        <div>${escapeHtml(
          fill(labels.thankYou, { shop: settings.shop_name }),
        )}</div>
        <div>${escapeHtml(
          fill(labels.generated, {
            date: formatDate(new Date().toISOString(), language),
          }),
        )}</div>
      </footer>
    </div>
  `;
}

async function waitForAssets(
  root: HTMLElement,
  language: AppLanguage,
): Promise<void> {
  const images = Array.from(root.querySelectorAll<HTMLImageElement>("img"));
  await Promise.all(
    images.map((img) => img.decode().catch(() => img.remove())),
  );

  const samples: Record<AppLanguage, string> = {
    en: "Order receipt 0123456789",
    ar: "إيصال الطلب 0123456789",
    am: "የትዕዛዝ ደረሰኝ 0123456789",
  };
  const sample = samples[language];
  const fontSpecs = [
    '400 12px "Alexandria"',
    '600 12px "Alexandria"',
    '700 24px "Alexandria"',
    '400 12px "Noto Sans Ethiopic"',
    '700 24px "Noto Sans Ethiopic"',
  ];
  await Promise.all(
    fontSpecs.map((spec) =>
      document.fonts.load(spec, sample).catch(() => []),
    ),
  );
  await document.fonts.ready;
}

/**
 * Push a table row onto the next page when it would otherwise be cut in half.
 * The table header is repeated so the continuation page stays readable.
 */
function keepRowIntact(
  root: HTMLElement,
  row: HTMLTableRowElement,
  pageHeight: number,
): void {
  const rootTop = root.getBoundingClientRect().top;
  const rect = row.getBoundingClientRect();
  const top = rect.top - rootTop;
  const bottom = rect.bottom - rootTop;
  const pageEnd = (Math.floor(top / pageHeight) + 1) * pageHeight;
  const safeEnd = pageEnd - PAGE_BOTTOM_SAFE_PX;
  if (bottom <= safeEnd || top >= pageEnd) return;

  const spacer = document.createElement("tr");
  const cell = document.createElement("td");
  cell.colSpan = 5;
  cell.style.height = `${Math.max(0, pageEnd + PAGE_TOP_PAD_PX - top)}px`;
  cell.style.padding = "0";
  cell.style.border = "0";
  spacer.appendChild(cell);
  row.parentElement?.insertBefore(spacer, row);

  const header = row.closest("table")?.tHead?.rows[0];
  if (header) {
    const repeat = header.cloneNode(true) as HTMLTableRowElement;
    repeat.className = "r-repeat-head";
    row.parentElement?.insertBefore(repeat, row);
  }
}

/** Keep a totals/footer block on one page instead of splitting it. */
function keepBlockIntact(
  root: HTMLElement,
  block: HTMLElement,
  pageHeight: number,
): void {
  const rootTop = root.getBoundingClientRect().top;
  const rect = block.getBoundingClientRect();
  const top = rect.top - rootTop;
  const bottom = rect.bottom - rootTop;
  const pageEnd = (Math.floor(top / pageHeight) + 1) * pageHeight;
  const safeEnd = pageEnd - PAGE_BOTTOM_SAFE_PX;
  if (bottom <= safeEnd || top >= pageEnd) return;

  const spacer = document.createElement("div");
  spacer.style.height = `${Math.max(0, pageEnd + PAGE_TOP_PAD_PX - top)}px`;
  block.parentElement?.insertBefore(spacer, block);
}

export interface OrderPdfOutcome {
  fileName: string;
  /** Native Android only: readable location after the file was written. */
  savedPath?: string;
  /** Native Android only: URI that can be handed to another app. */
  uri?: string;
}

/**
 * Build the receipt in the shop's chosen language and download it as a PDF.
 * jsPDF and html2canvas-pro are loaded on demand so the main bundle stays small.
 *
 * On Android the file is written through the native ReceiptFile plugin, which
 * records it in Downloads/Tofik Store and returns the real location.
 */
export async function downloadOrderPdf(
  order: Order,
  settings: ShopSettings,
  onProgress?: (percent: number) => void,
): Promise<OrderPdfOutcome> {
  const language = normalizeLanguage(settings.receipt_language);
  const labels = LOCALES[language].receipt;
  const primary = safeHex(settings.primary_color);
  const progress = createProgressReporter(onProgress);

  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText =
    "position:absolute;left:-10000px;top:0;width:794px;pointer-events:none;";
  host.innerHTML = `<style>${receiptStyles(primary)}</style>${buildReceiptHtml(
    order,
    settings,
    language,
    labels,
  )}`;
  document.body.appendChild(host);
  progress.set(8);

  try {
    const root = host.querySelector<HTMLElement>(".r-receipt");
    if (!root) throw new Error("Could not build the order receipt.");

    await prepareItemImages(root);
    progress.set(22);
    await waitForAssets(root, language);
    progress.set(30);

    const table = root.querySelector<HTMLTableElement>(".r-table");
    if (table?.tBodies[0]) {
      for (const row of Array.from(table.tBodies[0].rows)) {
        keepRowIntact(root, row, A4_HEIGHT_PX);
      }
    }

    const totals = root.querySelector<HTMLElement>(".r-totals");
    if (totals) keepBlockIntact(root, totals, A4_HEIGHT_PX);
    const footer = root.querySelector<HTMLElement>(".r-foot");
    if (footer) keepBlockIntact(root, footer, A4_HEIGHT_PX);
    progress.set(45);

    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
      import("html2canvas-pro"),
      import("jspdf"),
    ]);

    const canvas = await html2canvas(root, {
      scale: CAPTURE_SCALE,
      backgroundColor: "#ffffff",
      useCORS: true,
      logging: false,
    });
    progress.set(70);

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
      compress: true,
    });

    const pxPerMm = canvas.width / PAGE_WIDTH_MM;
    const pageHeightPx = Math.floor(PAGE_HEIGHT_MM * pxPerMm);
    const pageCount = Math.max(1, Math.ceil(canvas.height / pageHeightPx));
    const pageCanvas = document.createElement("canvas");
    pageCanvas.width = canvas.width;
    pageCanvas.height = pageHeightPx;
    const context = pageCanvas.getContext("2d");
    if (!context) throw new Error("Could not prepare the PDF pages.");

    for (let page = 0; page < pageCount; page += 1) {
      progress.set(72 + ((page + 1) / pageCount) * 16);
      const sourceY = page * pageHeightPx;
      const sliceHeight = Math.min(pageHeightPx, canvas.height - sourceY);
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
      context.drawImage(
        canvas,
        0,
        sourceY,
        canvas.width,
        sliceHeight,
        0,
        0,
        canvas.width,
        sliceHeight,
      );

      if (page > 0) pdf.addPage();
      pdf.addImage(
        pageCanvas.toDataURL("image/png"),
        "PNG",
        0,
        0,
        PAGE_WIDTH_MM,
        PAGE_HEIGHT_MM,
        undefined,
        "FAST",
      );

      if (pageCount > 1) {
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);
        pdf.setTextColor(138, 118, 99);
        pdf.text(
          `${page + 1} / ${pageCount}`,
          PAGE_WIDTH_MM / 2,
          PAGE_HEIGHT_MM - 6,
          { align: "center" },
        );
      }
    }
    progress.set(90);

    const fileName = receiptFileName(order.id);
    if (savesReceiptToDevice()) {
      const dataUri = pdf.output("datauristring");
      const base64 = dataUri.slice(dataUri.indexOf(",") + 1);
      if (!base64) throw new Error("Could not prepare the receipt file.");
      progress.set(94);
      const saved = await saveReceiptToDevice(fileName, base64);
      await progress.finish();
      return { fileName, savedPath: saved.path, uri: saved.uri };
    }

    pdf.save(fileName);
    await progress.finish();
    return { fileName };
  } finally {
    progress.stop();
    host.remove();
  }
}
