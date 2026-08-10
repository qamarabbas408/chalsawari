import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { useSelector, useDispatch } from 'react-redux';
import GlobalFonts from '../styles/GlobalFonts';
import { toggleMapStyle } from '../features/preferences/preferencesSlice';
import { GOOGLE_MAP_STYLES } from '../utils/googleMaps';
import type { RootState } from '../store';

const ORANGE = '#e2984f';
const TEAL = '#5fa89c';
const WHITE = '#f7f3eb';
const BG = '#17130f';

export default function RideActiveScreen({ navigation, route }: any) {
  const { pickupCoord, destination, biker, fareAmount, routeGeometry } = route.params;
  const mapRef = useRef<MapView>(null);
  const dispatch = useDispatch();
  const mapStyle = useSelector((state: RootState) => state.preferences.mapStyle);
  const [driverCoord, setDriverCoord] = useState<[number, number]>([
    pickupCoord[0] + 0.003,
    pickupCoord[1] + 0.002,
  ]);

  // Simulate driver moving toward pickup
  useEffect(() => {
    const interval = setInterval(() => {
      setDriverCoord((prev) => [
        prev[0] + (pickupCoord[0] - prev[0]) * 0.08,
        prev[1] + (pickupCoord[1] - prev[1]) * 0.08,
      ]);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const destCoord = destination?.coordinate || pickupCoord;
    mapRef.current?.fitToCoordinates(
      [
        { latitude: pickupCoord[1], longitude: pickupCoord[0] },
        { latitude: destCoord[1], longitude: destCoord[0] },
      ],
      {
        edgePadding: { top: 160, bottom: 320, left: 60, right: 60 },
        animated: true,
      },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleZoomIn = useCallback(async () => {
    if (!mapRef.current) return;
    try {
      const camera = await mapRef.current.getCamera();
      const zoom = camera.zoom ?? 15;
      mapRef.current.animateCamera({ zoom: Math.min(zoom + 1, 20) }, { duration: 300 });
    } catch {}
  }, []);

  const handleZoomOut = useCallback(async () => {
    if (!mapRef.current) return;
    try {
      const camera = await mapRef.current.getCamera();
      const zoom = camera.zoom ?? 15;
      mapRef.current.animateCamera({ zoom: Math.max(zoom - 1, 2) }, { duration: 300 });
    } catch {}
  }, []);

  const handleEndRide = () => {
    navigation.reset({ index: 0, routes: [{ name: 'Explore' }] });
  };

  const routeLatLngs = routeGeometry
    ? routeGeometry.map(([lng, lat]: [number, number]) => ({ latitude: lat, longitude: lng }))
    : [];

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        mapType={mapStyle === 'terrain' ? 'terrain' : 'standard'}
        customMapStyle={mapStyle === 'terrain' ? undefined : GOOGLE_MAP_STYLES[mapStyle]}
        showsUserLocation
        showsMyLocationButton={false}
        initialRegion={{
          latitude: pickupCoord[1],
          longitude: pickupCoord[0],
          latitudeDelta: 0.1,
          longitudeDelta: 0.1,
        }}
        zoomEnabled
        scrollEnabled
        pitchEnabled={false}
        rotateEnabled={false}
      >
        {routeLatLngs.length > 0 && (
          <Polyline
            coordinates={routeLatLngs}
            strokeColor={ORANGE}
            strokeWidth={3}
          />
        )}

        <Marker coordinate={{ latitude: driverCoord[1], longitude: driverCoord[0] }}>
          <View style={styles.driverPin}>
            <Text style={styles.driverPinIcon}>🏍️</Text>
          </View>
        </Marker>

        <Marker coordinate={{ latitude: pickupCoord[1], longitude: pickupCoord[0] }}>
          <View style={styles.mapPin}>
            <View style={[styles.mapPinCircle, { backgroundColor: TEAL }]} />
          </View>
        </Marker>

        {destination && (
          <Marker coordinate={{ latitude: destination.coordinate[1], longitude: destination.coordinate[0] }}>
            <View style={styles.mapPin}>
              <View style={styles.mapPinCircle} />
            </View>
          </Marker>
        )}
      </MapView>

      {/* Zoom controls */}
      <View style={styles.zoomControls}>
        <TouchableOpacity style={styles.zoomBtn} activeOpacity={0.7} onPress={handleZoomIn}>
          <Text style={styles.zoomBtnText}>+</Text>
        </TouchableOpacity>
        <View style={styles.zoomDivider} />
        <TouchableOpacity style={styles.zoomBtn} activeOpacity={0.7} onPress={handleZoomOut}>
          <Text style={styles.zoomBtnText}>−</Text>
        </TouchableOpacity>
      </View>

      {/* Map style toggle */}
      <TouchableOpacity
        style={styles.mapStyleToggle}
        activeOpacity={0.7}
        onPress={() => dispatch(toggleMapStyle())}
      >
        <Text style={styles.mapStyleToggleText}>{mapStyle === 'light' ? '☀️' : mapStyle === 'dark' ? '🌙' : '🏔️'}</Text>
      </TouchableOpacity>

      {/* Driver info card */}
      <View style={styles.driverCard}>
        <View style={styles.driverCardLeft}>
          <View style={styles.driverAvatar}>
            <Text style={styles.driverAvatarIcon}>{biker.icon}</Text>
          </View>
          <View style={styles.driverInfo}>
            <Text style={styles.driverName}>{biker.name}</Text>
            <Text style={styles.driverRating}>⭐ {biker.rating}</Text>
          </View>
        </View>
        <View style={styles.driverCardRight}>
          <Text style={styles.driverFare}>PKR {fareAmount}</Text>
          <Text style={styles.driverEta}>{biker.eta}</Text>
        </View>
      </View>

      {/* Action buttons */}
      <View style={styles.actionBar}>
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.actionBtn} activeOpacity={0.8}>
            <Text style={styles.actionBtnIcon}>📞</Text>
            <Text style={styles.actionBtnLabel}>Call</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} activeOpacity={0.8}>
            <Text style={styles.actionBtnIcon}>💬</Text>
            <Text style={styles.actionBtnLabel}>Message</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, styles.actionBtnDanger]} activeOpacity={0.8} onPress={handleEndRide}>
            <Text style={[styles.actionBtnIcon, { color: '#ef4444' }]}>✕</Text>
            <Text style={[styles.actionBtnLabel, { color: '#ef4444' }]}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  driverPin: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: BG,
    borderWidth: 2,
    borderColor: ORANGE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverPinIcon: {
    fontSize: 20,
  },
  mapPin: {
    alignItems: 'center',
  },
  mapPinCircle: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 3,
    borderColor: WHITE,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 4 },
      android: { elevation: 4 },
    }),
  },
  zoomControls: {
    position: 'absolute',
    right: 16,
    top: Platform.OS === 'ios' ? 200 : 180,
    backgroundColor: 'rgba(23,15,13,0.85)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(247,243,235,0.1)',
    overflow: 'hidden',
    zIndex: 10,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 6 },
      android: { elevation: 6 },
    }),
  },
  zoomBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomBtnText: {
    fontSize: 22,
    color: WHITE,
    fontFamily: GlobalFonts.Inter.SemiBold,
    lineHeight: 24,
  },
  zoomDivider: {
    height: 1,
    backgroundColor: 'rgba(247,243,235,0.1)',
    marginHorizontal: 6,
  },
  mapStyleToggle: {
    position: 'absolute',
    right: 16,
    top: Platform.OS === 'ios' ? 150 : 130,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(23,15,13,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(247,243,235,0.1)',
    zIndex: 10,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 6 },
      android: { elevation: 6 },
    }),
  },
  mapStyleToggleText: {
    fontSize: 20,
  },
  driverCard: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: BG,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(247,243,235,0.1)',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 12 },
      android: { elevation: 8 },
    }),
  },
  driverCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  driverAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(247,243,235,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverAvatarIcon: {
    fontSize: 24,
  },
  driverInfo: {
    gap: 2,
  },
  driverName: {
    fontFamily: GlobalFonts.Inter.SemiBold,
    fontSize: 16,
    color: WHITE,
  },
  driverRating: {
    fontFamily: GlobalFonts.Inter.Medium,
    fontSize: 12,
    color: ORANGE,
  },
  driverCardRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  driverFare: {
    fontFamily: GlobalFonts.Montserrat.Bold,
    fontSize: 16,
    color: WHITE,
  },
  driverEta: {
    fontFamily: GlobalFonts.Inter.Regular,
    fontSize: 12,
    color: 'rgba(247,243,235,0.4)',
  },
  actionBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: BG,
    paddingVertical: 14,
    paddingHorizontal: 16,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    borderTopWidth: 1,
    borderColor: 'rgba(247,243,235,0.08)',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.4, shadowRadius: 12 },
      android: { elevation: 8 },
    }),
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'rgba(247,243,235,0.06)',
    borderRadius: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: 'rgba(247,243,235,0.08)',
  },
  actionBtnDanger: {
    borderColor: 'rgba(239,68,68,0.3)',
    backgroundColor: 'rgba(239,68,68,0.08)',
  },
  actionBtnIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  actionBtnLabel: {
    fontFamily: GlobalFonts.Inter.Medium,
    fontSize: 11,
    color: 'rgba(247,243,235,0.6)',
  },
});
