import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import {
  ExternalLink,
  LocateFixed,
  MapPin,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";

export interface SelectedLocation {
  label: string;
  lat: number;
  lng: number;
}

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

interface LocationPickerProps {
  value: SelectedLocation | null;
  onChange: (location: SelectedLocation | null) => void;
}

interface FlyTarget {
  lat: number;
  lng: number;
  key: number;
}

// Where the map opens before a pin is placed. Change this to your shop's area.
const DEFAULT_CENTER: [number, number] = [9.0108, 38.7613];
const DEFAULT_ZOOM = 12;
const PIN_ZOOM = 16;

// A divIcon avoids the broken default marker images that bundlers cause.
const pinIcon = L.divIcon({
  className: "",
  html: `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="44" viewBox="0 0 24 30" style="display:block;filter:drop-shadow(0 2px 2px rgba(0,0,0,0.3))"><path d="M12 0C5.4 0 0 5.2 0 11.7 0 20 12 30 12 30s12-10 12-18.3C24 5.2 18.6 0 12 0z" style="fill:var(--brand,#5b3a1e)"/><circle cx="12" cy="11.5" r="4.5" fill="#ffffff"/></svg>`,
  iconSize: [36, 44],
  iconAnchor: [18, 44],
});

function formatCoords(lat: number, lng: number): string {
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

function requestPosition(options: PositionOptions): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

export function getGoogleMapsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

function MapClickHandler({
  onPick,
}: {
  onPick: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(event) {
      onPick(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

function MapFlyTo({ target }: { target: FlyTarget | null }) {
  const map = useMap();
  useEffect(() => {
    if (!target) return;
    map.flyTo([target.lat, target.lng], Math.max(map.getZoom(), PIN_ZOOM), {
      duration: 0.8,
    });
  }, [target, map]);
  return null;
}

export function LocationPicker({ value, onChange }: LocationPickerProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<NominatimResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [flyTarget, setFlyTarget] = useState<FlyTarget | null>(null);
  const searchAbortRef = useRef<AbortController | null>(null);
  const reverseAbortRef = useRef<AbortController | null>(null);
  const flyKeyRef = useRef(0);

  useEffect(() => {
    return () => {
      searchAbortRef.current?.abort();
      reverseAbortRef.current?.abort();
    };
  }, []);

  function flyTo(lat: number, lng: number) {
    flyKeyRef.current += 1;
    setFlyTarget({ lat, lng, key: flyKeyRef.current });
  }

  /** Place the pin, then look up a readable address for it. */
  async function placeAt(lat: number, lng: number) {
    reverseAbortRef.current?.abort();
    const controller = new AbortController();
    reverseAbortRef.current = controller;

    setError(null);
    setResults([]);
    onChange({ label: formatCoords(lat, lng), lat, lng });
    setResolving(true);

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
        { signal: controller.signal, headers: { Accept: "application/json" } },
      );
      if (response.ok) {
        const data = (await response.json()) as { display_name?: string };
        if (data.display_name) {
          onChange({ label: data.display_name, lat, lng });
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      // Keep the coordinate label when reverse geocoding is unavailable.
    } finally {
      if (!controller.signal.aborted) setResolving(false);
    }
  }

  async function runSearch() {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      return;
    }

    searchAbortRef.current?.abort();
    const controller = new AbortController();
    searchAbortRef.current = controller;

    setSearching(true);
    setError(null);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(trimmed)}&limit=5`,
        {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        },
      );
      if (!response.ok) {
        throw new Error("Could not search locations right now.");
      }
      const data = (await response.json()) as NominatimResult[];
      setResults(data);
      if (data.length === 0) {
        setError(
          "No matching locations found. Try a nearby landmark or street.",
        );
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError(
        "Could not search locations. Check your connection and try again.",
      );
    } finally {
      setSearching(false);
    }
  }

  function handleSelectResult(result: NominatimResult) {
    const lat = Number.parseFloat(result.lat);
    const lng = Number.parseFloat(result.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

    reverseAbortRef.current?.abort();
    setResolving(false);
    onChange({ label: result.display_name, lat, lng });
    setQuery(result.display_name);
    setResults([]);
    setError(null);
    flyTo(lat, lng);
  }

  async function handleLocateMe() {
    if (!("geolocation" in navigator)) {
      setError("Location access is not supported on this device.");
      return;
    }

    setLocating(true);
    setError(null);
    setResults([]);

    try {
      let position: GeolocationPosition;
      try {
        position = await requestPosition({
          enableHighAccuracy: true,
          timeout: 12000,
          maximumAge: 60000,
        });
      } catch (err) {
        const geoError = err as GeolocationPositionError;
        // A denied permission is final. A slow or unavailable GPS fix is not,
        // so fall back to a network-assisted (coarse) position.
        if (geoError.code === geoError.PERMISSION_DENIED) throw geoError;
        position = await requestPosition({
          enableHighAccuracy: false,
          timeout: 12000,
          maximumAge: 300000,
        });
      }

      const { latitude, longitude } = position.coords;
      flyTo(latitude, longitude);
      void placeAt(latitude, longitude);
    } catch (err) {
      const geoError = err as GeolocationPositionError;
      if (geoError.code === geoError.PERMISSION_DENIED) {
        setError(
          "Location permission denied. Allow location access in your device or browser settings, or tap the map instead.",
        );
      } else if (geoError.code === geoError.TIMEOUT) {
        setError(
          "Location request timed out. Try again near a window, or tap the map instead.",
        );
      } else {
        setError("Could not detect your location. Tap the map or search instead.");
      }
    } finally {
      setLocating(false);
    }
  }

  function handleClearPin() {
    reverseAbortRef.current?.abort();
    setResolving(false);
    onChange(null);
    setError(null);
  }

  function handleClearSearch() {
    setQuery("");
    setResults([]);
    setError(null);
  }

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label htmlFor="delivery-location-search">
          Map location{" "}
          <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleLocateMe}
          disabled={locating}
          className="h-8 gap-1.5 text-xs max-sm:h-8"
        >
          {locating ? <Spinner /> : <LocateFixed className="h-3.5 w-3.5" />}
          {locating ? "Locating…" : "Use my location"}
        </Button>
      </div>

      <div className="relative min-w-0">
        <div className="flex min-w-0 gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="delivery-location-search"
              type="text"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                if (error) setError(null);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void runSearch();
                }
              }}
              placeholder="Search street, neighborhood, or landmark…"
              className="w-full truncate pl-9 pr-8"
              autoComplete="off"
            />
            {query ? (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
          <Button
            type="button"
            variant="secondary"
            className="shrink-0"
            onClick={() => void runSearch()}
            disabled={searching || !query.trim()}
          >
            {searching ? <Spinner /> : "Search"}
          </Button>
        </div>

        {results.length > 0 ? (
          <ul
            role="listbox"
            aria-label="Location search results"
            className="absolute left-0 right-0 z-20 mt-2 max-h-52 divide-y overflow-y-auto rounded-xl border bg-popover shadow-md"
          >
            {results.map((result) => (
              <li key={result.place_id}>
                <button
                  type="button"
                  onClick={() => handleSelectResult(result)}
                  className="flex w-full min-w-0 items-start gap-2.5 px-3 py-2.5 text-left text-sm transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
                >
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span className="line-clamp-2 min-w-0 wrap-anywhere">
                    {result.display_name}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {error ? <p className="text-xs text-destructive">{error}</p> : null}

      {/* isolate keeps Leaflet's internal z-indexes from covering the page */}
      <div className="relative isolate min-w-0 overflow-hidden rounded-xl border">
        <MapContainer
          center={value ? [value.lat, value.lng] : DEFAULT_CENTER}
          zoom={value ? PIN_ZOOM : DEFAULT_ZOOM}
          scrollWheelZoom={false}
          className="h-64 w-full sm:h-72"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapClickHandler onPick={(lat, lng) => void placeAt(lat, lng)} />
          <MapFlyTo target={flyTarget} />
          {value ? (
            <Marker
              position={[value.lat, value.lng]}
              icon={pinIcon}
              draggable
              eventHandlers={{
                dragend(event) {
                  const { lat, lng } = (event.target as L.Marker).getLatLng();
                  void placeAt(lat, lng);
                },
              }}
            />
          ) : null}
        </MapContainer>

        {/* The map never rotates, so north is always up. */}
        <div
          aria-hidden
          title="North"
          className="pointer-events-none absolute right-2.5 top-2.5 z-500 flex h-9 w-9 flex-col items-center justify-center rounded-full border bg-white shadow-md"
        >
          <span className="text-[9px] font-bold leading-none text-[#ea4335]">
            N
          </span>
          <svg width="14" height="16" viewBox="0 0 14 16" className="mt-0.5">
            <path d="M7 0 L12 8 L7 6.5 L2 8 Z" fill="#ea4335" />
            <path d="M7 16 L12 8 L7 9.5 L2 8 Z" fill="#9ca3af" />
          </svg>
        </div>

        {!value ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-500 flex justify-center px-3">
            <span className="rounded-full bg-foreground px-3 py-1.5 text-xs font-medium text-background shadow-md">
              Tap the map to drop a pin
            </span>
          </div>
        ) : null}
      </div>

      {value ? (
        <div className="flex min-w-0 items-center justify-between gap-3 rounded-xl border bg-card px-3 py-2 text-xs">
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            {resolving ? (
              <Spinner />
            ) : (
              <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
            )}
            <span className="min-w-0 truncate font-medium" title={value.label}>
              {resolving ? "Finding address…" : value.label}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <a
              href={getGoogleMapsUrl(value.lat, value.lng)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
            >
              Google Maps
              <ExternalLink className="h-3 w-3" />
            </a>
            <button
              type="button"
              onClick={handleClearPin}
              aria-label="Remove pin"
              className="rounded p-0.5 text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          Search, use your location, or tap the exact spot on the map. You can
          drag the pin to fine-tune it.
        </p>
      )}
    </div>
  );
}
