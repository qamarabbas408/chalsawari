// src/utils/googleMaps.ts
import { GOOGLE_MAPS_API_KEY } from '../config/tokens';

export interface DirectionsResult {
  distance: number;
  duration: number;
  coordinates: [number, number][];
}

export interface DirectionsResponse {
  status: string;
  routes?: Array<{
    legs?: Array<{
      distance?: { value: number };
      duration?: { value: number };
    }>;
    overview_polyline?: { points: string };
  }>;
}

// Decode Google's polyline algorithm (precision 5) into [lng, lat] coordinates,
// matching the GeoJSON coordinate order used across the app.
export function decodePolyline(encoded: string): [number, number][] {
  let index = 0;
  const coordinates: [number, number][] = [];
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    const decodeValue = (): number => {
      let result = 0;
      let shift = 0;
      let byte: number;
      do {
        byte = encoded.charCodeAt(index++) - 63;
        result |= (byte & 0x1f) << shift;
        shift += 5;
      } while (byte >= 0x20);
      return result & 1 ? ~(result >> 1) : result >> 1;
    };

    const dLat = decodeValue();
    const dLng = decodeValue();
    lat += dLat;
    lng += dLng;
    coordinates.push([lng / 1e5, lat / 1e5]);
  }

  return coordinates;
}

// Fetch a driving route between two coordinates via the Google Directions API.
export async function fetchDirections(
  origin: [number, number],
  destination: [number, number],
): Promise<DirectionsResult | null> {
  const [oLng, oLat] = origin;
  const [dLng, dLat] = destination;
  const url =
    `https://maps.googleapis.com/maps/api/directions/json` +
    `?origin=${oLat},${oLng}&destination=${dLat},${dLng}` +
    `&mode=driving&overview=full` +
    `&key=${GOOGLE_MAPS_API_KEY}`;

  try {
    const res = await fetch(url);
    const data: DirectionsResponse = await res.json();
    if (data.status !== 'OK' || !data.routes?.length) {
      return null;
    }
    const route = data.routes[0];
    const leg = route.legs?.[0];
    const encoded = route.overview_polyline?.points;
    if (!leg?.distance || !leg.duration || !encoded) {
      return null;
    }
    return {
      distance: leg.distance.value,
      duration: leg.duration.value,
      coordinates: decodePolyline(encoded),
    };
  } catch {
    return null;
  }
}

// Google Maps custom style JSON (light / dark) — applied via customMapStyle.
// 'light' is left empty so the default Google map (already light, roads visible)
// renders as-is. Only 'dark' overrides the tiles.
export const GOOGLE_MAP_STYLES: Record<
  'light' | 'dark',
  Array<{ featureType?: string; elementType?: string; stylers: object[] }>
> = {
  light: [],
  dark: [
    {
      elementType: 'geometry',
      stylers: [{ color: '#0f172a' }],
    },
    {
      elementType: 'labels.text.stroke',
      stylers: [{ color: '#0f172a' }],
    },
    {
      elementType: 'labels.text.fill',
      stylers: [{ color: '#94a3b8' }],
    },
    {
      featureType: 'road',
      elementType: 'geometry',
      stylers: [{ color: '#1e293b' }],
    },
    {
      featureType: 'road',
      elementType: 'labels',
      stylers: [{ visibility: 'off' }],
    },
    {
      featureType: 'poi',
      elementType: 'labels',
      stylers: [{ visibility: 'off' }],
    },
    {
      featureType: 'water',
      elementType: 'geometry',
      stylers: [{ color: '#0b1a3a' }],
    },
  ],
};
