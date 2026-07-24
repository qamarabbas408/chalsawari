// src/utils/AppUtils.ts
import { CommonActions } from '@react-navigation/native';

const MAPBOX_TOKEN = 'MAPBOX_TOKEN_REMOVED';

export const handleNavigationTo = (navigation: any, route: string) => {
  navigation.dispatch(
    CommonActions.reset({
      index: 0,
      routes: [{ name: route }],
    })
  );
};

export async function reverseGeocode(
  coordinate: [number, number],
): Promise<string> {
  try {
    const [lon, lat] = coordinate;
    const res = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${lon},${lat}.json?access_token=${MAPBOX_TOKEN}&limit=1`,
    );
    const data = await res.json();
    const feature = data.features?.[0];
    if (!feature) return `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
    return feature.place_name || feature.text || `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
  } catch {
    return `${coordinate[1].toFixed(4)}, ${coordinate[0].toFixed(4)}`;
  }
}
