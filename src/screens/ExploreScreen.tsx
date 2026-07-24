import React, { useRef, useEffect, useState } from 'react';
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
import { MapView, Camera, UserLocation } from '@rnmapbox/maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import GlobalFonts from '../styles/GlobalFonts';
import Sidebar from '../components/Sidebar';

const { width } = Dimensions.get('window');
const ORANGE = '#f97316';
const TEAL = '#00635A';
const WHITE = '#FFFFFF';
const KARACHI_COORDS: [number, number] = [67.0011, 24.8607];

const RIDE_OPTIONS = [
  { id: 'ride', icon: '🚗', label: 'Ride', desc: 'Everyday rides', eta: '2 min' },
  { id: 'premium', icon: '🛡️', label: 'Premium', desc: 'Luxury comfort', eta: '5 min' },
  { id: 'xl', icon: '🚐', label: 'XL', desc: 'Up to 6 seats', eta: '4 min' },
  { id: 'auto', icon: '🛺', label: 'Auto', desc: 'Short trips', eta: '1 min' },
];

const SAVED_PLACES = [
  { icon: '🏠', label: 'Home', address: '123 Main Street, Gulshan-e-Iqbal' },
  { icon: '💼', label: 'Work', address: '456 Business Ave, Clifton' },
];

const RECENT_DESTINATIONS = [
  { icon: '🛒', label: 'Dolmen City Mall', address: 'Hyderi, Nazimabad' },
  { icon: '✈️', label: 'Jinnah International', address: 'Airport Road, Malir' },
  { icon: '🏥', label: 'Aga Khan Hospital', address: 'Stadium Road, Saddar' },
];

interface ExploreScreenProps {
  navigation: any;
}

export default function ExploreScreen({ navigation }: ExploreScreenProps) {
  const insets = useSafeAreaInsets();
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const [sidebarVisible, setSidebarVisible] = useState(false);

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

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        styleURL="mapbox://styles/mapbox/dark-v11"
      >
        <Camera zoomLevel={14} centerCoordinate={KARACHI_COORDS} />
        <UserLocation visible />
      </MapView>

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

      <View style={styles.bottomSheet}>
        <View style={styles.sheetHandle} />

        <TouchableOpacity
          style={styles.searchBar}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Search')}
        >
          <View style={styles.searchDotWrap}>
            <Animated.View
              style={[
                styles.searchDotPulse,
                {
                  transform: [{ scale: pulseAnim }],
                  opacity: pulseAnim.interpolate({
                    inputRange: [1, 1.6],
                    outputRange: [0.4, 0],
                  }),
                },
              ]}
            />
            <View style={styles.searchDot} />
          </View>
          <View style={styles.searchInput}>
            <Text style={styles.searchPlaceholder}>Where are you going?</Text>
          </View>
          <View style={styles.searchTimeBadge}>
            <Text style={styles.searchTimeText}>Now</Text>
          </View>
        </TouchableOpacity>

        <ScrollView
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View style={styles.quickRow}>
            <TouchableOpacity style={styles.quickBtn} activeOpacity={0.8}>
              <View style={[styles.quickIconBg, { backgroundColor: 'rgba(249,115,22,0.15)' }]}>
                <Text style={styles.quickIcon}>📍</Text>
              </View>
              <Text style={styles.quickLabel}>Set location{'\n'}on map</Text>
            </TouchableOpacity>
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
          </View>

          <Text style={styles.sectionTitle}>Choose a ride</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.rideScroll}
          >
            {RIDE_OPTIONS.map(option => (
              <TouchableOpacity key={option.id} style={styles.rideCard} activeOpacity={0.8}>
                <View style={styles.rideCardTop}>
                  <Text style={styles.rideIcon}>{option.icon}</Text>
                  <View style={styles.etaBadge}>
                    <Text style={styles.etaText}>{option.eta}</Text>
                  </View>
                </View>
                <Text style={styles.rideLabel}>{option.label}</Text>
                <Text style={styles.rideDesc}>{option.desc}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {SAVED_PLACES.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Saved places</Text>
              {SAVED_PLACES.map((item, index) => (
                <TouchableOpacity key={index} style={styles.placeItem} activeOpacity={0.8}>
                  <View
                    style={[
                      styles.placeIconCircle,
                      { backgroundColor: 'rgba(0,99,90,0.15)' },
                    ]}
                  >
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

          <Text style={styles.sectionTitle}>Recent</Text>
          {RECENT_DESTINATIONS.map((item, index) => (
            <TouchableOpacity key={index} style={styles.placeItem} activeOpacity={0.8}>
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
  map: {
    ...StyleSheet.absoluteFillObject,
  },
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
  bottomSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#0f172a',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    maxHeight: '62%',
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
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 15,
    marginBottom: 20,
    gap: 12,
  },
  searchDotWrap: {
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: ORANGE,
  },
  searchDotPulse: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: ORANGE,
  },
  searchInput: {
    flex: 1,
  },
  searchPlaceholder: {
    fontFamily: GlobalFonts.Inter.Medium,
    fontSize: 15,
    color: 'rgba(255,255,255,0.6)',
  },
  searchTimeBadge: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  searchTimeText: {
    fontFamily: GlobalFonts.Inter.SemiBold,
    fontSize: 12,
    color: WHITE,
  },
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
  sectionTitle: {
    fontFamily: GlobalFonts.Montserrat.SemiBold,
    fontSize: 15,
    color: 'rgba(255,255,255,0.6)',
    marginBottom: 12,
  },
  rideScroll: {
    marginBottom: 24,
    marginHorizontal: -20,
    paddingHorizontal: 20,
  },
  rideCard: {
    width: (width - 80) / 3,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 18,
    padding: 14,
    marginRight: 10,
  },
  rideCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  rideIcon: {
    fontSize: 26,
  },
  etaBadge: {
    backgroundColor: 'rgba(249,115,22,0.15)',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  etaText: {
    fontFamily: GlobalFonts.Inter.SemiBold,
    fontSize: 10,
    color: ORANGE,
  },
  rideLabel: {
    fontFamily: GlobalFonts.Inter.SemiBold,
    fontSize: 13,
    color: WHITE,
    marginBottom: 2,
  },
  rideDesc: {
    fontFamily: GlobalFonts.Inter.Regular,
    fontSize: 11,
    color: 'rgba(255,255,255,0.4)',
  },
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
});
