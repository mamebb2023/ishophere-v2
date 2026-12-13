import { supabase } from "@/lib/supabase";

const MAX_FILE_BYTES = 3 * 1024 * 1024;
const MAX_SOURCE_BYTES = 25 * 1024 * 1024;
const MAX_IMAGE_EDGE = 1600;
const IMAGE_QUALITY = 0.85;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

function validateImageType(file: File): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    return "Use a JPG, PNG, WebP, or AVIF image.";
  }
  return null;
}

export function validateImage(file: File): string | null {
  const typeError = validateImageType(file);
  if (typeError) return typeError;
  if (file.size > MAX_FILE_BYTES) {
    return "Images must be 3 MB or smaller.";
  }
  return null;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob(resolve, type, quality);
  });
}

async function decodeImage(file: File): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  close: () => void;
}> {
  try {
    const bitmap = await createImageBitmap(file, {
      imageOrientation: "from-image",
    });
    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      close: () => bitmap.close(),
    };
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const image = await new Promise<HTMLImageElement>((resolve, reject) => {
        const element = new Image();
        element.onload = () => resolve(element);
        element.onerror = () =>
          reject(new Error("Could not read that image. Try another one."));
        element.src = url;
      });
      return {
        source: image,
        width: image.naturalWidth,
        height: image.naturalHeight,
        close: () => URL.revokeObjectURL(url),
      };
    } catch (error) {
      URL.revokeObjectURL(url);
      throw error;
    }
  }
}

/**
 * Downscale a selected photo before upload. Phone photos can be 1900×3500 or
 * larger; 1600 px on the longest edge is plenty for the shop and keeps files
 * small without visible quality loss.
 */
export async function prepareItemImage(file: File): Promise<File> {
  const typeError = validateImageType(file);
  if (typeError) throw new Error(typeError);
  if (file.size > MAX_SOURCE_BYTES) {
    throw new Error("Images must be 25 MB or smaller.");
  }

  const decoded = await decodeImage(file);
  try {
    const withinEdge =
      decoded.width <= MAX_IMAGE_EDGE && decoded.height <= MAX_IMAGE_EDGE;
    if (withinEdge && file.size <= 1.5 * 1024 * 1024) return file;

    const scale = Math.min(
      1,
      MAX_IMAGE_EDGE / Math.max(decoded.width, decoded.height),
    );
    const width = Math.max(1, Math.round(decoded.width * scale));
    const height = Math.max(1, Math.round(decoded.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not process that image.");
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(decoded.source, 0, 0, width, height);

    let blob = await canvasToBlob(canvas, "image/webp", IMAGE_QUALITY);
    if (!blob || blob.type !== "image/webp") {
      // Safari versions without canvas WebP encoding fall back to JPEG.
      const jpegCanvas = document.createElement("canvas");
      jpegCanvas.width = width;
      jpegCanvas.height = height;
      const jpegContext = jpegCanvas.getContext("2d");
      if (!jpegContext) throw new Error("Could not process that image.");
      jpegContext.fillStyle = "#ffffff";
      jpegContext.fillRect(0, 0, width, height);
      jpegContext.imageSmoothingEnabled = true;
      jpegContext.imageSmoothingQuality = "high";
      jpegContext.drawImage(canvas, 0, 0);
      blob = await canvasToBlob(jpegCanvas, "image/jpeg", IMAGE_QUALITY);
    }

    if (!blob) throw new Error("Could not process that image.");
    if (blob.size >= file.size) {
      const fileError = validateImage(file);
      if (!fileError) return file;
    }

    const extension = blob.type === "image/webp" ? "webp" : "jpg";
    const baseName = file.name.replace(/\.[^.]+$/, "") || "item";
    const output = new File([blob], `${baseName}.${extension}`, {
      type: blob.type || "image/jpeg",
      lastModified: Date.now(),
    });

    const outputError = validateImage(output);
    if (outputError) throw new Error(outputError);
    return output;
  } finally {
    decoded.close();
  }
}

export async function uploadItemImage(file: File): Promise<string> {
  const validationError = validateImage(file);
  if (validationError) throw new Error(validationError);

  const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `items/${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from("item-images")
    .upload(path, file, {
      cacheControl: "3600",
      contentType: file.type,
      upsert: false,
    });

  if (error) throw error;

  const { data } = supabase.storage.from("item-images").getPublicUrl(path);
  return data.publicUrl;
}

export async function deleteItemImage(url: string | null): Promise<void> {
  if (!url) return;
  const marker = "/item-images/";
  const index = url.indexOf(marker);
  if (index === -1) return;
  const path = decodeURIComponent(
    url.slice(index + marker.length).split("?")[0],
  );
  await supabase.storage.from("item-images").remove([path]);
}
