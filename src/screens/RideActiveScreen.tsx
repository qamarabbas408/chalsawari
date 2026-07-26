import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { MapView, Camera, PointAnnotation, UserLocation, ShapeSource, LineLayer } from '@rnmapbox/maps';
import { useSelector, useDispatch } from 'react-redux';
import GlobalFonts from '../styles/GlobalFonts';
import { toggleMapStyle } from '../features/preferences/preferencesSlice';
import type { RootState } from '../store';

const ORANGE = '#e2984f';
const TEAL = '#5fa89c';
const WHITE = '#f7f3eb';
const BG = '#17130f';

export default function RideActiveScreen({ navigation, route }: any) {
  const { pickupCoord, destination, biker, fareAmount, routeGeometry } = route.params;
  const mapRef = useRef<MapView>(null);
  const cameraRef = useRef<any>(null);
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
    cameraRef.current?.setCamera({
      bounds: {
        ne: [
          Math.max(pickupCoord[0], destCoord[0]) + 0.015,
          Math.max(pickupCoord[1], destCoord[1]) + 0.01,
        ],
        sw: [
          Math.min(pickupCoord[0], destCoord[0]) - 0.015,
          Math.min(pickupCoord[1], destCoord[1]) - 0.01,
        ],
        paddingTop: 160,
        paddingBottom: 320,
        paddingLeft: 60,
        paddingRight: 60,
      },
      animationDuration: 1000,
    });
  }, []);

  const handleZoomIn = useCallback(async () => {
    if (!mapRef.current) return;
    try {
      const zoom = await mapRef.current.getZoom();
      cameraRef.current?.setCamera({ zoomLevel: Math.min(zoom + 1, 20), animationDuration: 300 });
    } catch {}
  }, []);

  const handleZoomOut = useCallback(async () => {
    if (!mapRef.current) return;
    try {
      const zoom = await mapRef.current.getZoom();
      cameraRef.current?.setCamera({ zoomLevel: Math.max(zoom - 1, 2), animationDuration: 300 });
    } catch {}
  }, []);

  const handleEndRide = () => {
    navigation.reset({ index: 0, routes: [{ name: 'Explore' }] });
  };

  const routeGeoJSON = routeGeometry
    ? {
        type: 'FeatureCollection' as const,
        features: [
          {
            type: 'Feature' as const,
            properties: {},
            geometry: {
              type: 'LineString' as const,
              coordinates: routeGeometry,
            },
          },
        ],
      }
    : null;

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        styleURL={mapStyle === 'light' ? 'mapbox://styles/mapbox/light-v11' : mapStyle === 'dark' ? 'mapbox://styles/mapbox/dark-v11' : 'mapbox://styles/mapbox/satellite-streets-v12'}
        scaleBarEnabled={false}
        zoomEnabled
        scrollEnabled
        pitchEnabled={false}
        rotateEnabled={false}
      >
        <Camera ref={cameraRef} defaultSettings={{ zoomLevel: 15, centerCoordinate: pickupCoord }} />
        <UserLocation visible />

        {routeGeoJSON && (
          <ShapeSource id="route-line" shape={routeGeoJSON}>
            <LineLayer id="route-line" style={{ lineColor: ORANGE, lineWidth: 3, lineCap: 'round', lineJoin: 'round' }} />
          </ShapeSource>
        )}

        <PointAnnotation id="driver-marker" coordinate={driverCoord}>
          <View style={styles.driverPin}>
            <Text style={styles.driverPinIcon}>🏍️</Text>
          </View>
        </PointAnnotation>

        <PointAnnotation id="pickup-marker" coordinate={pickupCoord}>
          <View style={styles.mapPin}>
            <View style={[styles.mapPinCircle, { backgroundColor: TEAL }]} />
          </View>
        </PointAnnotation>

        {destination && (
          <PointAnnotation id="dest-marker" coordinate={destination.coordinate}>
            <View style={styles.mapPin}>
              <View style={styles.mapPinCircle} />
            </View>
          </PointAnnotation>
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
        <Text style={styles.mapStyleToggleText}>{mapStyle === 'light' ? '☀️' : mapStyle === 'dark' ? '🌙' : '🛰️'}</Text>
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
