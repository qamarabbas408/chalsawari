import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Animated,
} from 'react-native';
import { MapView, Camera, UserLocation } from '@rnmapbox/maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSelector, useDispatch } from 'react-redux';
import GlobalFonts from '../styles/GlobalFonts';
import { toggleMapStyle } from '../features/preferences/preferencesSlice';
import type { RootState } from '../store';

const ORANGE = '#e2984f';
const TEAL = '#5fa89c';
const WHITE = '#f7f3eb';
const GILGIT_COORDS: [number, number] = [74.31245, 35.91869];

interface LocationPickerScreenProps {
  navigation: any;
  route: {
    params?: {
      mode?: 'pickup' | 'destination';
      initialCoordinate?: [number, number];
    };
  };
}

export default function LocationPickerScreen({ navigation, route }: LocationPickerScreenProps) {
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const mapStyle = useSelector((state: RootState) => state.preferences.mapStyle);
  const mapRef = useRef<MapView>(null);
  const cameraRef = useRef<Camera>(null);
  const [centerCoord, setCenterCoord] = useState<[number, number]>(
    route.params?.initialCoordinate || GILGIT_COORDS
  );
  const [isDragging, setIsDragging] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const bounceAnim = useRef(new Animated.Value(0)).current;
  const mode = route.params?.mode || 'destination';

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  useEffect(() => {
    const bounce = Animated.loop(
      Animated.sequence([
        Animated.timing(bounceAnim, {
          toValue: -8,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(bounceAnim, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
        }),
      ]),
    );
    bounce.start();
    return () => bounce.stop();
  }, [bounceAnim]);

  const handleMapRegionChange = async () => {
    if (!mapRef.current) return;
    try {
      const center = await mapRef.current.getCenter();
      if (center) {
        setCenterCoord(center as [number, number]);
      }
    } catch (e) {
      // silent
    }
  };

  const handleConfirm = () => {
    navigation.navigate({
      name: 'Explore',
      params: {
        selectedCoordinate: centerCoord,
        selectedLabel: `${centerCoord[1].toFixed(4)}, ${centerCoord[0].toFixed(4)}`,
        pickerMode: mode,
      },
      merge: true,
    });
  };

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

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        styleURL={mapStyle === 'satellite' ? 'mapbox://styles/mapbox/satellite-streets-v12' : 'mapbox://styles/mapbox/light-v11'}
        onMapIdle={handleMapRegionChange}
        onCameraChanged={() => setIsDragging(true)}
        onDidFinishLoadingMap={() => setIsDragging(false)}
        scaleBarEnabled={false}
        zoomEnabled
        scrollEnabled
        pitchEnabled
        rotateEnabled
      >
        <Camera
          ref={cameraRef}
          defaultSettings={{
            zoomLevel: 16,
            centerCoordinate: centerCoord,
          }}
        />
        <UserLocation visible />
      </MapView>

      {/* Center pin */}
      <View style={styles.pinContainer} pointerEvents="none">
        <Animated.View style={[styles.pinWrapper, { transform: [{ translateY: bounceAnim }] }]}>
          <View style={[styles.pin, { backgroundColor: mode === 'pickup' ? TEAL : ORANGE, shadowColor: mode === 'pickup' ? TEAL : ORANGE }]}>
            <View style={styles.pinDot} />
          </View>
          <View style={[styles.pinLine, { backgroundColor: mode === 'pickup' ? TEAL : ORANGE }]} />
          <View style={styles.pinShadow} />
        </Animated.View>
      </View>

      {/* Map style toggle */}
      <TouchableOpacity
        style={styles.mapStyleToggle}
        activeOpacity={0.7}
        onPress={() => dispatch(toggleMapStyle())}
      >
        <Text style={styles.mapStyleToggleText}>{mapStyle === 'light' ? '🛰️' : '🌍'}</Text>
      </TouchableOpacity>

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

      {/* Drag hint */}
      {isDragging && (
        <Animated.View style={[styles.dragHint, { opacity: fadeAnim }]}>
          <Text style={styles.dragHintText}>Move the map to position the pin</Text>
        </Animated.View>
      )}

      {/* Top bar */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity
          style={styles.backBtn}
          activeOpacity={0.7}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <View style={styles.topTitle}>
          <Text style={styles.topTitleText}>
            {mode === 'pickup' ? 'Set pickup location' : 'Set destination'}
          </Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      {/* Coordinates display */}
      <View style={styles.coordBadge}>
        <Text style={styles.coordText}>
          {centerCoord[1].toFixed(4)}, {centerCoord[0].toFixed(4)}
        </Text>
      </View>

      {/* Bottom confirm */}
      <Animated.View style={[styles.bottomBar, { paddingBottom: insets.bottom + 16 }, { opacity: fadeAnim }]}>
        <TouchableOpacity
          style={styles.confirmBtn}
          activeOpacity={0.85}
          onPress={handleConfirm}
        >
          <Text style={styles.confirmText}>
            Confirm {mode === 'pickup' ? 'Pickup' : 'Destination'}
          </Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  pinContainer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -20,
  },
  pinWrapper: {
    alignItems: 'center',
  },
  pin: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: ORANGE,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: WHITE,
    ...Platform.select({
      ios: {
        shadowColor: ORANGE,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 10,
      },
      android: {
        elevation: 10,
      },
    }),
  },
  pinDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: WHITE,
  },
  pinLine: {
    width: 2,
    height: 24,
    backgroundColor: ORANGE,
  },
  pinShadow: {
    width: 16,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(0,0,0,0.2)',
    marginTop: 3,
  },
  dragHint: {
    position: 'absolute',
    top: 110,
    alignSelf: 'center',
    backgroundColor: 'rgba(21,17,13,0.85)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  dragHintText: {
    fontFamily: GlobalFonts.Inter.Medium,
    fontSize: 13,
    color: 'rgba(247,243,235,0.8)',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    zIndex: 10,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(21,17,13,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(247,243,235,0.1)',
  },
  backArrow: {
    fontSize: 20,
    color: WHITE,
    fontFamily: GlobalFonts.Inter.SemiBold,
  },
  topTitle: {
    flex: 1,
    alignItems: 'center',
  },
  topTitleText: {
    fontFamily: GlobalFonts.Montserrat.SemiBold,
    fontSize: 16,
    color: WHITE,
  },
  coordBadge: {
    position: 'absolute',
    top: 155,
    alignSelf: 'center',
    backgroundColor: 'rgba(21,17,13,0.8)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(247,243,235,0.08)',
  },
  coordText: {
    fontFamily: GlobalFonts.Inter.Medium,
    fontSize: 12,
    color: 'rgba(247,243,235,0.6)',
  },
  mapStyleToggle: {
    position: 'absolute',
    right: 16,
    bottom: 230,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(21,17,13,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(247,243,235,0.1)',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  mapStyleToggleText: {
    fontSize: 20,
  },
  zoomControls: {
    position: 'absolute',
    right: 16,
    bottom: 116,
    backgroundColor: 'rgba(21,17,13,0.8)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(247,243,235,0.1)',
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
      },
      android: {
        elevation: 6,
      },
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
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 16,
    backgroundColor: '#17130f',
    borderTopWidth: 1,
    borderColor: 'rgba(247,243,235,0.06)',
  },
  confirmBtn: {
    backgroundColor: ORANGE,
    borderRadius: 14,
    paddingVertical: 17,
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: ORANGE,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 12,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  confirmText: {
    fontFamily: GlobalFonts.Montserrat.Bold,
    fontSize: 16,
    color: WHITE,
    letterSpacing: 0.3,
  },
}); 