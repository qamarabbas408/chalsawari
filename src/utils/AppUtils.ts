// src/utils/AppUtils.ts
import { CommonActions } from '@react-navigation/native';
import { GOOGLE_MAPS_API_KEY } from '../config/tokens';

// Service area — Gilgit
export const SERVICE_AREA_CENTER = { lat: 35.91869, lng: 74.31245 };
export const SERVICE_AREA_RADIUS_KM = 10;

// Haversine distance in km
function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function isInServiceArea(coordinate: [number, number]): boolean {
  const [lng, lat] = coordinate;
  const dist = haversineKm(lat, lng, SERVICE_AREA_CENTER.lat, SERVICE_AREA_CENTER.lng);
  return dist <= SERVICE_AREA_RADIUS_KM;
}

export const handleNavigationTo = (navigation: any, route: string) => {
  navigation.dispatch(
    CommonActions.reset({
      index: 0,
      routes: [{ name: route }],
    })
  );
};

// Google Maps Geocoding API (reverse geocoding)
export async function reverseGeocode(
  coordinate: [number, number],
): Promise<string> {
  try {
    const [lon, lat] = coordinate;
    const res = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lon}&key=${GOOGLE_MAPS_API_KEY}&language=en`,
    );
    const data = await res.json();
    if (data.status !== 'OK' || !data.results?.length) {
      return `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
    }
    // Return the most relevant formatted address
    return data.results[0].formatted_address;
  } catch {
    return `${coordinate[1].toFixed(4)}, ${coordinate[0].toFixed(4)}`;
  }
}
