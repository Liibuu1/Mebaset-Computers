import { useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Building2, ExternalLink, MapPin, Navigation, Phone } from 'lucide-react';
import { STORE_INFO } from '../data/catalog';
import type { LangCode } from '../i18n/translations';

interface ResolvedPlace {
  id: string;
  displayName: string;
  formattedAddress: string;
  location: { lat: number; lng: number };
  googleMapsURI?: string;
}

type LandmarkTarget = 'biyaf' | 'insurance';

const TARGET_QUERIES: Record<LandmarkTarget, string[]> = {
  biyaf: [
    'Jupiter computer Bale Robe Ethiopia',
    'Jupiter computer Robe Ethiopia',
    'Jupiter Computer Store Bale Robe',
    'Fatiya Butique Bale Robe Ethiopia',
  ],
  insurance: [
    'Ethiopian Insurance Corporation Bale Robe Ethiopia',
    'MELBA GENERAL HOSPITAL Bale Robe Ethiopia',
  ],
};

function dispatchQuotaWarningIfNeeded(err: unknown) {
  const text = err instanceof Error ? `${err.name} ${err.message}` : String(err ?? '');
  if (
    text.includes('OVER_QUERY_LIMIT') ||
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('QuotaExceededError') ||
    text.includes('429')
  ) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

interface InnerStoreMapProps {
  activeTarget: LandmarkTarget;
  lang: LangCode;
  onSelectTarget: (target: LandmarkTarget) => void;
}

function InnerStoreMap({ activeTarget, lang, onSelectTarget }: InnerStoreMapProps) {
  const placesLibrary = useMapsLibrary('places');
  const map = useMap('mebaset-store-map');
  const [markerRef, marker] = useAdvancedMarkerRef();

  const [resolvedPlace, setResolvedPlace] = useState<ResolvedPlace | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [infoOpen, setInfoOpen] = useState(true);

  // Cache resolved places by target key to avoid duplicate Places API calls.
  // Use plain object literal (avoid global Map shadowing).
  const cacheRef = useRef<Record<string, ResolvedPlace>>({});
  const inFlightRef = useRef<{ key: string; promise: Promise<ResolvedPlace | null> } | null>(null);
  const lastSettledKeyRef = useRef<string | null>(null);
  const initMapTypeForRef = useRef<typeof map>(null);

  useEffect(() => {
    if (!map || initMapTypeForRef.current === map) return;
    initMapTypeForRef.current = map;
    map.setMapTypeId('hybrid');
  }, [map]);

  const mapLanguage = lang === 'am' ? 'am' : lang === 'ar' ? 'ar' : 'en';
  const requestKey = `${activeTarget}:${mapLanguage}`;

  useEffect(() => {
    if (!placesLibrary) return;

    const cached = cacheRef.current[requestKey];
    if (cached) {
      setResolvedPlace(cached);
      setLoading(false);
      setErrorText(null);
      setInfoOpen(true);
      if (map) {
        map.panTo(cached.location);
        map.setZoom(18);
      }
      return;
    }

    if (lastSettledKeyRef.current === requestKey) {
      return;
    }

    let cancelled = false;
    setLoading(true);
    setErrorText(null);

    const runLookup = async (): Promise<ResolvedPlace | null> => {
      const queries = TARGET_QUERIES[activeTarget];
      for (const queryText of queries) {
        const { places } = await placesLibrary.Place.searchByText({
          textQuery: queryText,
          fields: ['id', 'displayName', 'formattedAddress', 'location', 'googleMapsURI'],
          language: mapLanguage,
          region: 'ET',
          maxResultCount: 1,
        });
        const match = places?.[0];
        if (match?.location) {
          return {
            id: match.id ?? queryText,
            displayName: match.displayName ?? STORE_INFO.name,
            formattedAddress: match.formattedAddress ?? STORE_INFO.address,
            location: {
              lat: match.location.lat(),
              lng: match.location.lng(),
            },
            googleMapsURI: match.googleMapsURI ?? undefined,
          };
        }
      }
      return null;
    };

    const activePromise =
      inFlightRef.current && inFlightRef.current.key === requestKey
        ? inFlightRef.current.promise
        : (() => {
            const p = runLookup();
            inFlightRef.current = { key: requestKey, promise: p };
            return p;
          })();

    activePromise
      .then((place) => {
        if (cancelled) return;
        lastSettledKeyRef.current = requestKey;
        if (place) {
          cacheRef.current[requestKey] = place;
          setResolvedPlace(place);
          setInfoOpen(true);
          if (map) {
            map.panTo(place.location);
            map.setZoom(18);
          }
        } else {
          setErrorText('Could not locate this building on the map automatically.');
        }
      })
      .catch((err) => {
        if (cancelled) return;
        lastSettledKeyRef.current = requestKey;
        dispatchQuotaWarningIfNeeded(err);
        setErrorText('Interactive map search is unavailable right now. Use Google Maps below.');
      })
      .finally(() => {
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [placesLibrary, activeTarget, mapLanguage, requestKey, map]);

  const fallbackMapsUrl =
    'https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent('Jupiter computer Bale Robe Ethiopia');

  const directionsUrl = resolvedPlace
    ? `https://www.google.com/maps/dir/?api=1&destination=${resolvedPlace.location.lat},${resolvedPlace.location.lng}`
    : 'https://www.google.com/maps/dir/?api=1&destination=' +
      encodeURIComponent('Jupiter computer Bale Robe Ethiopia');

  const openPlaceUrl = resolvedPlace?.googleMapsURI || fallbackMapsUrl;

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#121317]">
      {/* Map Header Bar */}
      <div className="flex flex-col gap-3 border-b border-white/10 px-4 py-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-start gap-2.5">
          <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-[#7aa4ff]" />
          <div className="min-w-0">
            <p className="font-display text-lg font-bold leading-tight text-[#eef0f3] uppercase">
              Find Our Exact Building · G+1
            </p>
            <p className="mt-0.5 line-clamp-2 text-xs text-[#8d929b] sm:truncate">
              {STORE_INFO.addressAm}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectTarget('biyaf')}
            className={`font-label min-h-[38px] cursor-pointer rounded-full px-3.5 py-1.5 text-[11px] font-semibold tracking-wider uppercase transition-colors ${
              activeTarget === 'biyaf'
                ? 'bg-[#3d7bff] text-white'
                : 'border border-white/15 bg-[#0b0c0e] text-[#a8adb8] hover:border-[#7aa4ff] hover:text-white'
            }`}
          >
            Our Building
          </button>
          <button
            type="button"
            onClick={() => onSelectTarget('insurance')}
            className={`font-label min-h-[38px] cursor-pointer rounded-full px-3.5 py-1.5 text-[11px] font-semibold tracking-wider uppercase transition-colors ${
              activeTarget === 'insurance'
                ? 'bg-[#3d7bff] text-white'
                : 'border border-white/15 bg-[#0b0c0e] text-[#a8adb8] hover:border-[#7aa4ff] hover:text-white'
            }`}
          >
            Opposite Landmark
          </button>
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-label inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#7aa4ff]/50 bg-[#3d7bff]/15 px-3.5 py-1.5 text-[11px] font-semibold tracking-wider text-[#eef0f3] uppercase transition-colors hover:bg-[#3d7bff] hover:text-white"
          >
            <Navigation className="h-3.5 w-3.5" />
            <span>Directions</span>
          </a>
        </div>
      </div>

      {/* Explicit-height Map Stage */}
      <div className="relative h-[300px] w-full bg-[#0b0c0e] sm:h-[380px] lg:h-[440px]">
        {resolvedPlace ? (
          <GoogleMap
            id="mebaset-store-map"
            mapId="DEMO_MAP_ID"
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            defaultCenter={resolvedPlace.location}
            defaultZoom={18}
            gestureHandling="greedy"
            mapTypeControl={true}
            streetViewControl={true}
            fullscreenControl={true}
            className="h-full w-full"
          >
            <AdvancedMarker
              ref={markerRef}
              position={resolvedPlace.location}
              title={activeTarget === 'biyaf' ? STORE_INFO.name : resolvedPlace.displayName}
              onClick={() => setInfoOpen((prev) => !prev)}
            >
              <Pin
                background={activeTarget === 'biyaf' ? '#3d7bff' : '#f59e0b'}
                borderColor="#0b0c0e"
                glyphColor="#ffffff"
              />
            </AdvancedMarker>

            {infoOpen && marker && (
              <InfoWindow
                anchor={marker}
                onCloseClick={() => setInfoOpen(false)}
                maxWidth={240}
              >
                <div className="space-y-1.5 p-1 text-slate-900">
                  <p className="text-sm font-bold leading-snug">
                    {activeTarget === 'biyaf' ? `${STORE_INFO.name} (G+1)` : resolvedPlace.displayName}
                  </p>
                  <p className="text-xs leading-snug text-slate-700">
                    {activeTarget === 'biyaf' ? STORE_INFO.addressAm : resolvedPlace.formattedAddress}
                  </p>
                  {activeTarget === 'biyaf' && (
                    <p className="text-[11px] text-slate-600">{STORE_INFO.addressOm}</p>
                  )}
                  <p className="text-[11px] font-medium text-slate-800">
                    {STORE_INFO.phones.join(' / ')}
                  </p>
                  <a
                    href={openPlaceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 pt-0.5 text-xs font-semibold text-blue-700 hover:underline"
                  >
                    <span>Open in Google Maps</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </InfoWindow>
            )}
          </GoogleMap>
        ) : loading ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
            <MapPin className="h-8 w-8 animate-pulse text-[#7aa4ff]" />
            <p className="text-sm font-medium text-[#eef0f3]">
              Locating Jupiter computer (G+1) in Bale Robe...
            </p>
            <p className="text-xs text-[#8d929b]">{STORE_INFO.addressOm}</p>
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
            <MapPin className="h-8 w-8 text-[#7aa4ff]" />
            <p className="text-sm font-medium text-[#eef0f3]">
              {errorText || 'Map preview unavailable right now.'}
            </p>
            <p className="max-w-md text-xs leading-relaxed text-[#a8adb8]">
              {STORE_INFO.addressAm} · {STORE_INFO.addressOm}
            </p>
            <a
              href={fallbackMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-label mt-1 inline-flex items-center gap-1.5 rounded-full bg-[#3d7bff] px-5 py-2 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#2d66e5]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Open in Google Maps</span>
            </a>
          </div>
        )}
      </div>

      {/* Verified Building Reference Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#0d0e11] px-5 py-3 text-xs text-[#a8adb8]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="text-[#eef0f3]">
            {resolvedPlace ? `Map pin: ${resolvedPlace.displayName}` : STORE_INFO.addressOm}
          </span>
          {resolvedPlace?.formattedAddress && (
            <span className="text-[#8d929b]">{resolvedPlace.formattedAddress}</span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3 font-mono-tech text-[11px] text-[#7aa4ff]">
          {STORE_INFO.phones.map((phone) => (
            <a
              key={phone}
              href={`tel:${phone}`}
              className="inline-flex items-center gap-1 hover:text-white"
            >
              <Phone className="h-3 w-3" />
              <span>{phone}</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

interface StoreLocationMapProps {
  lang: LangCode;
}

export function StoreLocationMap({ lang }: StoreLocationMapProps) {
  const [activeTarget, setActiveTarget] = useState<LandmarkTarget>('biyaf');
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const providerLang = lang === 'am' ? 'am' : lang === 'ar' ? 'ar' : 'en';

  if (!apiKey) {
    const fallbackUrl =
      'https://www.google.com/maps/search/?api=1&query=' +
      encodeURIComponent('Jupiter computer Bale Robe Ethiopia');
    return (
      <div className="rounded-2xl border border-white/10 bg-[#121317] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <p className="font-display text-2xl font-bold text-[#eef0f3] uppercase">
              Jupiter computer · Biyaf Market Center G+1
            </p>
            <p className="text-sm text-[#eef0f3]/90">{STORE_INFO.addressAm}</p>
            <p className="text-sm text-[#a8adb8]">{STORE_INFO.addressOm}</p>
            <p className="font-mono-tech text-xs text-[#7aa4ff]">
              {STORE_INFO.phones.join(' / ')}
            </p>
          </div>
          <a
            href={fallbackUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-label inline-flex items-center gap-1.5 rounded-full bg-[#3d7bff] px-5 py-2.5 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#2d66e5]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Open in Google Maps</span>
          </a>
        </div>
      </div>
    );
  }

  return (
    <APIProvider apiKey={apiKey} language={providerLang} region="ET">
      <InnerStoreMap
        activeTarget={activeTarget}
        lang={lang}
        onSelectTarget={setActiveTarget}
      />
    </APIProvider>
  );
}
