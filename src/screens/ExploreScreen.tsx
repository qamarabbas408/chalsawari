import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Animated,
} from 'react-native';
import BottomSheet, { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { MapView, Camera, UserLocation, ShapeSource, LineLayer, PointAnnotation } from '@rnmapbox/maps';
import { useSelector, useDispatch } from 'react-redux';
import GlobalFonts from '../styles/GlobalFonts';
import Sidebar from '../components/Sidebar';
import { reverseGeocode, isInServiceArea } from '../utils/AppUtils';
import { toggleMapStyle } from '../features/preferences/preferencesSlice';
import type { RootState } from '../store';
import { MAPBOX_ACCESS_TOKEN } from '../config/tokens';
import Geolocation from '@react-native-community/geolocation';


const ORANGE = '#e2984f'; // copper — destination, primary CTA
const TEAL = '#5fa89c'; // sage-teal — pickup, secondary accent
const WHITE = '#f7f3eb'; // warm off-white text
const BG = '#17130f'; // near-black warm charcoal (matches map loading / sheet base)
const GILGIT_COORDS: [number, number] = [74.31245, 35.91869];

const COLLAPSED_HEIGHT = 280;

// Persist pickup across remounts (React Navigation may remount ExploreScreen)
let _persistedPickupCoord: [number, number] = GILGIT_COORDS;
let _persistedPickupLabel: string = 'Set your pickup location';
let _persistedPickupConfirmed = false;
let _persistedDestination: { name: string; address: string; coordinate: [number, number]; icon: string } | null = null;
let _initialFitDone = false;
let _prevDestinationKey: string | null = null;
let _prevPickupKey: string | null = null;
let _gpsInitialized = false;

const SAVED_PLACES = [
  { icon: '🏠', label: 'Home', address: 'City Area, Gilgit', coordinate: [74.3386, 35.9225] as [number, number] },
  { icon: '💼', label: 'Work', address: 'Main Bazaar, Gilgit', coordinate: [74.2962, 35.8820] as [number, number] },
];

const RECENT_DESTINATIONS = [
  { icon: '🏔️', label: 'Naltar Valley', address: 'Naltar, Gilgit-Baltistan', coordinate: [74.1750, 36.0530] as [number, number] },
  { icon: '✈️', label: 'Gilgit Airport', address: 'Airport Road, Gilgit', coordinate: [74.4010, 35.9188] as [number, number] },
  { icon: '🏥', label: 'DHQ Hospital', address: 'Hospital Road, Gilgit', coordinate: [74.3150, 35.9120] as [number, number] },
];

function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

function formatDuration(seconds: number): string {
  const mins = Math.round(seconds / 60);
  if (mins < 1) return '1 min';
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  const remainMins = mins % 60;
  return remainMins > 0 ? `${hrs}h ${remainMins}m` : `${hrs}h`;
}

interface ExploreScreenProps {
  navigation: any;
  route?: any;
}

export default function ExploreScreen({ navigation, route }: ExploreScreenProps) {
  const dispatch = useDispatch();
  const mapStyle = useSelector((state: RootState) => state.preferences.mapStyle);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [pickupCoord, setPickupCoord] = useState<[number, number]>(_persistedPickupCoord);
  const [pickupLabel, setPickupLabel] = useState(_persistedPickupLabel);
  const [pickupConfirmed, setPickupConfirmed] = useState(_persistedPickupConfirmed);
  const [destination, setDestination] = useState<{ name: string; address: string; coordinate: [number, number]; icon: string } | null>(_persistedDestination);
  const [fareAmount, setFareAmount] = useState('100');
  const [routeInfo, setRouteInfo] = useState<{ distance: number; duration: number } | null>(null);
  const [routeGeometry, setRouteGeometry] = useState<[number, number][] | null>(null);
  const routeFade = useRef(new Animated.Value(0)).current;
  const mapRef = useRef<MapView>(null);
  const cameraRef = useRef<any>(null);
  const bottomSheetRef = useRef<BottomSheet>(null);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [mapLoading, setMapLoading] = useState(true);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseRef = useRef<Animated.CompositeAnimation | null>(null);
  const pullUpAnim = useRef(new Animated.Value(0)).current;
  const pullUpBounce = useRef(new Animated.Value(0)).current;
  const pullUpRef = useRef<Animated.CompositeAnimation | null>(null);

  const startPulse = useCallback(() => {
    pulseRef.current?.stop();
    pulseRef.current = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 0.3, duration: 1000, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
      ]),
    );
    pulseRef.current.start();
  }, [pulseAnim]);

  const stopPulse = useCallback(() => {
    pulseRef.current?.stop();
    pulseRef.current = null;
  }, []);

  // Start pulse on mount, stop when pickup is confirmed
  useEffect(() => {
    if (!pickupConfirmed) startPulse();
    else stopPulse();
  }, [pickupConfirmed, startPulse, stopPulse]);

  // Pull-up hint animation — runs when destination is set and sheet is collapsed
  useEffect(() => {
    if (destination && !sheetExpanded) {
      Animated.timing(pullUpAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();
      pullUpRef.current = Animated.loop(
        Animated.sequence([
          Animated.timing(pullUpBounce, { toValue: 1, duration: 700, useNativeDriver: true }),
          Animated.timing(pullUpBounce, { toValue: 0, duration: 700, useNativeDriver: true }),
        ]),
      );
      pullUpRef.current.start();
    } else {
      pullUpRef.current?.stop();
      pullUpAnim.setValue(0);
      pullUpBounce.setValue(0);
    }
    return () => pullUpRef.current?.stop();
  }, [destination, sheetExpanded, pullUpAnim, pullUpBounce]);

  const handleMapLoaded = useCallback(() => {
    setMapLoading(false);
    cameraRef.current?.setCamera({
      zoomLevel: 16,
      animationDuration: 800,
    });
  }, []);

  const snapPoints = useMemo(() => [COLLAPSED_HEIGHT, '75%'], []);

  const handleSheetChange = useCallback((index: number) => {
    console.log('[Sheet] onChange index:', index, index === 0 ? 'collapsed' : 'expanded');
    setSheetExpanded(index !== 0);
  }, []);

  // Get current device location on mount (one-time, not continuous)
  useEffect(() => {
    if (_gpsInitialized) return;
    _gpsInitialized = true;
    Geolocation.getCurrentPosition(
      (pos: any) => {
        const coord: [number, number] = [pos.coords.longitude, pos.coords.latitude];
        setPickupCoord(coord);
        reverseGeocode(coord).then(setPickupLabel);
      },
      (err: any) => {
        setPickupCoord(GILGIT_COORDS);
        setPickupLabel('Gilgit (approx.)');
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
    );
  }, []);

  // Handle pickup/destination updates from LocationPicker
  useEffect(() => {
    if (route?.params?.selectedCoordinate && route?.params?.pickerMode === 'pickup') {
      const coord = route.params.selectedCoordinate as [number, number];
      setPickupCoord(coord);
      setPickupConfirmed(true);
      _persistedPickupConfirmed = true;
      reverseGeocode(coord).then(setPickupLabel);
    } else if (route?.params?.selectedCoordinate && route?.params?.pickerMode === 'destination') {
      const coord = route.params.selectedCoordinate as [number, number];
      setDestination({
        name: `${coord[1].toFixed(4)}, ${coord[0].toFixed(4)}`,
        address: `${coord[1].toFixed(4)}, ${coord[0].toFixed(4)}`,
        coordinate: coord,
        icon: '📍',
      });
      reverseGeocode(coord).then((name) => {
        setDestination((prev) => prev ? {
          ...prev,
          name,
          address: name,
        } : null);
      });
    }
  }, [route?.params?.selectedCoordinate, route?.params?.pickerMode, route?.params?.selectedLabel]);

  // Keep pickup label in sync whenever pickupCoord changes
  useEffect(() => {
    _persistedPickupCoord = pickupCoord;
    if (!pickupConfirmed) return;
    const coordsLabel = `${pickupCoord[1].toFixed(4)}, ${pickupCoord[0].toFixed(4)}`;
    if (!pickupLabel.startsWith('Set')) setPickupLabel(coordsLabel);
    const timer = setTimeout(() => {
      reverseGeocode(pickupCoord).then((name) => {
        _persistedPickupLabel = name;
        setPickupLabel(name);
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [pickupCoord, pickupConfirmed]);

  // Move camera to pickup when no destination is set
  useEffect(() => {
    if (!destination) {
      cameraRef.current?.setCamera({
        centerCoordinate: pickupCoord,
        zoomLevel: 16,
        animationDuration: 500,
      });
    }
  }, [pickupCoord, destination]);

  // Persist destination across remounts
  useEffect(() => {
    _persistedDestination = destination;
  }, [destination]);

  // Fit camera to show both pickup and destination when either changes
  useEffect(() => {
    if (destination) {
      const destKey = `${destination.coordinate[0]},${destination.coordinate[1]}`;
      const pickupKey = `${pickupCoord[0]},${pickupCoord[1]}`;
      if (destKey !== _prevDestinationKey || pickupKey !== _prevPickupKey) {
        _prevDestinationKey = destKey;
        _prevPickupKey = pickupKey;
        _initialFitDone = false;
      }
      if (!_initialFitDone) {
        _initialFitDone = true;
        Animated.timing(routeFade, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }).start();
        const ne: [number, number] = [
          Math.max(pickupCoord[0], destination.coordinate[0]) + 0.025,
          Math.max(pickupCoord[1], destination.coordinate[1]) + 0.015,
        ];
        const sw: [number, number] = [
          Math.min(pickupCoord[0], destination.coordinate[0]) - 0.025,
          Math.min(pickupCoord[1], destination.coordinate[1]) - 0.015,
        ];
        cameraRef.current?.setCamera({
          bounds: { ne, sw, paddingTop: 130, paddingRight: 80, paddingBottom: COLLAPSED_HEIGHT + 50, paddingLeft: 80 },
          animationDuration: 1000,
        });
      }
    } else {
      _initialFitDone = false;
      _prevDestinationKey = null;
      _prevPickupKey = null;
      Animated.timing(routeFade, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [destination, pickupCoord]);

  // Fetch driving route when pickup or destination changes
  useEffect(() => {
    console.log('[Route] useEffect — pickup:', pickupCoord, 'destination:', destination?.coordinate);
    if (!destination) {
      setRouteInfo(null);
      setRouteGeometry(null);
      return;
    }
    const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${pickupCoord[0]},${pickupCoord[1]};${destination.coordinate[0]},${destination.coordinate[1]}?access_token=${MAPBOX_ACCESS_TOKEN}&geometries=geojson&overview=full`;
    console.log('[Route] URL:', url);
    fetch(url)
      .then(res => {
        if (!res.ok) {
          console.log('[Route] API error:', res.status, res.statusText);
          return null;
        }
        return res.json();
      })
      .then(data => {
        if (!data) { setRouteInfo(null); setRouteGeometry(null); return; }
        if (data.code !== 'Ok') { console.log('[Route] API code:', data.code, data.message); setRouteInfo(null); setRouteGeometry(null); return; }
        const route = data.routes?.[0];
        if (route) {
          setRouteInfo({ distance: route.distance, duration: route.duration });
          if (route.geometry?.coordinates) {
            setRouteGeometry(route.geometry.coordinates);
            console.log('[Route] drawn —', route.geometry.coordinates.length, 'points');
          } else {
            console.log('[Route] no geometry coordinates');
          }
        } else {
          console.log('[Route] no routes in response');
          setRouteInfo(null);
          setRouteGeometry(null);
        }
      })
      .catch((err) => {
        console.log('[Route] fetch error:', err);
        setRouteInfo(null);
        setRouteGeometry(null);
      });
  }, [pickupCoord, destination]);

  const handleSelectPlace = useCallback((place: { label: string; address: string; coordinate: [number, number]; icon: string }) => {
    setDestination({
      name: place.label,
      address: place.address,
      coordinate: place.coordinate,
      icon: place.icon,
    });
  }, []);

  const handleClearDestination = useCallback(() => {
    setDestination(null);
    setRouteInfo(null);
  }, []);

  const handleClearPickup = useCallback(() => {
    setPickupConfirmed(false);
    _persistedPickupConfirmed = false;
    Geolocation.getCurrentPosition(
      (pos: any) => {
        const coord: [number, number] = [pos.coords.longitude, pos.coords.latitude];
        _persistedPickupCoord = coord;
        _persistedPickupLabel = 'Set your pickup location';
        setPickupCoord(coord);
        setPickupLabel('Set your pickup location');
      },
      () => {
        _persistedPickupCoord = GILGIT_COORDS;
        _persistedPickupLabel = 'Set your pickup location';
        setPickupCoord(GILGIT_COORDS);
        setPickupLabel('Set your pickup location');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 },
    );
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

  const pickupBlocked = !isInServiceArea(pickupCoord);
  const destBlocked = destination ? !isInServiceArea(destination.coordinate) : false;
  const blocked = pickupBlocked || destBlocked;

  // Expand sheet when blocked so the warning card is visible
  useEffect(() => {
    if (blocked) {
      bottomSheetRef.current?.snapToIndex(1);
    }
  }, [blocked]);

  const routeGeoJSON = destination && routeGeometry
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
        pitchEnabled
        rotateEnabled
        onDidFinishLoadingMap={handleMapLoaded}
      >
      <Camera
        ref={cameraRef}
        defaultSettings={{
          zoomLevel: 11,
          centerCoordinate: pickupCoord,
        }}
      />
        <UserLocation visible />

        {destination && routeGeoJSON && (
          <ShapeSource id="route-source" shape={routeGeoJSON}>
            <LineLayer
              id="route-line"
              style={{
                lineColor: ORANGE,
                lineWidth: 4,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
          </ShapeSource>
        )}

        {/* Pickup marker — shown when user has explicitly confirmed a pickup location */}
        {pickupConfirmed && (
          <PointAnnotation id="pickup-marker" coordinate={pickupCoord}>
            <View style={styles.mapPin}>
              <View style={[styles.mapPinCircle, { backgroundColor: TEAL }]}>
                <View style={styles.mapPinDot} />
              </View>
              <View style={[styles.mapPinLine, { backgroundColor: TEAL }]} />
              <View style={styles.mapPinShadow} />
            </View>
          </PointAnnotation>
        )}

        {/* Destination marker — shown only when a destination is set */}
        {destination && (
          <PointAnnotation id="dest-marker" coordinate={destination.coordinate}>
            <View style={styles.mapPin}>
              <View style={styles.mapPinCircle}>
                <View style={styles.mapPinDot} />
              </View>
              <View style={styles.mapPinLine} />
              <View style={styles.mapPinShadow} />
            </View>
          </PointAnnotation>
        )}
      </MapView>

      {/* Loading overlay */}
      {mapLoading && <View style={styles.mapLoadingOverlay} />}

      {/* Top bar */}
      <View style={styles.topBar}>
        <View style={styles.topBarLeft}>
          <TouchableOpacity
            style={styles.profileBtn}
            activeOpacity={0.7}
            onPress={() => setSidebarVisible(true)}
          >
            <Text style={styles.profileInitial}>Q</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={styles.topBarRight} activeOpacity={0.7}>
          <Text style={styles.topBarIcon}>🔔</Text>
        </TouchableOpacity>
      </View>

      {/* Map style toggle */}
      <TouchableOpacity
        style={[styles.mapStyleToggle, sheetExpanded && { opacity: 0 }]}
        activeOpacity={0.7}
        onPress={() => dispatch(toggleMapStyle())}
      >
        <Text style={styles.mapStyleToggleText}>{mapStyle === 'light' ? '☀️' : mapStyle === 'dark' ? '🌙' : '🛰️'}</Text>
      </TouchableOpacity>

      {/* Zoom controls */}
      <View style={[styles.zoomControls, sheetExpanded && { opacity: 0 }]}>
        <TouchableOpacity style={styles.zoomBtn} activeOpacity={0.7} onPress={handleZoomIn}>
          <Text style={styles.zoomBtnText}>+</Text>
        </TouchableOpacity>
        <View style={styles.zoomDivider} />
        <TouchableOpacity style={styles.zoomBtn} activeOpacity={0.7} onPress={handleZoomOut}>
          <Text style={styles.zoomBtnText}>−</Text>
        </TouchableOpacity>
      </View>

      {/* Draggable bottom sheet */}
      <BottomSheet
        ref={bottomSheetRef}
        index={0}
        snapPoints={snapPoints}
        onChange={handleSheetChange}
        backgroundStyle={styles.bottomSheet}
        handleIndicatorStyle={styles.sheetHandle}
        enablePanDownToClose={false}

      >
        {/* Pull-up hint — visible in collapsed state */}
        {destination && !blocked && (
          <Animated.View style={[styles.pullUpHint, { opacity: sheetExpanded ? 1 : pullUpAnim, transform: [{ translateY: pullUpBounce.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) }] }]}>
            <Text style={styles.pullUpChevron}>{sheetExpanded ? '⌄' : '⌃'}</Text>
            <Text style={styles.pullUpText}>{sheetExpanded ? 'Pull down to see map' : 'Pull up to continue'}</Text>
          </Animated.View>
        )}

        {/* Pickup / Destination input block */}
        <Animated.View style={[styles.inputBlock, !pickupConfirmed && !pickupBlocked && { borderColor: pulseAnim.interpolate({ inputRange: [0.3, 1], outputRange: ['rgba(95,168,156,0.2)', 'rgba(95,168,156,0.6)'] }) }]}>
          {/* Pickup input — tap to change pickup */}
          <TouchableOpacity
            style={[styles.inputRow, blocked && styles.inputDisabled]}
            activeOpacity={blocked ? 1 : 0.85}
            disabled={blocked}
            onPress={() => { stopPulse(); navigation.navigate('LocationPicker', { mode: 'pickup', initialCoordinate: pickupCoord }); }}
          >
            <View style={styles.inputDotCol}>
              {pickupBlocked ? (
                <View style={styles.pickupDotBlocked} />
              ) : (
                <Animated.View style={[styles.pickupDot, !pickupConfirmed && { opacity: pulseAnim }]} />
              )}
            </View>
            <View style={styles.inputField}>
              <Text style={[styles.inputLabel, pickupBlocked && styles.inputLabelWarning]}>
                {pickupBlocked ? 'OUTSIDE SERVICE AREA' : pickupConfirmed ? 'Pickup' : 'Set pickup'}
              </Text>
              {pickupConfirmed ? (
                <View style={styles.destValueRow}>
                  <Text style={[styles.inputValue, pickupBlocked && styles.inputValueWarning]} numberOfLines={1}>{pickupLabel}</Text>
                  <TouchableOpacity onPress={handleClearPickup} activeOpacity={0.7}>
                    <Text style={styles.clearBtn}>✕</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <Text style={styles.inputPlaceholder}>Tap to set your pickup location</Text>
              )}
            </View>
            <Text style={styles.inputChevron}>›</Text>
          </TouchableOpacity>

          {/* Dotted connector line */}
          <View style={styles.dottedCol}>
            <View style={styles.dottedLine} />
          </View>

          {/* Destination input */}
          <TouchableOpacity
            style={[styles.inputRow, blocked && styles.inputDisabled]}
            activeOpacity={blocked ? 1 : 0.85}
            disabled={blocked}
            onPress={() => { stopPulse(); navigation.navigate('LocationPicker', { mode: 'destination', initialCoordinate: destination ? destination.coordinate : pickupCoord }); }}
          >
            <View style={styles.inputDotCol}>
              <View style={styles.destDot} />
            </View>
            <View style={styles.inputField}>
              <Text style={styles.inputLabel}>Destination</Text>
              {destination ? (
                <View style={styles.destValueRow}>
                  <Text style={styles.inputValue} numberOfLines={1}>{destination.name}</Text>
                  <TouchableOpacity onPress={handleClearDestination} activeOpacity={0.7}>
                    <Text style={styles.clearBtn}>✕</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <Text style={styles.inputPlaceholder}>Where are you going?</Text>
              )}
            </View>
          </TouchableOpacity>
        </Animated.View>

        <BottomSheetScrollView
          showsVerticalScrollIndicator={false}
          bounces={false}
          contentContainerStyle={styles.sheetScrollContent}
        >
          {/* Blocked mode: out-of-area warning */}
          {blocked && (
            <View style={styles.blockedCard}>
              <View style={styles.blockedIconWrap}>
                <Text style={styles.blockedIcon}>📍</Text>
              </View>
              <Text style={styles.blockedTitle}>Outside Service Area</Text>
              <Text style={styles.blockedMessage}>
                {pickupBlocked && destBlocked
                  ? 'Both your pickup and destination are beyond our 10km Gilgit service area.'
                  : pickupBlocked
                    ? 'Your pickup location is beyond our 10km Gilgit service area.'
                    : 'Your destination is beyond our 10km Gilgit service area.'}
              </Text>
              {pickupBlocked ? (
                <TouchableOpacity
                  style={styles.blockedBtn}
                  activeOpacity={0.85}
                  onPress={() => {
                    setPickupCoord(GILGIT_COORDS);
                    setPickupLabel('Gilgit (approx.)');
                  }}
                >
                  <Text style={styles.blockedBtnText}>Set Pickup to Gilgit</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.blockedBtn}
                  activeOpacity={0.85}
                  onPress={handleClearDestination}
                >
                  <Text style={styles.blockedBtnText}>Change Destination</Text>
                </TouchableOpacity>
              )}
              <Text style={styles.blockedSecondary}>or choose a different location above</Text>
            </View>
          )}

          {/* Default mode: quick actions + places */}
          {!blocked && !destination && (
            <>
              <View style={styles.quickRow}>
                <TouchableOpacity style={styles.quickBtn} activeOpacity={0.8}>
                  <View style={[styles.quickIconBg, { backgroundColor: 'rgba(95,168,156,0.2)' }]}>
                    <Text style={styles.quickIcon}>🕐</Text>
                  </View>
                  <Text style={styles.quickLabel}>Schedule{'\n'}a ride</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.quickBtn} activeOpacity={0.8}>
                  <View style={[styles.quickIconBg, { backgroundColor: 'rgba(196,120,90,0.15)' }]}>
                    <Text style={styles.quickIcon}>🔄</Text>
                  </View>
                  <Text style={styles.quickLabel}>Repeat{'\n'}last ride</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.quickBtn} activeOpacity={0.8}>
                  <View style={[styles.quickIconBg, { backgroundColor: 'rgba(226,152,79,0.15)' }]}>
                    <Text style={styles.quickIcon}>📍</Text>
                  </View>
                  <Text style={styles.quickLabel}>Set pickup{'\n'}on map</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.sectionTitle}>Saved places</Text>
              {SAVED_PLACES.map((item, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.placeItem}
                  activeOpacity={0.8}
                  onPress={() => handleSelectPlace(item)}
                >
                  <View style={[styles.placeIconCircle, { backgroundColor: 'rgba(95,168,156,0.15)' }]}>
                    <Text style={styles.placeIcon}>{item.icon}</Text>
                  </View>
                  <View style={styles.placeInfo}>
                    <Text style={styles.placeLabel}>{item.label}</Text>
                    <Text style={styles.placeAddress}>{item.address}</Text>
                  </View>
                  <Text style={styles.placeArrow}>›</Text>
                </TouchableOpacity>
              ))}

              <Text style={styles.sectionTitle}>Recent</Text>
              {RECENT_DESTINATIONS.map((item, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.placeItem}
                  activeOpacity={0.8}
                  onPress={() => handleSelectPlace(item)}
                >
                  <View style={styles.placeIconCircle}>
                    <Text style={styles.placeIcon}>{item.icon}</Text>
                  </View>
                  <View style={styles.placeInfo}>
                    <Text style={styles.placeLabel}>{item.label}</Text>
                    <Text style={styles.placeAddress}>{item.address}</Text>
                  </View>
                  <Text style={styles.placeArrow}>›</Text>
                </TouchableOpacity>
              ))}
            </>
          )}

          {/* Route mode: fare input + request ride */}
          {!blocked && destination && (
            <>
              {/* Route summary */}
              {routeInfo && (
                <View style={styles.routeSummary}>
                  <View style={styles.routeSummaryItem}>
                    <Text style={styles.routeSummaryValue}>{formatDistance(routeInfo.distance)}</Text>
                    <Text style={styles.routeSummaryLabel}>Distance</Text>
                  </View>
                  <View style={styles.routeSummaryDivider} />
                  <View style={styles.routeSummaryItem}>
                    <Text style={styles.routeSummaryValue}>{formatDuration(routeInfo.duration)}</Text>
                    <Text style={styles.routeSummaryLabel}>Est. time</Text>
                  </View>
                </View>
              )}

              {/* Fare input card */}
              <View style={styles.fareCard}>
                <Text style={styles.fareLabel}>Set your fare (PKR)</Text>
                <View style={styles.fareRow}>
                  <Text style={styles.fareRangeLabel}>50</Text>
                  <TextInput
                    style={styles.fareInput}
                    value={fareAmount}
                    onChangeText={(val) => {
                      const cleaned = val.replace(/[^0-9]/g, '');
                      if (cleaned === '' || cleaned === '0') return;
                      setFareAmount(cleaned);
                    }}
                    keyboardType="number-pad"
                    maxLength={4}
                    selectTextOnFocus
                  />
                  <Text style={styles.fareRangeLabel}>500</Text>
                </View>
                <View style={styles.fareBar}>
                  <View style={[styles.fareBarFill, { width: `${Math.min(100, (parseInt(fareAmount) / 500) * 100)}%` }]} />
                </View>
              </View>

              <TouchableOpacity
                style={styles.requestBtn}
                activeOpacity={0.85}
                onPress={() => navigation.navigate('RideRequest', {
                  pickupCoord,
                  destination: { name: destination.name, coordinate: destination.coordinate },
                  fareAmount: parseInt(fareAmount) || 100,
                  routeGeometry,
                  routeDistance: routeInfo?.distance || 0,
                  routeDuration: routeInfo?.duration || 0,
                })}
              >
                <Text style={styles.requestBtnText}>Request a Biker</Text>
              </TouchableOpacity>

            </>
          )}

          <View style={{ height: 20 }} />
        </BottomSheetScrollView>
      </BottomSheet>

      <Sidebar
        isVisible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        onNavigate={(screen: string) => console.log('Navigate to:', screen)}
      />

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
  mapLoadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#17130f',
    zIndex: 1,
  },
  // Map pin (used inside PointAnnotation)
  mapPin: {
    alignItems: 'center',
    width: 36,
  },
  mapPinCircle: {
    width: 30,
    height: 30,
    borderRadius: 16,
    backgroundColor: ORANGE,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: WHITE,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  mapPinDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: WHITE,
  },
  mapPinLine: {
    width: 2,
    height: 20,
    backgroundColor: ORANGE,
  },
  mapPinShadow: {
    width: 14,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(0,0,0,0.2)',
    marginTop: 2,
  },
  // Top bar
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 48,
    zIndex: 20,
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  topBarRight: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(21,17,13,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(247,243,235,0.1)',
  },
  topBarIcon: {
    fontSize: 20,
  },
  profileBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: TEAL,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(247,243,235,0.15)',
  },
  profileInitial: {
    fontFamily: GlobalFonts.Montserrat.Bold,
    fontSize: 17,
    color: WHITE,
  },
  // Bottom sheet
  bottomSheet: {
    backgroundColor: '#1c1712',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderColor: 'rgba(247,243,235,0.07)',
    paddingHorizontal: 20,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -6 },
        shadowOpacity: 0.35,
        shadowRadius: 18,
      },
      android: {
        elevation: 16,
      },
    }),
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(247,243,235,0.18)',
  },
  // Pickup / Destination input block
  inputBlock: {
    backgroundColor: 'rgba(247,243,235,0.045)',
    borderWidth: 1,
    borderColor: 'rgba(247,243,235,0.09)',
    borderRadius: 20,
    paddingHorizontal: 14,
    marginHorizontal: 16,
    marginBottom: 22,
    marginTop: 4,
  },
  sheetScrollContent: {
    paddingHorizontal: 16,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
  },
  inputDotCol: {
    width: 24,
    alignItems: 'center',
  },
  pickupDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: TEAL,
  },
  destDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: ORANGE,
  },
  inputField: {
    flex: 1,
    marginLeft: 8,
  },
  inputLabel: {
    fontFamily: GlobalFonts.Inter.Medium,
    fontSize: 10,
    color: 'rgba(247,243,235,0.35)',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  inputValue: {
    fontFamily: GlobalFonts.Inter.SemiBold,
    fontSize: 14,
    color: WHITE,
    flexShrink: 1,
  },
  inputPlaceholder: {
    fontFamily: GlobalFonts.Inter.Medium,
    fontSize: 14,
    color: 'rgba(247,243,235,0.4)',
  },
  inputChevron: {
    fontSize: 14,
    color: 'rgba(247,243,235,0.3)',
    marginLeft: 8,
  },
  destValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexShrink: 1,
  },
  clearBtn: {
    fontSize: 14,
    color: 'rgba(247,243,235,0.3)',
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  // Dotted connector line
  dottedCol: {
    height: 24,
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dottedLine: {
    width: 2,
    height: 24,
    borderLeftWidth: 1.5,
    borderLeftColor: 'rgba(247,243,235,0.2)',
    borderStyle: 'dashed',
  },
  // Map style toggle
  mapStyleToggle: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 120 : 100,
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(21,17,13,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(247,243,235,0.1)',
    zIndex: 20,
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
  // Zoom controls
  zoomControls: {
    position: 'absolute',
    right: 16,
    bottom: COLLAPSED_HEIGHT + 12,
    backgroundColor: 'rgba(21,17,13,0.8)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(247,243,235,0.1)',
    overflow: 'hidden',
    zIndex: 20,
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
  // Quick actions
  quickRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  quickBtn: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'rgba(247,243,235,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(247,243,235,0.08)',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 6,
  },
  quickIconBg: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  quickIcon: {
    fontSize: 18,
  },
  quickLabel: {
    fontFamily: GlobalFonts.Inter.Medium,
    fontSize: 11,
    color: 'rgba(247,243,235,0.7)',
    textAlign: 'center',
    lineHeight: 15,
  },
  // Sections
  sectionTitle: {
    fontFamily: GlobalFonts.Montserrat.SemiBold,
    fontSize: 15,
    color: 'rgba(247,243,235,0.6)',
    marginBottom: 12,
  },
  // Route summary
  routeSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(247,243,235,0.05)',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 20,
    marginBottom: 16,
    gap: 20,
  },
  routeSummaryItem: {
    alignItems: 'center',
  },
  routeSummaryValue: {
    fontFamily: GlobalFonts.Montserrat.Bold,
    fontSize: 16,
    color: WHITE,
    marginBottom: 2,
  },
  routeSummaryLabel: {
    fontFamily: GlobalFonts.Inter.Medium,
    fontSize: 11,
    color: 'rgba(247,243,235,0.4)',
  },
  routeSummaryDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(247,243,235,0.1)',
  },
  // Fare input card
  fareCard: {
    backgroundColor: 'rgba(247,243,235,0.045)',
    borderWidth: 1,
    borderColor: 'rgba(247,243,235,0.08)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  fareLabel: {
    fontFamily: GlobalFonts.Inter.Medium,
    fontSize: 12,
    color: 'rgba(247,243,235,0.5)',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  fareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  fareRangeLabel: {
    fontFamily: GlobalFonts.Montserrat.Bold,
    fontSize: 14,
    color: 'rgba(247,243,235,0.4)',
  },
  fareInput: {
    fontFamily: GlobalFonts.Montserrat.Bold,
    fontSize: 28,
    color: ORANGE,
    textAlign: 'center',
    minWidth: 100,
    paddingVertical: 4,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(247,243,235,0.05)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(226,152,79,0.2)',
  },
  fareBar: {
    height: 4,
    backgroundColor: 'rgba(247,243,235,0.08)',
    borderRadius: 2,
    marginTop: 14,
    overflow: 'hidden',
  },
  fareBarFill: {
    height: '100%',
    backgroundColor: ORANGE,
    borderRadius: 2,
  },
  // Request ride button
  requestBtn: {
    backgroundColor: ORANGE,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 10,
    ...Platform.select({
      ios: {
        shadowColor: ORANGE,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  requestBtnText: {
    fontFamily: GlobalFonts.Montserrat.Bold,
    fontSize: 16,
    color: WHITE,
    letterSpacing: 0.3,
  },
  // Pull-up hint
  pullUpHint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  pullUpChevron: {
    fontFamily: GlobalFonts.Inter.Regular,
    fontSize: 18,
    color: 'rgba(247,243,235,0.3)',
  },
  pullUpText: {
    fontFamily: GlobalFonts.Inter.Regular,
    fontSize: 12,
    color: 'rgba(247,243,235,0.25)',
    letterSpacing: 0.3,
  },
  // Place items
  placeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(247,243,235,0.05)',
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
    gap: 12,
  },
  placeIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(247,243,235,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeIcon: {
    fontSize: 16,
  },
  placeInfo: {
    flex: 1,
  },
  placeLabel: {
    fontFamily: GlobalFonts.Inter.SemiBold,
    fontSize: 13,
    color: WHITE,
    marginBottom: 1,
  },
  placeAddress: {
    fontFamily: GlobalFonts.Inter.Regular,
    fontSize: 11,
    color: 'rgba(247,243,235,0.4)',
  },
  placeArrow: {
    fontFamily: GlobalFonts.Inter.Bold,
    fontSize: 20,
    color: 'rgba(247,243,235,0.25)',
  },
  // Ride rows
  rideRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(247,243,235,0.045)',
    borderWidth: 1,
    borderColor: 'rgba(247,243,235,0.08)',
    borderLeftWidth: 3,
    borderLeftColor: 'transparent',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
  },
  rideRowSelected: {
    backgroundColor: 'rgba(226,152,79,0.1)',
    borderColor: 'rgba(226,152,79,0.25)',
    borderLeftColor: ORANGE,
  },
  rideRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  rideRowIconBg: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(247,243,235,0.06)',
  },
  rideRowIconBgSelected: {
    backgroundColor: 'rgba(226,152,79,0.16)',
  },
  rideRowIcon: {
    fontSize: 22,
  },
  rideRowInfo: {
    flex: 1,
  },
  rideRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  rideRowLabel: {
    fontFamily: GlobalFonts.Inter.SemiBold,
    fontSize: 15,
    color: WHITE,
  },
  rideRowEta: {
    backgroundColor: 'rgba(226,152,79,0.15)',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  rideRowEtaText: {
    fontFamily: GlobalFonts.Inter.SemiBold,
    fontSize: 10,
    color: ORANGE,
  },
  rideRowDesc: {
    fontFamily: GlobalFonts.Inter.Regular,
    fontSize: 12,
    color: 'rgba(247,243,235,0.4)',
  },
  rideRowPrice: {
    fontFamily: GlobalFonts.Montserrat.Bold,
    fontSize: 14,
    color: WHITE,
    marginRight: 12,
  },
  rideRadio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: 'rgba(247,243,235,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rideRadioSelected: {
    borderColor: ORANGE,
    backgroundColor: 'rgba(226,152,79,0.15)',
  },
  rideRadioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: ORANGE,
  },
  // Service area blocked card (in-sheet)
  blockedCard: {
    backgroundColor: 'rgba(249,115,22,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(249,115,22,0.15)',
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
  },
  blockedIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(249,115,22,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  blockedIcon: {
    fontSize: 26,
  },
  blockedTitle: {
    fontFamily: GlobalFonts.Montserrat.Bold,
    fontSize: 17,
    color: WHITE,
    marginBottom: 8,
    textAlign: 'center',
  },
  blockedMessage: {
    fontFamily: GlobalFonts.Inter.Regular,
    fontSize: 13,
    color: 'rgba(255,255,255,0.5)',
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 24,
  },
  blockedBtn: {
    backgroundColor: ORANGE,
    borderRadius: 14,
    paddingVertical: 15,
    paddingHorizontal: 28,
    minWidth: 200,
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: ORANGE,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  blockedBtnText: {
    fontFamily: GlobalFonts.Montserrat.Bold,
    fontSize: 14,
    color: WHITE,
    letterSpacing: 0.2,
  },
  blockedSecondary: {
    fontFamily: GlobalFonts.Inter.Medium,
    fontSize: 12,
    color: 'rgba(255,255,255,0.3)',
    marginTop: 16,
    textAlign: 'center',
  },
  // Warning styling on pickup input
  inputDisabled: {
    opacity: 0.5,
  },
  pickupDotBlocked: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#ef4444',
  },
  inputLabelWarning: {
    color: '#ef4444',
  },
  inputValueWarning: {
    color: '#ef4444',
  },
});