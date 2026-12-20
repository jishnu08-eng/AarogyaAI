import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import {
  Clock,
  ExternalLink,
  Globe,
  MapPin,
  Navigation,
  Phone,
  Search,
  Star,
} from 'lucide-react';

type FacilityCategory = 'all' | 'hospital' | 'clinic' | 'laboratory' | 'pharmacy';

interface PlaceResultItem {
  id: string;
  name: string;
  categoryLabel: string;
  address: string;
  location: { lat: number; lng: number };
  phone?: string;
  website?: string;
  googleMapsUri?: string;
  rating?: number;
  userRatingCount?: number;
  openNow?: boolean;
  weekdayText?: string[];
  distanceKm?: number;
}

const DEFAULT_CENTER = { lat: 12.9716, lng: 77.5946 }; // Bengaluru default fallback

const CATEGORY_OPTIONS: Array<{ id: FacilityCategory; label: string; primaryType?: string; queryTerm: string }> = [
  { id: 'all', label: 'All', queryTerm: 'hospital OR clinic OR diagnostic laboratory OR pharmacy' },
  { id: 'hospital', label: 'Hospitals', primaryType: 'hospital', queryTerm: 'hospital' },
  { id: 'clinic', label: 'Clinics', primaryType: 'medical_clinic', queryTerm: 'medical clinic' },
  { id: 'laboratory', label: 'Laboratories', queryTerm: 'diagnostic laboratory' },
  { id: 'pharmacy', label: 'Pharmacies', primaryType: 'pharmacy', queryTerm: 'pharmacy' },
];

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 6371 * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('QuotaExceededError') ||
    msg.includes('OverQuotaMapError') ||
    msg.includes('429')
  );
}

function FacilityMarker({
  place,
  selected,
  onSelect,
  onClose,
}: {
  place: PlaceResultItem;
  selected: boolean;
  onSelect: (p: PlaceResultItem) => void;
  onClose: () => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={place.location}
        title={place.name}
        onClick={() => onSelect(place)}
      >
        <Pin
          background={selected ? '#0F172A' : '#0891B2'}
          borderColor={selected ? '#06B6D4' : '#0E7490'}
          glyphColor="#FFFFFF"
        />
      </AdvancedMarker>
      {selected && marker && (
        <InfoWindow anchor={marker} onCloseClick={onClose} maxWidth={260}>
          <div className="text-xs space-y-1 p-0.5 text-slate-900">
            <p className="font-bold leading-snug">{place.name}</p>
            <p className="text-cyan-800">{place.categoryLabel}</p>
            {place.address && <p className="text-slate-600">{place.address}</p>}
            {typeof place.rating === 'number' && (
              <p className="text-amber-700 font-medium">
                {place.rating.toFixed(1)} ★ {place.userRatingCount ? `(${place.userRatingCount})` : ''}
              </p>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function MapInner({
  center,
  places,
  selectedPlace,
  routeOrigin,
  onSelectPlace,
  onClearSelection,
  onPlacesLoaded,
  onRouteInfo,
  category,
  searchNonce,
  searchText,
}: {
  center: { lat: number; lng: number };
  places: PlaceResultItem[];
  selectedPlace: PlaceResultItem | null;
  routeOrigin: { lat: number; lng: number } | null;
  onSelectPlace: (p: PlaceResultItem) => void;
  onClearSelection: () => void;
  onPlacesLoaded: (items: PlaceResultItem[], error: string | null) => void;
  onRouteInfo: (info: { distanceText: string; durationText: string } | null, error: string | null) => void;
  category: FacilityCategory;
  searchNonce: number;
  searchText: string;
}) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);

  const clearPolylines = useCallback(() => {
    for (const pl of polylinesRef.current) {
      pl.setMap(null);
    }
    polylinesRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearPolylines();
    };
  }, [clearPolylines]);

  // Smooth pan when center changes
  useEffect(() => {
    if (map) {
      map.panTo(center);
    }
  }, [map, center.lat, center.lng]);

  // Pan to selected place
  useEffect(() => {
    if (map && selectedPlace) {
      map.panTo(selectedPlace.location);
    }
  }, [map, selectedPlace?.id]);

  // Search facilities via Places API (New)
  useEffect(() => {
    if (!placesLib) return;
    let cancelled = false;

    const runSearch = async () => {
      try {
        const catMeta = CATEGORY_OPTIONS.find((c) => c.id === category) || CATEGORY_OPTIONS[0];
        const queryStr = searchText.trim()
          ? `${catMeta.id === 'all' ? 'healthcare facility' : catMeta.queryTerm} near ${searchText.trim()}`
          : catMeta.queryTerm;

        const fields = [
          'id',
          'displayName',
          'formattedAddress',
          'location',
          'nationalPhoneNumber',
          'regularOpeningHours',
          'rating',
          'userRatingCount',
          'websiteURI',
          'googleMapsURI',
        ];

        const { places: rawPlaces } = await placesLib.Place.searchByText({
          textQuery: queryStr,
          fields,
          locationBias: {
            center: { lat: center.lat, lng: center.lng },
            radius: 5000,
          },
          maxResultCount: 15,
        });

        if (cancelled) return;

        const mapped: PlaceResultItem[] = (rawPlaces || [])
          .filter((p) => Boolean(p.location))
          .map((p) => {
            const loc = {
              lat: typeof p.location!.lat === 'function' ? p.location!.lat() : Number(p.location!.lat),
              lng: typeof p.location!.lng === 'function' ? p.location!.lng() : Number(p.location!.lng),
            };
            return {
              id: p.id || `${loc.lat}_${loc.lng}`,
              name: p.displayName || 'Unnamed Facility',
              categoryLabel: catMeta.id === 'all' ? 'Healthcare Facility' : catMeta.label.replace(/s$/, ''),
              address: p.formattedAddress || 'Address not provided by Google Places',
              location: loc,
              phone: p.nationalPhoneNumber || undefined,
              website: p.websiteURI || undefined,
              googleMapsUri: p.googleMapsURI || undefined,
              rating: typeof p.rating === 'number' ? p.rating : undefined,
              userRatingCount: typeof p.userRatingCount === 'number' ? p.userRatingCount : undefined,
              weekdayText: p.regularOpeningHours?.weekdayDescriptions || undefined,
              distanceKm: haversineKm({ lat: center.lat, lng: center.lng }, loc),
            };
          })
          .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));

        onPlacesLoaded(mapped, null);

        if (map && mapped.length > 0 && !cancelled) {
          const bounds = new google.maps.LatLngBounds();
          mapped.forEach((m) => bounds.extend(m.location));
          bounds.extend({ lat: center.lat, lng: center.lng });
          map.fitBounds(bounds, 48);
        }
      } catch (err) {
        if (cancelled) return;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onPlacesLoaded([], 'Unable to load healthcare facilities from Google Places right now.');
      }
    };

    runSearch();
    return () => {
      cancelled = true;
    };
    // Primitive dependency array to avoid loop re-triggers
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placesLib, category, center.lat, center.lng, searchNonce]);

  // Compute route preview via Routes API (New) when origin & selectedPlace are provided
  useEffect(() => {
    clearPolylines();
    if (!routesLib || !map || !routeOrigin || !selectedPlace) {
      onRouteInfo(null, null);
      return;
    }
    let cancelled = false;

    const computePreviewRoute = async () => {
      try {
        const result = await routesLib.Route.computeRoutes({
          origin: { lat: routeOrigin.lat, lng: routeOrigin.lng },
          destination: { lat: selectedPlace.location.lat, lng: selectedPlace.location.lng },
          travelMode: routesLib.TravelMode.DRIVING,
          fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
        });

        if (cancelled) return;
        const route = result.routes?.[0];
        if (!route) {
          onRouteInfo(null, 'No driving route returned for this facility.');
          return;
        }

        const createdLines = route.createPolylines({
          polylineOptions: {
            strokeColor: '#0891B2',
            strokeOpacity: 0.9,
            strokeWeight: 4,
          },
        });
        createdLines.forEach((pl: google.maps.Polyline) => pl.setMap(map));
        polylinesRef.current = createdLines;

        if (route.viewport) {
          map.fitBounds(route.viewport, 48);
        }

        const distKm = typeof route.distanceMeters === 'number' ? (route.distanceMeters / 1000).toFixed(1) : null;
        const mins = typeof route.durationMillis === 'number' ? Math.max(1, Math.round(route.durationMillis / 60000)) : null;
        onRouteInfo(
          {
            distanceText: distKm ? `${distKm} km` : 'Unavailable',
            durationText: mins ? `~${mins} min drive` : 'Unavailable',
          },
          null,
        );
      } catch (err) {
        if (cancelled) return;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onRouteInfo(null, 'Route preview unavailable right now. Use Open Directions in Google Maps below.');
      }
    };

    computePreviewRoute();
    return () => {
      cancelled = true;
      clearPolylines();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routesLib, map, routeOrigin?.lat, routeOrigin?.lng, selectedPlace?.id]);

  return (
    <GoogleMap
      defaultCenter={DEFAULT_CENTER}
      defaultZoom={13}
      mapId="DEMO_MAP_ID"
      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
      gestureHandling="greedy"
      streetViewControl={false}
      mapTypeControl={false}
      className="w-full h-full"
    >
      {places.map((p) => (
        <FacilityMarker
          key={p.id}
          place={p}
          selected={selectedPlace?.id === p.id}
          onSelect={onSelectPlace}
          onClose={onClearSelection}
        />
      ))}
    </GoogleMap>
  );
}

function SearchAutocompleteBar({
  onSelectCenter,
  onRunTextSearch,
  onUseCurrentLocation,
  locationLoading,
}: {
  onSelectCenter: (coords: { lat: number; lng: number }, label: string) => void;
  onRunTextSearch: (query: string) => void;
  onUseCurrentLocation: () => void;
  locationLoading: boolean;
}) {
  const placesLib = useMapsLibrary('places');
  const [input, setInput] = useState('');
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);

  useEffect(() => {
    if (!placesLib) return;
    const trimmed = input.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }

    const timer = window.setTimeout(async () => {
      try {
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new placesLib.AutocompleteSessionToken();
        }
        const { suggestions: next } = await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: trimmed,
          sessionToken: sessionTokenRef.current,
          includedRegionCodes: ['in'],
        });
        setSuggestions(next || []);
        setOpen(true);
      } catch (err) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setSuggestions([]);
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [input, placesLib]);

  const handleChooseSuggestion = async (s: google.maps.places.AutocompleteSuggestion) => {
    const pred = s.placePrediction;
    if (!pred) return;
    setOpen(false);
    const label = pred.text?.text || '';
    setInput(label);

    try {
      const place = pred.toPlace();
      await place.fetchFields({ fields: ['location', 'displayName', 'formattedAddress'] });
      sessionTokenRef.current = null; // reset session token after place selection
      if (place.location) {
        const coords = {
          lat: typeof place.location.lat === 'function' ? place.location.lat() : Number(place.location.lat),
          lng: typeof place.location.lng === 'function' ? place.location.lng() : Number(place.location.lng),
        };
        onSelectCenter(coords, place.formattedAddress || label);
      } else {
        onRunTextSearch(label);
      }
    } catch (err) {
      if (isQuotaError(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      onRunTextSearch(label);
    }
  };

  return (
    <div className="relative flex flex-wrap gap-2">
      <div className="relative flex-1 min-w-[240px]">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              setOpen(false);
              onRunTextSearch(input.trim());
            }
          }}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          placeholder="Search your city, neighborhood, or hospital name..."
          className="w-full min-h-[46px] pl-10 pr-4 py-2.5 text-[15px] rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
        {open && suggestions.length > 0 && (
          <div className="absolute z-30 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden">
            {suggestions.slice(0, 6).map((s, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleChooseSuggestion(s)}
                className="w-full text-left px-3 py-2 text-xs hover:bg-slate-50 border-b border-slate-100 last:border-b-0"
              >
                <p className="font-semibold text-slate-900 truncate">{s.placePrediction?.mainText?.text || s.placePrediction?.text?.text}</p>
                {s.placePrediction?.secondaryText?.text && (
                  <p className="text-[11px] text-slate-500 truncate">{s.placePrediction.secondaryText.text}</p>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={() => {
          setOpen(false);
          onRunTextSearch(input.trim());
        }}
        className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0F172A] text-white text-sm font-semibold hover:bg-slate-800 whitespace-nowrap"
      >
        Search
      </button>
      <button
        type="button"
        disabled={locationLoading}
        onClick={onUseCurrentLocation}
        className="min-h-[46px] px-5 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap"
      >
        <MapPin className="w-4 h-4" />
        {locationLoading ? 'Finding you...' : 'Near Me'}
      </button>
    </div>
  );
}

export function GoogleMapsProviderFinder() {
  const mapsApiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || '';

  const [center, setCenter] = useState<{ lat: number; lng: number }>(DEFAULT_CENTER);
  const [centerLabel, setCenterLabel] = useState('Bengaluru (default view — search any city or use your location)');
  const [category, setCategory] = useState<FacilityCategory>('all');
  const [searchText, setSearchText] = useState('');
  const [searchNonce, setSearchNonce] = useState(0);
  const [places, setPlaces] = useState<PlaceResultItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<PlaceResultItem | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [routeOrigin, setRouteOrigin] = useState<{ lat: number; lng: number } | null>(null);
  const [routeInfo, setRouteInfo] = useState<{ distanceText: string; durationText: string } | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);

  const handlePlacesLoaded = useCallback((items: PlaceResultItem[], error: string | null) => {
    setPlaces(items);
    setErrorMsg(error);
    setLoading(false);
  }, []);

  const handleRouteInfo = useCallback(
    (info: { distanceText: string; durationText: string } | null, error: string | null) => {
      setRouteInfo(info);
      setRouteError(error);
    },
    [],
  );

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setErrorMsg('Geolocation is not supported in this browser. Search a city or PIN code manually.');
      return;
    }
    setLocationLoading(true);
    setErrorMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCenter(coords);
        setCenterLabel('Your current location');
        setRouteOrigin(null);
        setLoading(true);
        setSearchText('');
        setSearchNonce((n) => n + 1);
        setLocationLoading(false);
      },
      () => {
        setErrorMsg('Location access was denied. Search a city, neighborhood, or PIN code manually above.');
        setLocationLoading(false);
      },
    );
  };

  if (!mapsApiKey) {
    return (
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h3 className="text-base font-bold text-[#0F172A]">Healthcare Provider Finder (Google Maps Platform)</h3>
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1.5">
          <p className="font-semibold">Google Maps API Key Not Configured</p>
          <p>
            Set <code className="px-1 py-0.5 rounded bg-white border border-amber-200">VITE_GOOGLE_MAPS_API_KEY</code> in
            your environment secrets to activate the live interactive Google Map, Places API (New) facility discovery, and
            Routes API direction previews. No mock facilities are displayed when unconfigured.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="calm-card p-6 sm:p-7 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-2xl font-bold text-[#0F172A]">Find Care Nearby</h3>
          <p className="text-[15px] text-slate-600">
            Find hospitals, clinics or pharmacies near you.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setCategory(opt.id);
                setSelectedPlace(null);
                setRouteOrigin(null);
                setLoading(true);
              }}
              className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                category === opt.id
                  ? 'bg-[#E6F7F5] text-teal-900 border-teal-400'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-[#F0F6FC]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <APIProvider apiKey={mapsApiKey} libraries={['places', 'marker', 'routes']} language="en" region="IN">
        <SearchAutocompleteBar
          locationLoading={locationLoading}
          onUseCurrentLocation={handleUseCurrentLocation}
          onSelectCenter={(coords, label) => {
            setCenter(coords);
            setCenterLabel(label);
            setSelectedPlace(null);
            setRouteOrigin(null);
            setSearchText('');
            setLoading(true);
            setSearchNonce((n) => n + 1);
          }}
          onRunTextSearch={(q) => {
            setSearchText(q);
            setCenterLabel(q || centerLabel);
            setSelectedPlace(null);
            setRouteOrigin(null);
            setLoading(true);
            setSearchNonce((n) => n + 1);
          }}
        />

        <p className="text-sm text-slate-600">
          Showing places near <strong className="text-[#0F172A]">{centerLabel}</strong>
        </p>

        {errorMsg && (
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 h-[440px] rounded-xl border border-slate-200 overflow-hidden">
            <MapInner
              center={center}
              places={places}
              selectedPlace={selectedPlace}
              routeOrigin={routeOrigin}
              category={category}
              searchNonce={searchNonce}
              searchText={searchText}
              onSelectPlace={(p) => {
                setSelectedPlace(p);
                setRouteOrigin(null);
              }}
              onClearSelection={() => {
                setSelectedPlace(null);
                setRouteOrigin(null);
              }}
              onPlacesLoaded={handlePlacesLoaded}
              onRouteInfo={handleRouteInfo}
            />
          </div>

          <div className="lg:col-span-5 h-[440px] flex flex-col border border-slate-200 rounded-xl overflow-hidden bg-white">
            {/* Selected Facility Detail Panel */}
            {selectedPlace && (
              <div className="p-4 bg-[#EFF6FF] border-b border-blue-200 space-y-2 text-xs shrink-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-[#0F172A] text-sm">{selectedPlace.name}</p>
                    <p className="text-cyan-800 font-medium">
                      {selectedPlace.categoryLabel}
                      {typeof selectedPlace.distanceKm === 'number'
                        ? ` · ${selectedPlace.distanceKm.toFixed(1)} km from search center`
                        : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPlace(null);
                      setRouteOrigin(null);
                    }}
                    className="text-[11px] font-semibold text-slate-600 hover:text-slate-900"
                  >
                    Close
                  </button>
                </div>

                <p className="text-slate-700">{selectedPlace.address}</p>

                <div className="flex flex-wrap gap-3 text-[11px] text-slate-700">
                  {typeof selectedPlace.rating === 'number' && (
                    <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      {selectedPlace.rating.toFixed(1)}
                      {selectedPlace.userRatingCount ? ` (${selectedPlace.userRatingCount})` : ''}
                    </span>
                  )}
                  {selectedPlace.weekdayText && selectedPlace.weekdayText.length > 0 && (
                    <span className="inline-flex items-center gap-1 text-slate-700">
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      {selectedPlace.weekdayText[(new Date().getDay() + 6) % 7] || selectedPlace.weekdayText[0]}
                    </span>
                  )}
                  {selectedPlace.phone && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5" />
                      {selectedPlace.phone}
                    </span>
                  )}
                </div>

                {routeInfo && (
                  <p className="text-[11px] font-semibold text-cyan-900">
                    Route preview: {routeInfo.distanceText} · {routeInfo.durationText}
                  </p>
                )}
                {routeError && <p className="text-[11px] text-amber-800">{routeError}</p>}

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setRouteOrigin({ lat: center.lat, lng: center.lng })}
                    className="px-2.5 py-1.5 rounded-md bg-cyan-700 text-white font-semibold hover:bg-cyan-800 inline-flex items-center gap-1"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    Preview Route
                  </button>
                  <a
                    href={
                      selectedPlace.googleMapsUri ||
                      `https://www.google.com/maps/dir/?api=1&destination=${selectedPlace.location.lat},${selectedPlace.location.lng}`
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1.5 rounded-md bg-white border border-blue-200 text-[#1E3A8A] font-semibold hover:bg-blue-50 inline-flex items-center gap-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Google Maps Directions
                  </a>
                  {selectedPlace.website && (
                    <a
                      href={selectedPlace.website}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1.5 rounded-md bg-white border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 inline-flex items-center gap-1"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      Website
                    </a>
                  )}
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {loading ? (
                <div className="p-6 text-xs text-slate-500">Searching Google Places for nearby facilities...</div>
              ) : places.length === 0 ? (
                <div className="p-6 text-xs text-slate-500">
                  No matching facilities returned for this location and filter. Try broadening the category or searching another area.
                </div>
              ) : (
                places.map((p) => {
                  const isSelected = selectedPlace?.id === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSelectedPlace(p);
                        setRouteOrigin(null);
                      }}
                      className={`w-full text-left p-3.5 text-xs space-y-0.5 transition-colors ${
                        isSelected ? 'bg-[#EFF6FF]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-slate-900">{p.name}</p>
                        {typeof p.distanceKm === 'number' && (
                          <span className="text-[11px] text-slate-500 shrink-0 tabular-nums">
                            {p.distanceKm.toFixed(1)} km
                          </span>
                        )}
                      </div>
                      <p className="text-cyan-800">{p.categoryLabel}</p>
                      <p className="text-slate-500 line-clamp-2">{p.address}</p>
                      {typeof p.rating === 'number' && (
                        <p className="text-[11px] text-amber-700 font-medium">
                          {p.rating.toFixed(1)} ★ {p.userRatingCount ? `(${p.userRatingCount})` : ''}
                        </p>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </APIProvider>
    </section>
  );
}
