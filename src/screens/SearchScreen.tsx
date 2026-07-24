import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Animated,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import GlobalFonts from '../styles/GlobalFonts';
import AppColors from '../styles/AppColors';

const ORANGE = '#f97316';
const WHITE = '#FFFFFF';

const RECENT_SEARCHES = [
  { icon: '🛒', label: 'Dolmen City Mall', address: 'Hyderi, Nazimabad' },
  { icon: '✈️', label: 'Jinnah International Airport', address: 'Airport Road, Malir' },
  { icon: '🏥', label: 'Aga Khan Hospital', address: 'Stadium Road, Saddar' },
];

const SAVED_PLACES = [
  { icon: '🏠', label: 'Home', address: '123 Main Street, Gulshan-e-Iqbal' },
  { icon: '💼', label: 'Work', address: '456 Business Ave, Clifton' },
];

const SUGGESTIONS = [
  { icon: '📍', label: 'Bahadurabad', address: 'Bahadurabad, Karachi' },
  { icon: '🛍️', label: 'Port Grand', address: 'Naval Colony, Karsaz' },
  { icon: '🏖️', label: 'Sea View', address: 'Clifton Beach, Phase 5' },
];

interface SearchScreenProps {
  navigation: any;
}

export default function SearchScreen({ navigation }: SearchScreenProps) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const inputRef = useRef<TextInput>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const timer = setTimeout(() => inputRef.current?.focus(), 400);
    return () => clearTimeout(timer);
  }, []);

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

  const filteredSuggestions = query.length > 0
    ? SUGGESTIONS.filter(
        s => s.label.toLowerCase().includes(query.toLowerCase()) ||
             s.address.toLowerCase().includes(query.toLowerCase()),
      )
    : SUGGESTIONS;

  return (
    <LinearGradient
      colors={AppColors.gradientStandard}
      locations={AppColors.gradientStandardLocations}
      style={styles.container}
    >
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
          <TouchableOpacity
            style={styles.backBtn}
            activeOpacity={0.7}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>

          <View style={styles.searchRow}>
            <View style={styles.searchDotWrap}>
              <Animated.View style={[styles.searchDotPulse, { transform: [{ scale: pulseAnim }], opacity: pulseAnim.interpolate({ inputRange: [1, 1.6], outputRange: [0.4, 0] }) }]} />
              <View style={styles.searchDot} />
            </View>
            <TextInput
              ref={inputRef}
              style={styles.searchInput}
              placeholder="Where are you going?"
              placeholderTextColor="rgba(255,255,255,0.35)"
              value={query}
              onChangeText={setQuery}
              returnKeyType="search"
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery('')} activeOpacity={0.7}>
                <Text style={styles.clearBtn}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {query.length === 0 && (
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
                </TouchableOpacity>
              ))}

              <Text style={styles.sectionTitle}>Recent searches</Text>
              {RECENT_SEARCHES.map((item, index) => (
                <TouchableOpacity key={index} style={styles.placeItem} activeOpacity={0.8}>
                  <View style={styles.placeIconCircle}>
                    <Text style={styles.placeIcon}>{item.icon}</Text>
                  </View>
                  <View style={styles.placeInfo}>
                    <Text style={styles.placeLabel}>{item.label}</Text>
                    <Text style={styles.placeAddress}>{item.address}</Text>
                  </View>
                  <Text style={styles.placeClock}>🕐</Text>
                </TouchableOpacity>
              ))}
            </>
          )}

          {query.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Results</Text>
              {filteredSuggestions.length === 0 && (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyIcon}>🔍</Text>
                  <Text style={styles.emptyText}>No results for "{query}"</Text>
                  <Text style={styles.emptySubtext}>Try a different search term</Text>
                </View>
              )}
              {filteredSuggestions.map((item, index) => (
                <TouchableOpacity key={index} style={styles.placeItem} activeOpacity={0.8}>
                  <View style={[styles.placeIconCircle, { backgroundColor: 'rgba(249,115,22,0.12)' }]}>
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

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  backArrow: {
    fontSize: 20,
    color: WHITE,
    fontFamily: GlobalFonts.Inter.SemiBold,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 50,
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
    fontFamily: GlobalFonts.Inter.Regular,
    fontSize: 15,
    color: WHITE,
  },
  clearBtn: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.4)',
    fontFamily: GlobalFonts.Inter.Medium,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  scroll: {
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  sectionTitle: {
    fontFamily: GlobalFonts.Montserrat.SemiBold,
    fontSize: 15,
    color: 'rgba(255,255,255,0.6)',
    marginBottom: 12,
    marginLeft: 4,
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
  placeClock: {
    fontSize: 14,
  },
  placeArrow: {
    fontFamily: GlobalFonts.Inter.Bold,
    fontSize: 22,
    color: 'rgba(255,255,255,0.3)',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyIcon: {
    fontSize: 32,
    marginBottom: 12,
  },
  emptyText: {
    fontFamily: GlobalFonts.Inter.SemiBold,
    fontSize: 15,
    color: 'rgba(255,255,255,0.6)',
    marginBottom: 4,
  },
  emptySubtext: {
    fontFamily: GlobalFonts.Inter.Regular,
    fontSize: 13,
    color: 'rgba(255,255,255,0.35)',
  },
});
