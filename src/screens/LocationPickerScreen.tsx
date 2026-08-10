import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Animated,
  FlatList,
} from 'react-native';
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSelector, useDispatch } from 'react-redux';
import GlobalFonts from '../styles/GlobalFonts';
import { toggleMapStyle } from '../features/preferences/preferencesSlice';
import { GOOGLE_MAP_STYLES } from '../utils/googleMaps';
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
  const [centerCoord, setCenterCoord] = useState<[number, number]>(
    route.params?.initialCoordinate || GILGIT_COORDS
  );
  const [isDragging, setIsDragging] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const bounceAnim = useRef(new Animated.Value(0)).current;
  const mode = route.params?.mode || 'destination';
  const [activeTab, setActiveTab] = useState<'map' | 'recent'>('map');

  const RECENT_PLACES = [
    { icon: '🏠', label: 'Home', address: 'City Area, Gilgit', coordinate: [74.3386, 35.9225] as [number, number] },
    { icon: '💼', label: 'Work', address: 'Main Bazaar, Gilgit', coordinate: [74.2962, 35.8820] as [number, number] },
    { icon: '🏔️', label: 'Naltar Valley', address: 'Naltar, Gilgit-Baltistan', coordinate: [74.1750, 36.0530] as [number, number] },
    { icon: '✈️', label: 'Gilgit Airport', address: 'Airport Road, Gilgit', coordinate: [74.4010, 35.9188] as [number, number] },
    { icon: '🏥', label: 'DHQ Hospital', address: 'Hospital Road, Gilgit', coordinate: [74.3150, 35.9120] as [number, number] },
  ];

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

  const handleMapRegionChange = useCallback((region: { latitude: number; longitude: number }) => {
    if (region && typeof region.latitude === 'number' && typeof region.longitude === 'number') {
      setCenterCoord([region.longitude, region.latitude]);
    }
  }, []);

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

  const handleRecentSelect = (place: { label: string; address: string; coordinate: [number, number] }) => {
    navigation.navigate({
      name: 'Explore',
      params: {
        selectedCoordinate: place.coordinate,
        selectedLabel: place.label,
        pickerMode: mode,
      },
      merge: true,
    });
  };

  const handleZoomIn = useCallback(async () => {
    if (!mapRef.current) return;
    try {
      const camera = await mapRef.current.getCamera();
      const zoom = camera.zoom ?? 16;
      mapRef.current.animateCamera({ zoom: Math.min(zoom + 1, 20) }, { duration: 300 });
    } catch {}
  }, []);

  const handleZoomOut = useCallback(async () => {
    if (!mapRef.current) return;
    try {
      const camera = await mapRef.current.getCamera();
      const zoom = camera.zoom ?? 16;
      mapRef.current.animateCamera({ zoom: Math.max(zoom - 1, 2) }, { duration: 300 });
    } catch {}
  }, []);

  return (
    <View style={styles.container}>
      {/* Map — always rendered behind content */}
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        mapType={mapStyle === 'terrain' ? 'terrain' : 'standard'}
        customMapStyle={mapStyle === 'terrain' ? undefined : GOOGLE_MAP_STYLES[mapStyle]}
        showsUserLocation
        showsMyLocationButton={false}
        initialRegion={{
          latitude: centerCoord[1],
          longitude: centerCoord[0],
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
        onRegionChangeComplete={handleMapRegionChange}
        onPanDrag={() => setIsDragging(true)}
        onMapReady={() => setIsDragging(false)}
        zoomEnabled
        scrollEnabled
        pitchEnabled
        rotateEnabled
      />

      {/* Center pin — only show on Map tab */}
      {activeTab === 'map' && (
        <View style={styles.pinContainer} pointerEvents="none">
          <Animated.View style={[styles.pinWrapper, { transform: [{ translateY: bounceAnim }] }]}>
            <View style={[styles.pin, { backgroundColor: mode === 'pickup' ? TEAL : ORANGE, shadowColor: mode === 'pickup' ? TEAL : ORANGE }]}>
              <View style={styles.pinDot} />
            </View>
            <View style={[styles.pinLine, { backgroundColor: mode === 'pickup' ? TEAL : ORANGE }]} />
            <View style={styles.pinShadow} />
          </Animated.View>
        </View>
      )}

      {/* Map style toggle — only show on Map tab */}
      {activeTab === 'map' && (
        <TouchableOpacity
          style={styles.mapStyleToggle}
          activeOpacity={0.7}
          onPress={() => dispatch(toggleMapStyle())}
        >
          <Text style={styles.mapStyleToggleText}>{mapStyle === 'light' ? '☀️' : mapStyle === 'dark' ? '🌙' : '🏔️'}</Text>
        </TouchableOpacity>
      )}

      {/* Zoom controls — only show on Map tab */}
      {activeTab === 'map' && (
        <View style={styles.zoomControls}>
          <TouchableOpacity style={styles.zoomBtn} activeOpacity={0.7} onPress={handleZoomIn}>
            <Text style={styles.zoomBtnText}>+</Text>
          </TouchableOpacity>
          <View style={styles.zoomDivider} />
          <TouchableOpacity style={styles.zoomBtn} activeOpacity={0.7} onPress={handleZoomOut}>
            <Text style={styles.zoomBtnText}>−</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Drag hint */}
      {isDragging && activeTab === 'map' && (
        <Animated.View style={[styles.dragHint, { top: insets.top + 132 }, { opacity: fadeAnim }]}>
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

      {/* Tab bar */}
      <View style={[styles.tabBar, { top: insets.top + 80 }]}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'map' && styles.tabActive]}
          activeOpacity={0.8}
          onPress={() => setActiveTab('map')}
        >
          <Text style={[styles.tabText, activeTab === 'map' && styles.tabTextActive]}>Map</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'recent' && styles.tabActive]}
          activeOpacity={0.8}
          onPress={() => setActiveTab('recent')}
        >
          <Text style={[styles.tabText, activeTab === 'recent' && styles.tabTextActive]}>Recent</Text>
        </TouchableOpacity>
      </View>

      {/* Recent places list */}
      {activeTab === 'recent' && (
        <>
          <View style={styles.recentOverlay} />
          <FlatList
            data={RECENT_PLACES}
            keyExtractor={(item) => item.label}
            contentContainerStyle={[styles.recentList, { paddingTop: insets.top + 140, paddingBottom: 120 }]}
            renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.recentItem}
              activeOpacity={0.8}
              onPress={() => handleRecentSelect(item)}
            >
              <View style={styles.recentIconCircle}>
                <Text style={styles.recentIcon}>{item.icon}</Text>
              </View>
              <View style={styles.recentInfo}>
                <Text style={styles.recentLabel}>{item.label}</Text>
                <Text style={styles.recentAddress}>{item.address}</Text>
              </View>
              <Text style={styles.recentArrow}>›</Text>
            </TouchableOpacity>
          )}
        />
        </>
      )}

      {/* Bottom confirm */}
      <Animated.View style={[styles.bottomBar, { paddingBottom: insets.bottom + 16 }, { opacity: fadeAnim }]}>
        <TouchableOpacity
          style={styles.confirmBtn}
          activeOpacity={0.85}
          onPress={activeTab === 'map' ? handleConfirm : undefined}
        >
          <Text style={styles.confirmText}>
            {activeTab === 'map'
              ? `Confirm ${mode === 'pickup' ? 'Pickup' : 'Destination'}`
              : 'Select a place above'}
          </Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#17130f',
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
    paddingBottom: 12,
    backgroundColor: '#17130f',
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
  // Tab bar
  tabBar: {
    position: 'absolute',
    left: 20,
    right: 20,
    flexDirection: 'row',
    backgroundColor: '#17130f',
    borderRadius: 14,
    padding: 3,
    borderWidth: 1,
    borderColor: 'rgba(247,243,235,0.08)',
    zIndex: 10,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 11,
  },
  tabActive: {
    backgroundColor: 'rgba(226,152,79,0.2)',
  },
  tabText: {
    fontFamily: GlobalFonts.Inter.Medium,
    fontSize: 13,
    color: 'rgba(247,243,235,0.4)',
  },
  tabTextActive: {
    color: ORANGE,
    fontFamily: GlobalFonts.Inter.SemiBold,
  },
  // Recent list
  recentOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#17130f',
    zIndex: 0,
  },
  recentList: {
    paddingHorizontal: 20,
  },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(247,243,235,0.05)',
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
  },
  recentIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(95,168,156,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentIcon: {
    fontSize: 18,
  },
  recentInfo: {
    flex: 1,
    marginLeft: 12,
  },
  recentLabel: {
    fontFamily: GlobalFonts.Inter.SemiBold,
    fontSize: 15,
    color: WHITE,
    marginBottom: 2,
  },
  recentAddress: {
    fontFamily: GlobalFonts.Inter.Regular,
    fontSize: 12,
    color: 'rgba(247,243,235,0.4)',
  },
  recentArrow: {
    fontSize: 18,
    color: 'rgba(247,243,235,0.2)',
    marginLeft: 8,
  },
}); 