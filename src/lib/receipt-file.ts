import { Capacitor, registerPlugin } from "@capacitor/core";

/**
 * Native receipt saving. Android WebViews silently drop the blob-anchor
 * download that jsPDF uses, so the app writes the PDF through MediaStore
 * instead. This is a small in-app Capacitor plugin, not an npm package.
 */
interface ReceiptFilePlugin {
  save(options: {
    fileName: string;
    data: string;
    mimeType?: string;
  }): Promise<NativeReceiptSaveResult>;
  open(options: { uri: string; mimeType?: string }): Promise<void>;
}

export interface NativeReceiptSaveResult {
  /** Content URI that other apps can open. */
  uri: string;
  /** Human-readable location, e.g. "Downloads/Tofik Store/order-AB12CD34.pdf". */
  path: string;
}

const ReceiptFile = registerPlugin<ReceiptFilePlugin>("ReceiptFile");

/** Folder shown in the app and used by the Android plugin. */
export const RECEIPT_SAVE_FOLDER = "Downloads/Tofik Store";

export function receiptFileName(orderId: string): string {
  return `order-${orderId.slice(0, 8).toUpperCase()}.pdf`;
}

/** Receipts are only saved natively on Android; the browser keeps its download. */
export function savesReceiptToDevice(): boolean {
  return Capacitor.getPlatform() === "android";
}

export async function saveReceiptToDevice(
  fileName: string,
  base64: string,
): Promise<NativeReceiptSaveResult> {
  return ReceiptFile.save({
    fileName,
    data: base64,
    mimeType: "application/pdf",
  });
}

export async function openReceiptFile(uri: string): Promise<void> {
  await ReceiptFile.open({ uri, mimeType: "application/pdf" });
}
