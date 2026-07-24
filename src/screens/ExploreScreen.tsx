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
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import GlobalFonts from '../styles/GlobalFonts';
import AppColors from '../styles/AppColors';
import Sidebar from '../components/Sidebar';

const { width } = Dimensions.get('window');
const ORANGE = '#f97316';
const TEAL = '#00635A';
const WHITE = '#FFFFFF';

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

export default function ExploreScreen({ navigation }: any) {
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
    <LinearGradient
      colors={AppColors.gradientStandard}
      locations={AppColors.gradientStandardLocations}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 12 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Good evening 👋</Text>
            <Text style={styles.title}>Where to?</Text>
          </View>
          <TouchableOpacity style={styles.profileBtn} activeOpacity={0.7} onPress={() => setSidebarVisible(true)}>
            <Text style={styles.profileInitial}>Q</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.searchBar} activeOpacity={0.85} onPress={() => navigation.navigate('Search')}>
          <View style={styles.searchDotWrap}>
            <Animated.View style={[styles.searchDotPulse, { transform: [{ scale: pulseAnim }], opacity: pulseAnim.interpolate({ inputRange: [1, 1.6], outputRange: [0.4, 0] }) }]} />
            <View style={styles.searchDot} />
          </View>
          <View style={styles.searchInput}>
            <Text style={styles.searchPlaceholder}>Search destination...</Text>
          </View>
        </TouchableOpacity>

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
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.rideScroll}>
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

        <View style={{ height: 40 }} />
      </ScrollView>

      <Sidebar
        isVisible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        onNavigate={(screen) => console.log('Navigate to:', screen)}
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  greeting: {
    fontFamily: GlobalFonts.Inter.Regular,
    fontSize: 14,
    color: 'rgba(255,255,255,0.5)',
    marginBottom: 4,
  },
  title: {
    fontFamily: GlobalFonts.Montserrat.Bold,
    fontSize: 28,
    color: WHITE,
  },
  profileBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: TEAL,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInitial: {
    fontFamily: GlobalFonts.Montserrat.Bold,
    fontSize: 17,
    color: WHITE,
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
    marginBottom: 24,
    gap: 12,
  },
  searchDotWrap: {
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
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
    fontFamily: GlobalFonts.Inter.Regular,
    fontSize: 14,
    color: 'rgba(255,255,255,0.35)',
  },
  quickRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 32,
  },
  quickBtn: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 8,
  },
  quickIconBg: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  quickIcon: {
    fontSize: 20,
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
    fontSize: 16,
    color: WHITE,
    marginBottom: 14,
  },
  rideScroll: {
    marginBottom: 32,
    marginHorizontal: -24,
    paddingHorizontal: 24,
  },
  rideCard: {
    width: (width - 80) / 3,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 18,
    padding: 14,
    marginRight: 12,
  },
  rideCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  rideIcon: {
    fontSize: 28,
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
    fontSize: 14,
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
    padding: 14,
    marginBottom: 10,
    gap: 14,
  },
  placeIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeIcon: {
    fontSize: 18,
  },
  placeInfo: {
    flex: 1,
  },
  placeLabel: {
    fontFamily: GlobalFonts.Inter.SemiBold,
    fontSize: 14,
    color: WHITE,
    marginBottom: 2,
  },
  placeAddress: {
    fontFamily: GlobalFonts.Inter.Regular,
    fontSize: 12,
    color: 'rgba(255,255,255,0.4)',
  },
  placeArrow: {
    fontFamily: GlobalFonts.Inter.Bold,
    fontSize: 22,
    color: 'rgba(255,255,255,0.3)',
  },
});
