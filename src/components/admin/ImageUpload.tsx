import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ImagePlus, Package, RefreshCw, Trash2 } from "lucide-react";
import { Camera, CameraResultType, CameraSource } from "@capacitor/camera";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { tapFeedback } from "@/lib/native";
import { isNativeApp } from "@/lib/platform";
import { prepareItemImage } from "@/lib/storage";
import { cn } from "@/lib/utils";

type ImageUploadControls = {
  displayUrl: string | null;
  busy: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onReplace: () => void;
  onClear: () => void;
};

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function ImageUpload({
  currentUrl,
  onFileSelected,
  renderControls,
}: {
  currentUrl: string | null;
  onFileSelected: (file: File | null) => void;
  renderControls?: (controls: ImageUploadControls) => React.ReactNode;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [sizeInfo, setSizeInfo] = useState<{
    before: number;
    after: number;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const native = isNativeApp();

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  async function applyFile(file: File) {
    setError(null);
    setBusy(true);
    try {
      const prepared = await prepareItemImage(file);
      setFileName(prepared.name);
      setSizeInfo({ before: file.size, after: prepared.size });
      setPreview((previous) => {
        if (previous) URL.revokeObjectURL(previous);
        return URL.createObjectURL(prepared);
      });
      onFileSelected(prepared);
    } catch (prepareError) {
      setError(
        prepareError instanceof Error
          ? prepareError.message
          : "Could not process that image.",
      );
    } finally {
      setBusy(false);
    }
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void applyFile(file);
  }

  async function pickPhoto(source: CameraSource) {
    setError(null);
    setBusy(true);
    try {
      const photo = await Camera.getPhoto({
        source,
        resultType: CameraResultType.DataUrl,
        quality: 85,
        width: 1600,
        correctOrientation: true,
        saveToGallery: false,
      });

      if (!photo.dataUrl) {
        setError("Could not read that photo. Try another one.");
        return;
      }

      const response = await fetch(photo.dataUrl);
      const blob = await response.blob();
      const format = photo.format === "jpg" ? "jpeg" : photo.format;
      const extension = format === "jpeg" ? "jpg" : format;
      const type = blob.type || `image/${format}`;
      await applyFile(
        new File([blob], `item-${Date.now()}.${extension}`, { type }),
      );
      void tapFeedback();
    } catch (photoError) {
      const message =
        photoError instanceof Error ? photoError.message : String(photoError);
      if (/cancel/i.test(message)) return;
      setError(
        source === CameraSource.Camera
          ? "Could not open the camera. Check the camera permission and try again."
          : "Could not open your photos. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  function onPickImage() {
    if (native) {
      void pickPhoto(CameraSource.Photos);
    } else {
      inputRef.current?.click();
    }
  }

  function clearSelection() {
    setPreview((previous) => {
      if (previous) URL.revokeObjectURL(previous);
      return null;
    });
    setFileName(null);
    setSizeInfo(null);
    setError(null);
    onFileSelected(null);
  }

  const displayUrl = preview ?? currentUrl;

  const controls: ImageUploadControls = {
    displayUrl,
    busy,
    inputRef,
    onReplace: onPickImage,
    onClear: clearSelection,
  };

  return (
    <div className="flex flex-col gap-3">
      <div
        className={cn(
          "relative flex aspect-4/3 w-full items-center justify-center overflow-hidden rounded-xl border-2 border-dashed bg-muted/40",
          displayUrl && "border-solid",
        )}
      >
        {displayUrl ? (
          <img
            src={displayUrl}
            alt="Item preview"
            className="h-full w-full object-contain"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 p-4 text-center text-muted-foreground">
            <Package className="h-8 w-8" />
            <p className="text-sm font-medium">No image selected</p>
            <p className="text-xs">JPG, PNG, WebP, or AVIF · resized automatically</p>
          </div>
        )}
        {displayUrl ? (
          <div className="absolute inset-x-2 bottom-2 flex items-end justify-between gap-2">
            <span className="min-w-0 truncate rounded-md bg-black/60 px-2 py-1 text-[11px] font-medium text-white">
              {fileName ?? "Current image"}
            </span>
            {sizeInfo ? (
              <span
                className="shrink-0 rounded-md bg-black/60 px-2 py-1 text-[11px] font-medium tabular-nums"
                title={`Original ${formatFileSize(sizeInfo.before)} · Optimized ${formatFileSize(sizeInfo.after)}`}
              >
                {sizeInfo.after < sizeInfo.before ? (
                  <>
                    <span className="text-red-300">
                      {formatFileSize(sizeInfo.before)}
                    </span>
                    <span className="text-white/70"> → </span>
                    <span className="text-emerald-300">
                      {formatFileSize(sizeInfo.after)}
                    </span>
                  </>
                ) : (
                  <span className="text-emerald-300">
                    {formatFileSize(sizeInfo.after)}
                  </span>
                )}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      {!renderControls && (
        <div className="flex items-center justify-center gap-2">
          {displayUrl ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={onPickImage}
              >
                {busy ? <Spinner /> : <RefreshCw />}
                Replace
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={clearSelection}
                className="text-destructive border-destructive hover:border-destructive/80"
              >
                <Trash2 className="text-destructive" />
                Delete
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={onPickImage}
            >
              <ImagePlus />
              Choose image
            </Button>
          )}
        </div>
      )}

      {!native && (
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          className="sr-only"
          onChange={handleChange}
        />
      )}

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      {renderControls ? renderControls(controls) : null}
    </div>
  );
}
