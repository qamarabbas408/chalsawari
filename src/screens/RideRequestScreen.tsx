import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Platform,
  Animated,
} from 'react-native';
import GlobalFonts from '../styles/GlobalFonts';

const ORANGE = '#e2984f';
const TEAL = '#5fa89c';
const WHITE = '#f7f3eb';
const BG = '#17130f';

const MOCK_BIKERS = [
  { id: 'b1', name: 'Ali', rating: '4.9', eta: '3 min', fare: 80, icon: '🏍️' },
  { id: 'b2', name: 'Karim', rating: '4.8', eta: '4 min', fare: 120, icon: '🛵' },
  { id: 'b3', name: 'Hassan', rating: '4.7', eta: '2 min', fare: 90, icon: '🏍️' },
  { id: 'b4', name: 'Zara', rating: '5.0', eta: '5 min', fare: 150, icon: '🛵' },
  { id: 'b5', name: 'Jamal', rating: '4.6', eta: '6 min', fare: 70, icon: '🏍️' },
];

export default function RideRequestScreen({ navigation, route }: any) {
  const { pickupCoord, destination, fareAmount, routeGeometry, routeDistance, routeDuration } = route.params;
  const [searching, setSearching] = useState(true);
  const [bikers, setBikers] = useState<typeof MOCK_BIKERS>([]);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 0.3, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      ]),
    );
    pulse.start();

    const timer = setTimeout(() => {
      pulse.stop();
      setSearching(false);
      setBikers(MOCK_BIKERS);
    }, 3500);

    return () => { pulse.stop(); clearTimeout(timer); };
  }, []);

  const handleAccept = (biker: typeof MOCK_BIKERS[0]) => {
    navigation.replace('RideActive', {
      pickupCoord,
      destination,
      biker,
      fareAmount,
      routeGeometry,
      routeDistance,
      routeDuration,
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Requesting Biker</Text>
        <Text style={styles.headerFare}>PKR {fareAmount}</Text>
      </View>

      {searching ? (
        <View style={styles.searchingContainer}>
          <Animated.Text style={[styles.searchingIcon, { opacity: pulseAnim }]}>🏍️</Animated.Text>
          <Text style={styles.searchingTitle}>Looking for bikers...</Text>
          <Text style={styles.searchingSub}>Within 10km of your pickup</Text>
        </View>
      ) : (
        <>
          <Text style={styles.listTitle}>Bikers nearby</Text>
          <FlatList
            data={bikers}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.bikerCard}
                activeOpacity={0.85}
                onPress={() => handleAccept(item)}
              >
                <View style={styles.bikerLeft}>
                  <View style={styles.bikerIconWrap}>
                    <Text style={styles.bikerIcon}>{item.icon}</Text>
                  </View>
                  <View style={styles.bikerInfo}>
                    <View style={styles.bikerNameRow}>
                      <Text style={styles.bikerName}>{item.name}</Text>
                      <Text style={styles.bikerRating}>⭐ {item.rating}</Text>
                    </View>
                    <Text style={styles.bikerEta}>{item.eta} away</Text>
                  </View>
                </View>
                <View style={styles.bikerRight}>
                  <Text style={styles.bikerFare}>PKR {item.fare}</Text>
                  <Text style={styles.bikerAccept}>Accept</Text>
                </View>
              </TouchableOpacity>
            )}
          />
        </>
      )}

      <TouchableOpacity
        style={styles.cancelBtn}
        activeOpacity={0.8}
        onPress={() => navigation.goBack()}
      >
        <Text style={styles.cancelBtnText}>Cancel</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(247,243,235,0.06)',
  },
  headerTitle: {
    fontFamily: GlobalFonts.Montserrat.Bold,
    fontSize: 18,
    color: WHITE,
  },
  headerFare: {
    fontFamily: GlobalFonts.Montserrat.Bold,
    fontSize: 16,
    color: ORANGE,
  },
  searchingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 80,
  },
  searchingIcon: {
    fontSize: 56,
    marginBottom: 20,
  },
  searchingTitle: {
    fontFamily: GlobalFonts.Montserrat.Bold,
    fontSize: 20,
    color: WHITE,
    marginBottom: 8,
  },
  searchingSub: {
    fontFamily: GlobalFonts.Inter.Regular,
    fontSize: 13,
    color: 'rgba(247,243,235,0.4)',
  },
  listTitle: {
    fontFamily: GlobalFonts.Montserrat.SemiBold,
    fontSize: 14,
    color: 'rgba(247,243,235,0.5)',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  listContent: {
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  bikerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(247,243,235,0.045)',
    borderWidth: 1,
    borderColor: 'rgba(247,243,235,0.08)',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
  },
  bikerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  bikerIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(247,243,235,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bikerIcon: {
    fontSize: 22,
  },
  bikerInfo: {
    flex: 1,
  },
  bikerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  bikerName: {
    fontFamily: GlobalFonts.Inter.SemiBold,
    fontSize: 15,
    color: WHITE,
  },
  bikerRating: {
    fontFamily: GlobalFonts.Inter.Medium,
    fontSize: 11,
    color: ORANGE,
  },
  bikerEta: {
    fontFamily: GlobalFonts.Inter.Regular,
    fontSize: 12,
    color: 'rgba(247,243,235,0.4)',
  },
  bikerRight: {
    alignItems: 'flex-end',
    gap: 6,
  },
  bikerFare: {
    fontFamily: GlobalFonts.Montserrat.Bold,
    fontSize: 15,
    color: WHITE,
  },
  bikerAccept: {
    fontFamily: GlobalFonts.Inter.Medium,
    fontSize: 12,
    color: TEAL,
  },
  cancelBtn: {
    alignItems: 'center',
    paddingVertical: 16,
    marginBottom: Platform.OS === 'ios' ? 34 : 16,
  },
  cancelBtnText: {
    fontFamily: GlobalFonts.Inter.Medium,
    fontSize: 15,
    color: 'rgba(247,243,235,0.5)',
  },
});
