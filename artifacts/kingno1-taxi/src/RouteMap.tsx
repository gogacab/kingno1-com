import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, MapPin, Minus, Plus, RotateCw } from 'lucide-react';
import type { RouteRate } from './route-rates';

type Point = { lat: number; lon: number };
type Place = { label: string; point: Point };
type MapRoute = { coordinates: [number, number][]; distance: number; duration: number };

const GEOCODER_ENDPOINT = import.meta.env.VITE_ROUTE_GEOCODER_URL || 'https://nominatim.openstreetmap.org/search';
const ROUTER_ENDPOINT = import.meta.env.VITE_ROUTE_ROUTER_URL || 'https://router.project-osrm.org/route/v1/driving';
const TILE_URL = import.meta.env.VITE_ROUTE_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));
let geocoderQueue = Promise.resolve();
let geocoderLastRequest = 0;
let routerQueue = Promise.resolve();
let routerLastRequest = 0;

function cachedGeocode(key: string): Place[] | null {
  try {
    const cached = localStorage.getItem(`kingno1-geocode:${key}`);
    return cached ? JSON.parse(cached) as Place[] : null;
  } catch {
    return null;
  }
}

function geocode(query: string, endpoint: string): Promise<Place[]> {
  const key = `${endpoint}:${query.trim().toLowerCase()}`;
  const cached = cachedGeocode(key);
  if (cached) return Promise.resolve(cached);
  const request = async () => {
    const elapsed = Date.now() - geocoderLastRequest;
    if (elapsed < 1100) await wait(1100 - elapsed);
    geocoderLastRequest = Date.now();
    const url = new URL(endpoint);
    if (endpoint.includes('photon')) {
      url.searchParams.set('q', query);
      url.searchParams.set('limit', '5');
      url.searchParams.set('lat', '22.3');
      url.searchParams.set('lon', '71.2');
    } else {
      url.searchParams.set('q', `${query}, India`);
      url.searchParams.set('format', 'jsonv2');
      url.searchParams.set('limit', '5');
      url.searchParams.set('countrycodes', 'in');
      url.searchParams.set('addressdetails', '1');
    }
    const response = await fetch(url.toString(), { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`Geocoding service returned ${response.status}.`);
    const data = await response.json();
    const places: Place[] = (endpoint.includes('photon') ? data.features : data)
      .map((item: any) => endpoint.includes('photon')
        ? ({ label: [item.properties.name, item.properties.city, item.properties.state].filter(Boolean).join(', '), point: { lat: item.geometry.coordinates[1], lon: item.geometry.coordinates[0] } })
        : ({ label: item.display_name, point: { lat: Number(item.lat), lon: Number(item.lon) } }))
      .filter((item: Place) => Number.isFinite(item.point.lat) && Number.isFinite(item.point.lon));
    if (places.length) {
      try { localStorage.setItem(`kingno1-geocode:${key}`, JSON.stringify(places)); } catch { /* storage may be unavailable */ }
    }
    return places;
  };
  const current = geocoderQueue.then(request, request);
  geocoderQueue = current.then(() => undefined, () => undefined);
  return current;
}

function tileX(lon: number, zoom: number) { return ((lon + 180) / 360) * 2 ** zoom; }
function tileY(lat: number, zoom: number) {
  const rad = lat * Math.PI / 180;
  return (1 - Math.asinh(Math.tan(rad)) / Math.PI) / 2 * 2 ** zoom;
}
function routeDistanceText(metres: number) { return `${(metres / 1000).toFixed(1)} km`; }
function routeDurationText(seconds: number) {
  const totalMinutes = Math.round(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours ? `About ${hours} hr ${minutes} min` : `About ${minutes} min`;
}

export function RouteMap({ route }: { route: RouteRate }) {
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error' | 'ambiguous'>('idle');
  const [error, setError] = useState('');
  const [zoomStep, setZoomStep] = useState(0);
  const [routeData, setRouteData] = useState<MapRoute | null>(null);
  const [places, setPlaces] = useState<[Place, Place] | null>(null);
  const [candidates, setCandidates] = useState<{ from: Place[]; to: Place[] } | null>(null);
  const [fromIndex, setFromIndex] = useState('0');
  const [toIndex, setToIndex] = useState('0');
  const mapRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const [mapSize, setMapSize] = useState({ width: 900, height: 400 });
  const googleUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(route.source)}&destination=${encodeURIComponent(route.destination)}&travelmode=driving`;

  const loadRoute = async () => {
    setLoaded(true);
    setStatus('loading');
    setError('');
    setRouteData(null);
    try {
      const [from, to] = await Promise.all([geocode(route.source, GEOCODER_ENDPOINT), geocode(route.destination, GEOCODER_ENDPOINT)]);
      if (!from.length || !to.length) throw new Error('A place could not be found. Check the place name or use the directions link.');
      setCandidates({ from, to });
      const ambiguous = from.length > 1 && to.length > 1 &&
        (from[0].label.toLowerCase() !== route.source.toLowerCase() || to[0].label.toLowerCase() !== route.destination.toLowerCase());
      if (ambiguous) {
        setStatus('ambiguous');
        return;
      }
      await getRoute(from[0], to[0]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The map could not be loaded.');
      setStatus('error');
    }
  };

  useEffect(() => {
    if (loaded || !sectionRef.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        void loadRoute();
      }
    }, { rootMargin: '120px', threshold: 0.01 });
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, [loaded]);

  const getRoute = async (from: Place, to: Place) => {
    setStatus('loading');
    setPlaces([from, to]);
    const url = `${ROUTER_ENDPOINT}/${from.point.lon},${from.point.lat};${to.point.lon},${to.point.lat}?overview=full&geometries=geojson&steps=false`;
    const cacheKey = `kingno1-route:${url}`;
    let result: any;
    try {
      const cached = localStorage.getItem(cacheKey);
      const parsed = cached ? JSON.parse(cached) : null;
      result = parsed?.expiresAt > Date.now() ? parsed.data : null;
    } catch {
      result = null;
    }
    if (!result) {
      const request = async () => {
        const elapsed = Date.now() - routerLastRequest;
        if (elapsed < 1100) await wait(1100 - elapsed);
        routerLastRequest = Date.now();
        const response = await fetch(url, { headers: { Accept: 'application/json' } });
        if (!response.ok) throw new Error(`Routing service returned ${response.status}.`);
        const data = await response.json();
        try { localStorage.setItem(cacheKey, JSON.stringify({ data, expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000 })); } catch { /* storage may be unavailable */ }
        return data;
      };
      const current = routerQueue.then(request, request);
      routerQueue = current.then(() => undefined, () => undefined);
      result = await current;
    }
    if (result.code !== 'Ok' || !result.routes?.[0]) throw new Error('No drivable route was returned for these places.');
    setRouteData({ coordinates: result.routes[0].geometry.coordinates, distance: result.routes[0].distance, duration: result.routes[0].duration });
    setStatus('ready');
  };

  const choosePlaces = async () => {
    if (!candidates) return;
    try { await getRoute(candidates.from[Number(fromIndex)], candidates.to[Number(toIndex)]); }
    catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The route could not be loaded.');
      setStatus('error');
    }
  };

  const mapLayout = useMemo(() => {
    if (!routeData) return null;
    const width = Math.max(mapSize.width, 320);
    const height = Math.max(mapSize.height, 240);
    const coords = routeData.coordinates;
    const lons = coords.map(([lon]) => lon);
    const lats = coords.map(([, lat]) => lat);
    const minLon = Math.min(...lons), maxLon = Math.max(...lons);
    const minLat = Math.min(...lats), maxLat = Math.max(...lats);
    const spanX = Math.max(tileX(maxLon, 0) - tileX(minLon, 0), 0.01);
    const spanY = Math.max(tileY(minLat, 0) - tileY(maxLat, 0), 0.01);
    const fitZoom = Math.floor(Math.log2(Math.min((width - 90) / (256 * spanX), (height - 90) / (256 * spanY))));
    const zoom = Math.max(3, Math.min(12, fitZoom + zoomStep));
    const centerX = (tileX(minLon, zoom) + tileX(maxLon, zoom)) / 2 * 256;
    const centerY = (tileY(minLat, zoom) + tileY(maxLat, zoom)) / 2 * 256;
    const offsetX = width / 2 - centerX;
    const offsetY = height / 2 - centerY;
    const projected = coords.map(([lon, lat]) => `${tileX(lon, zoom) * 256 + offsetX},${tileY(lat, zoom) * 256 + offsetY}`).join(' ');
    const left = Math.floor((-offsetX) / 256);
    const right = Math.ceil((width - offsetX) / 256);
    const top = Math.floor((-offsetY) / 256);
    const bottom = Math.ceil((height - offsetY) / 256);
    const tiles = [];
    for (let y = top; y <= bottom; y += 1) {
      for (let x = left; x <= right; x += 1) {
        const n = 2 ** zoom;
        if (x < 0 || y < 0 || x >= n || y >= n) continue;
        tiles.push({ x, y, style: { left: `${x * 256 + offsetX}px`, top: `${y * 256 + offsetY}px` }, src: TILE_URL.replace('{z}', String(zoom)).replace('{x}', String(x)).replace('{y}', String(y)) });
      }
    }
    return { width, height, tiles, projected, zoom };
  }, [routeData, mapSize, zoomStep]);
  const firstMapPoint = mapLayout?.projected.split(' ')[0].split(',').map(Number) ?? [0, 0];
  const lastMapPoint = mapLayout?.projected.split(' ').at(-1)?.split(',').map(Number) ?? [0, 0];
  const routeRunsRight = lastMapPoint[0] >= firstMapPoint[0];

  useEffect(() => {
    if (!loaded || status !== 'ready' || !mapRef.current) return;
    const observer = new ResizeObserver(([entry]) => {
      setMapSize({ width: Math.round(entry.contentRect.width), height: Math.round(entry.contentRect.height) });
    });
    observer.observe(mapRef.current);
    return () => observer.disconnect();
  }, [loaded, status]);

  return (
    <section ref={sectionRef} className="route-preview-section" aria-labelledby="route-preview-title">
      <div className="container-wide">
        <div className="route-preview-card">
          <div className="route-preview-info">
            <div className="section-kicker">Road route preview</div>
            <h2 id="route-preview-title">Distance &amp; drive time</h2>
            <p>{route.source} <span aria-hidden="true">→</span> {route.destination}</p>
            <div className="route-map-stats">
              <div><span>ROAD DISTANCE</span><strong>{routeData ? routeDistanceText(routeData.distance) : '—'}</strong></div>
              <div><span>ESTIMATED DRIVE</span><strong>{routeData ? routeDurationText(routeData.duration) : '—'}</strong></div>
            </div>
            <p className="route-map-listed">Listed fare distance: {route.kilometres} km one way. Map distance is separate and does not change the published fare.</p>
            {!loaded ? (
              <button type="button" className="route-map-load" onClick={loadRoute} data-testid="button-load-route-map">
                Load live map preview <MapPin size={14} />
              </button>
            ) : status === 'error' ? (
              <div className="route-map-error" role="status">
                <span>{error}</span><button type="button" onClick={loadRoute}><RotateCw size={13} /> Try again</button>
              </div>
            ) : status === 'ambiguous' && candidates ? (
              <div className="route-map-chooser">
                <label>Choose pickup
                  <select value={fromIndex} onChange={(event) => setFromIndex(event.target.value)}>{candidates.from.map((place, index) => <option key={`${place.label}-${index}`} value={index}>{place.label}</option>)}</select>
                </label>
                <label>Choose destination
                  <select value={toIndex} onChange={(event) => setToIndex(event.target.value)}>{candidates.to.map((place, index) => <option key={`${place.label}-${index}`} value={index}>{place.label}</option>)}</select>
                </label>
                <button type="button" onClick={choosePlaces}>Show this route <ArrowUpRight size={13} /></button>
              </div>
            ) : status === 'loading' ? <p className="route-map-loading">Finding places and calculating the road route…</p> : (
              <a href={googleUrl} target="_blank" rel="noreferrer" className="route-directions-link" data-testid="link-route-directions">
                Open directions in Google Maps <ArrowUpRight size={15} />
              </a>
            )}
          </div>
          <div className="route-map-shell">
            {status === 'ready' && routeData && mapLayout ? (
              <div className="route-map-canvas" ref={mapRef} role="img" aria-label={`OpenStreetMap route from ${route.source} to ${route.destination}`}>
                <div className="route-map-tiles">{mapLayout.tiles.map((tile) => <img key={`${tile.x}-${tile.y}`} src={tile.src} style={tile.style} alt="" loading="lazy" />)}</div>
                <svg className="route-map-line" viewBox={`0 0 ${mapLayout.width} ${mapLayout.height}`} preserveAspectRatio="none" aria-hidden="true">
                  <polyline className="route-map-casing" points={mapLayout.projected} vectorEffect="non-scaling-stroke" />
                  <polyline className="route-map-stroke" points={mapLayout.projected} vectorEffect="non-scaling-stroke" />
                </svg>
                <div className="route-map-controls" aria-label="Map zoom controls">
                  <button type="button" aria-label="Zoom in" data-testid="button-map-zoom-in" onClick={() => setZoomStep((value) => Math.min(3, value + 1))}><Plus size={15} /></button>
                  <button type="button" aria-label="Zoom out" data-testid="button-map-zoom-out" onClick={() => setZoomStep((value) => Math.max(-3, value - 1))}><Minus size={15} /></button>
                </div>
                {places && <><span className={`route-map-marker origin ${routeRunsRight ? 'align-left' : 'align-right'}`} style={{ left: `${firstMapPoint[0]}px`, top: `${firstMapPoint[1]}px` }}><i />{route.source}</span>
                <span className={`route-map-marker destination ${routeRunsRight ? 'align-right' : 'align-left'}`} style={{ left: `${lastMapPoint[0]}px`, top: `${lastMapPoint[1]}px` }}><i />{route.destination}</span></>}
                <span className="route-map-attribution">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a></span>
              </div>
            ) : loaded ? (
              <div className="route-map-placeholder">
                <span className="route-map-placeholder-grid" />
                {status === 'loading' && <span className="route-map-skeleton" aria-hidden="true" />}
                {status === 'error' && <span className="route-map-fallback">Map unavailable · Google Maps directions remain available</span>}
                {status === 'ambiguous' && <span className="route-map-fallback">Confirm the matching places to draw the route</span>}
                <a className="route-map-google" href={googleUrl} target="_blank" rel="noreferrer">Open Google Maps directions <ArrowUpRight size={14} /></a>
              </div>
            ) : (
              <div className="route-map-placeholder route-map-idle">
                <span className="route-map-placeholder-grid" />
                <span className="route-map-idle-copy"><MapPin size={22} /> Map loads on request</span>
                <span className="route-map-attribution">© OpenStreetMap contributors</span>
              </div>
            )}
          </div>
        </div>
        <p className="route-distance-disclaimer">Route and duration are indicative, not live traffic or a promise of arrival time. Listed rates and listed fare distance stay unchanged. Place names are sent to the selected geocoder (Nominatim by default) to find coordinates. Map tiles © OpenStreetMap contributors; no tiles are preloaded before you request the map.</p>
      </div>
    </section>
  );
}
