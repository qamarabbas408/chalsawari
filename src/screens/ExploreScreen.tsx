import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Platform,
  Animated,
} from 'react-native';
import { MapView, Camera, UserLocation, ShapeSource, LineLayer, PointAnnotation } from '@rnmapbox/maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import GlobalFonts from '../styles/GlobalFonts';
import Sidebar from '../components/Sidebar';

const { width } = Dimensions.get('window');
const ORANGE = '#f97316';
const TEAL = '#00635A';
const WHITE = '#FFFFFF';
const GILGIT_COORDS: [number, number] = [74.31245, 35.91869];

const RIDE_OPTIONS = [
  { id: 'ride', icon: '🚗', label: 'Ride', desc: 'Everyday rides', eta: '2 min', price: 'PKR 350' },
  { id: 'premium', icon: '🛡️', label: 'Premium', desc: 'Luxury comfort', eta: '5 min', price: 'PKR 800' },
  { id: 'xl', icon: '🚐', label: 'XL', desc: 'Up to 6 seats', eta: '4 min', price: 'PKR 600' },
  { id: 'auto', icon: '🛺', label: 'Auto', desc: 'Short trips', eta: '1 min', price: 'PKR 180' },
];

const SAVED_PLACES = [
  { icon: '🏠', label: 'Home', address: 'City Area, Gilgit', coordinate: [74.3386, 35.9225] as [number, number] },
  { icon: '💼', label: 'Work', address: 'Main Bazaar, Gilgit', coordinate: [74.2962, 35.8820] as [number, number] },
];

const RECENT_DESTINATIONS = [
  { icon: '🏔️', label: 'Naltar Valley', address: 'Naltar, Gilgit-Baltistan', coordinate: [74.1750, 36.0530] as [number, number] },
  { icon: '✈️', label: 'Gilgit Airport', address: 'Airport Road, Gilgit', coordinate: [74.4010, 35.9188] as [number, number] },
  { icon: '🏥', label: 'DHQ Hospital', address: 'Hospital Road, Gilgit', coordinate: [74.3150, 35.9120] as [number, number] },
];

function computeCurve(
  from: [number, number],
  to: [number, number],
): [number, number][] {
  const midX = (from[0] + to[0]) / 2;
  const midY = (from[1] + to[1]) / 2;
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist === 0) return [from];
  const curvature = dist * 0.2;
  const cpx = midX - (dy / dist) * curvature;
  const cpy = midY + (dx / dist) * curvature;

  const points: [number, number][] = [];
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = (1 - t) * (1 - t) * from[0] + 2 * (1 - t) * t * cpx + t * t * to[0];
    const y = (1 - t) * (1 - t) * from[1] + 2 * (1 - t) * t * cpy + t * t * to[1];
    points.push([x, y]);
  }
  return points;
}

interface ExploreScreenProps {
  navigation: any;
  route?: any;
}

export default function ExploreScreen({ navigation, route }: ExploreScreenProps) {
  const insets = useSafeAreaInsets();
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [pickupCoord, setPickupCoord] = useState<[number, number]>(GILGIT_COORDS);
  const [pickupLabel, setPickupLabel] = useState('Current location');
  const [pickupSelecting, setPickupSelecting] = useState(false);
  const [pendingPickupCoord, setPendingPickupCoord] = useState<[number, number]>(GILGIT_COORDS);
  const [destination, setDestination] = useState<{ name: string; address: string; coordinate: [number, number]; icon: string } | null>(null);
  const [selectedRide, setSelectedRide] = useState<string | null>(null);
  const routeFade = useRef(new Animated.Value(0)).current;
  const mapRef = useRef<MapView>(null);
  const cameraRef = useRef<any>(null);

  // Handle location picker result (destination only)
  useEffect(() => {
    if (route?.params?.selectedCoordinate && route?.params?.pickerMode === 'destination') {
      const coord = route.params.selectedCoordinate as [number, number];
      const label = route.params.selectedLabel as string | undefined;
      setDestination({
        name: label || 'Custom location',
        address: label || `${coord[1].toFixed(4)}, ${coord[0].toFixed(4)}`,
        coordinate: coord,
        icon: '📍',
      });
    }
  }, [route?.params?.selectedCoordinate, route?.params?.pickerMode, route?.params?.selectedLabel]);

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.6,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [pulseAnim]);

  useEffect(() => {
    if (destination) {
      Animated.timing(routeFade, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }).start();
      // Fit map to show both pickup and destination
      const ne: [number, number] = [
        Math.max(pickupCoord[0], destination.coordinate[0]) + 0.005,
        Math.max(pickupCoord[1], destination.coordinate[1]) + 0.003,
      ];
      const sw: [number, number] = [
        Math.min(pickupCoord[0], destination.coordinate[0]) - 0.005,
        Math.min(pickupCoord[1], destination.coordinate[1]) - 0.003,
      ];
      cameraRef.current?.setCamera({
        bounds: { ne, sw, paddingTop: 100, paddingRight: 60, paddingBottom: 200, paddingLeft: 60 },
        animationDuration: 1000,
      });
    } else {
      Animated.timing(routeFade, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [destination, routeFade, pickupCoord]);

  const handlePickupInputPress = useCallback(() => {
    setPendingPickupCoord(pickupCoord);
    setPickupSelecting(true);
  }, [pickupCoord]);

  const handleConfirmPickup = useCallback(() => {
    setPickupCoord(pendingPickupCoord);
    setPickupLabel(`${pendingPickupCoord[1].toFixed(4)}, ${pendingPickupCoord[0].toFixed(4)}`);
    setPickupSelecting(false);
  }, [pendingPickupCoord]);

  const handleCancelPickup = useCallback(() => {
    setPendingPickupCoord(pickupCoord);
    setPickupSelecting(false);
  }, [pickupCoord]);

  const handleMapCameraChanged = useCallback(async () => {
    if (!pickupSelecting || !mapRef.current) return;
    try {
      const center = await mapRef.current.getCenter();
      if (center) {
        setPendingPickupCoord(center as [number, number]);
      }
    } catch (e) {
      // silent
    }
  }, [pickupSelecting]);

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
    setSelectedRide(null);
  }, []);

  const routeGeoJSON = destination
    ? {
        type: 'FeatureCollection' as const,
        features: [
          {
            type: 'Feature' as const,
            properties: {},
            geometry: {
              type: 'LineString' as const,
              coordinates: computeCurve(pickupCoord, destination.coordinate),
            },
          },
        ],
      }
    : null;

  return (
    <View style={styles.container}>
      {/* Map area — top 60% */}
      <View style={styles.mapArea}>
        <MapView
          ref={mapRef}
          style={styles.map}
          styleURL="mapbox://styles/mapbox/dark-v11"
          onCameraChanged={handleMapCameraChanged}
          zoomEnabled
          scrollEnabled
          pitchEnabled
          rotateEnabled
        >
          <Camera
            ref={cameraRef}
            zoomLevel={destination && !pickupSelecting ? 13 : 14}
            centerCoordinate={
              pickupSelecting
                ? pendingPickupCoord
                : destination
                  ? [
                      (pickupCoord[0] + destination.coordinate[0]) / 2,
                      (pickupCoord[1] + destination.coordinate[1]) / 2,
                    ]
                  : pickupCoord
            }
            animationDuration={800}
          />
          <UserLocation visible={!pickupSelecting} />

          {destination && !pickupSelecting && routeGeoJSON && (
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

          {/* Pickup marker A — pinned at actual coordinate */}
          {destination && !pickupSelecting && (
            <PointAnnotation id="pickup-marker" coordinate={pickupCoord}>
              <View style={styles.mapPin}>
                <View style={styles.mapPinCircle}>
                  <Text style={styles.mapPinLabel}>A</Text>
                </View>
                <View style={styles.mapPinLine} />
                <View style={styles.mapPinShadow} />
              </View>
            </PointAnnotation>
          )}

          {/* Destination marker B — pinned at actual coordinate */}
          {destination && !pickupSelecting && (
            <PointAnnotation id="dest-marker" coordinate={destination.coordinate}>
              <View style={styles.mapPin}>
                <View style={[styles.mapPinCircle, { backgroundColor: TEAL }]}>
                  <Text style={styles.mapPinLabel}>B</Text>
                </View>
                <View style={[styles.mapPinLine, { backgroundColor: TEAL }]} />
                <View style={styles.mapPinShadow} />
              </View>
            </PointAnnotation>
          )}
        </MapView>

        {/* Floating center pin — only when no destination */}
        {!destination && (
          <View style={styles.centerPinContainer} pointerEvents="none">
            <View style={styles.centerPinWrapper}>
              <View style={styles.centerPin}>
                <View style={styles.centerPinDot} />
              </View>
              <View style={styles.centerPinLine} />
              <View style={styles.centerPinShadow} />
            </View>
          </View>
        )}

        {/* Top bar */}
        <View style={styles.topBar}>
          <View style={styles.topBarLeft}>
            {pickupSelecting ? (
              <TouchableOpacity
                style={styles.cancelBtn}
                activeOpacity={0.7}
                onPress={handleCancelPickup}
              >
                <Text style={styles.cancelBtnText}>✕</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.profileBtn}
                activeOpacity={0.7}
                onPress={() => setSidebarVisible(true)}
              >
                <Text style={styles.profileInitial}>Q</Text>
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity style={styles.topBarRight} activeOpacity={0.7}>
            <Text style={styles.topBarIcon}>🔔</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Bottom sheet — bottom 40% */}
      <View style={styles.bottomSheet}>
        <View style={styles.sheetHandle} />

        {/* Pickup / Destination input block — always visible */}
        <View style={[styles.inputBlock, pickupSelecting && styles.inputBlockActive]}>
          {/* Pickup input */}
          <TouchableOpacity
            style={[styles.inputRow, pickupSelecting && styles.inputRowActive]}
            activeOpacity={0.85}
            onPress={handlePickupInputPress}
          >
            <View style={styles.inputDotCol}>
              <View style={[styles.pickupDot, pickupSelecting && styles.pickupDotActive]} />
            </View>
            <View style={styles.inputField}>
              <Text style={styles.inputLabel}>Pickup</Text>
              <Text style={[styles.inputValue, pickupSelecting && styles.inputValueActive]} numberOfLines={1}>
                {pickupSelecting
                  ? `${pendingPickupCoord[1].toFixed(5)}, ${pendingPickupCoord[0].toFixed(5)}`
                  : pickupLabel}
              </Text>
            </View>
            {pickupSelecting ? (
              <TouchableOpacity onPress={handleCancelPickup} activeOpacity={0.7}>
                <Text style={styles.clearBtn}>✕</Text>
              </TouchableOpacity>
            ) : (
              <Text style={styles.inputChevron}>⌄</Text>
            )}
          </TouchableOpacity>

          {/* Dotted connector line */}
          <View style={styles.dottedCol}>
            <View style={[styles.dottedLine, pickupSelecting && styles.dottedLineActive]} />
          </View>

          {/* Destination input */}
          <TouchableOpacity
            style={styles.inputRow}
            activeOpacity={0.85}
            onPress={() => {
              if (pickupSelecting) {
                handleConfirmPickup();
              }
              navigation.navigate('LocationPicker', { mode: 'destination' });
            }}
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
        </View>

        {/* Pickup selecting mode — confirm bar inside sheet */}
        {pickupSelecting && (
          <TouchableOpacity
            style={styles.pickupConfirmBtn}
            activeOpacity={0.85}
            onPress={handleConfirmPickup}
          >
            <Text style={styles.pickupConfirmBtnText}>Confirm pickup</Text>
          </TouchableOpacity>
        )}

        <ScrollView
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* Default mode: quick actions + places */}
          {!destination && !pickupSelecting && (
            <>
              <View style={styles.quickRow}>
                <TouchableOpacity style={styles.quickBtn} activeOpacity={0.8}>
                  <View style={[styles.quickIconBg, { backgroundColor: 'rgba(0,99,90,0.2)' }]}>
                    <Text style={styles.quickIcon}>🕐</Text>
                  </View>
                  <Text style={styles.quickLabel}>Schedule{'\n'}a ride</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.quickBtn} activeOpacity={0.8}>
                  <View style={[styles.quickIconBg, { backgroundColor: 'rgba(99,102,241,0.15)' }]}>
                    <Text style={styles.quickIcon}>🔄</Text>
                  </View>
                  <Text style={styles.quickLabel}>Repeat{'\n'}last ride</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.quickBtn} activeOpacity={0.8}>
                  <View style={[styles.quickIconBg, { backgroundColor: 'rgba(249,115,22,0.15)' }]}>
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
                  <View style={[styles.placeIconCircle, { backgroundColor: 'rgba(0,99,90,0.15)' }]}>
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

          {/* Route mode: ride options */}
          {destination && !pickupSelecting && (
            <>
              <Text style={styles.sectionTitle}>Choose a ride</Text>
              {RIDE_OPTIONS.map(option => (
                <TouchableOpacity
                  key={option.id}
                  style={[
                    styles.rideRow,
                    selectedRide === option.id && styles.rideRowSelected,
                  ]}
                  activeOpacity={0.8}
                  onPress={() => setSelectedRide(option.id)}
                >
                  <View style={styles.rideRowLeft}>
                    <Text style={styles.rideRowIcon}>{option.icon}</Text>
                    <View style={styles.rideRowInfo}>
                      <View style={styles.rideRowTop}>
                        <Text style={styles.rideRowLabel}>{option.label}</Text>
                        <View style={styles.rideRowEta}>
                          <Text style={styles.rideRowEtaText}>{option.eta}</Text>
                        </View>
                      </View>
                      <Text style={styles.rideRowDesc}>{option.desc}</Text>
                    </View>
                  </View>
                  <Text style={styles.rideRowPrice}>{option.price}</Text>
                  <View style={[
                    styles.rideRadio,
                    selectedRide === option.id && styles.rideRadioSelected,
                  ]}>
                    {selectedRide === option.id && <View style={styles.rideRadioDot} />}
                  </View>
                </TouchableOpacity>
              ))}

              <TouchableOpacity
                style={styles.setDestBtn}
                activeOpacity={0.85}
                onPress={handleClearDestination}
              >
                <Text style={styles.setDestBtnText}>Change destination</Text>
              </TouchableOpacity>
            </>
          )}

          <View style={{ height: 20 }} />
        </ScrollView>
      </View>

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
  mapArea: {
    flex: 1,
    position: 'relative',
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  // Center pin
  centerPinContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerPinWrapper: {
    alignItems: 'center',
  },
  centerPin: {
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
  centerPinDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: WHITE,
  },
  centerPinLine: {
    width: 2,
    height: 24,
    backgroundColor: ORANGE,
  },
  centerPinShadow: {
    width: 16,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(0,0,0,0.2)',
    marginTop: 3,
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
  mapPinLabel: {
    fontFamily: GlobalFonts.Montserrat.Bold,
    fontSize: 13,
    color: WHITE,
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
    zIndex: 10,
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
    backgroundColor: 'rgba(15,23,42,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  topBarIcon: {
    fontSize: 20,
  },
  cancelBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(15,23,42,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  cancelBtnText: {
    fontSize: 18,
    color: WHITE,
    fontFamily: GlobalFonts.Inter.Bold,
  },
  profileBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: TEAL,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  profileInitial: {
    fontFamily: GlobalFonts.Montserrat.Bold,
    fontSize: 17,
    color: WHITE,
  },
  // Bottom sheet
  bottomSheet: {
    flex: 1,
    marginTop: -32,
    backgroundColor: '#0f172a',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    zIndex: 5,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
      },
      android: {
        elevation: 16,
      },
    }),
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignSelf: 'center',
    marginBottom: 16,
  },
  // Pickup / Destination input block
  inputBlock: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    paddingHorizontal: 14,
    marginBottom: 20,
  },
  inputBlockActive: {
    borderColor: 'rgba(249,115,22,0.4)',
    backgroundColor: 'rgba(249,115,22,0.04)',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
  },
  inputRowActive: {
    // highlight pickup row when selecting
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
  pickupDotActive: {
    backgroundColor: ORANGE,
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
    color: 'rgba(255,255,255,0.35)',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  inputValue: {
    fontFamily: GlobalFonts.Inter.SemiBold,
    fontSize: 14,
    color: WHITE,
  },
  inputValueActive: {
    color: ORANGE,
  },
  inputPlaceholder: {
    fontFamily: GlobalFonts.Inter.Medium,
    fontSize: 14,
    color: 'rgba(255,255,255,0.4)',
  },
  inputChevron: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.3)',
    marginLeft: 8,
  },
  destValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  clearBtn: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.3)',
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
    borderLeftColor: 'rgba(255,255,255,0.2)',
    borderStyle: 'dashed',
  },
  dottedLineActive: {
    borderLeftColor: 'rgba(249,115,22,0.4)',
  },
  // Pickup confirm button (in-sheet)
  pickupConfirmBtn: {
    backgroundColor: ORANGE,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 16,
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
  pickupConfirmBtnText: {
    fontFamily: GlobalFonts.Montserrat.Bold,
    fontSize: 15,
    color: WHITE,
    letterSpacing: 0.3,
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
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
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
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
    lineHeight: 15,
  },
  // Sections
  sectionTitle: {
    fontFamily: GlobalFonts.Montserrat.SemiBold,
    fontSize: 15,
    color: 'rgba(255,255,255,0.6)',
    marginBottom: 12,
  },
  // Place items
  placeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
    gap: 12,
  },
  placeIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.08)',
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
    color: 'rgba(255,255,255,0.4)',
  },
  placeArrow: {
    fontFamily: GlobalFonts.Inter.Bold,
    fontSize: 20,
    color: 'rgba(255,255,255,0.25)',
  },
  // Ride rows
  rideRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
  },
  rideRowSelected: {
    backgroundColor: 'rgba(249,115,22,0.08)',
    borderColor: 'rgba(249,115,22,0.3)',
  },
  rideRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  rideRowIcon: {
    fontSize: 28,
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
    backgroundColor: 'rgba(249,115,22,0.15)',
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
    color: 'rgba(255,255,255,0.4)',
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
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rideRadioSelected: {
    borderColor: ORANGE,
    backgroundColor: 'rgba(249,115,22,0.15)',
  },
  rideRadioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: ORANGE,
  },
  // Buttons
  setDestBtn: {
    backgroundColor: ORANGE,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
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
  setDestBtnText: {
    fontFamily: GlobalFonts.Montserrat.Bold,
    fontSize: 15,
    color: WHITE,
    letterSpacing: 0.3,
  },
});
