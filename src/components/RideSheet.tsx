import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import BottomSheet, { BottomSheetScrollView } from '@gorhom/bottom-sheet';

const ORANGE = '#f97316';
const WHITE = '#FFFFFF';
const TEAL = '#00635A';

type SheetMode = 'idle' | 'selectingPickup' | 'selectingDestination';

interface RideSheetProps {
  pickup: string;
  destination: string;
  onPickupPress: () => void;
  onDestinationPress: () => void;
  onConfirmLocation: (location: string) => void;
}

export default function RideSheet({
  pickup,
  destination,
  onPickupPress,
  onDestinationPress,
  onConfirmLocation,
}: RideSheetProps) {
  const [mode, setMode] = useState<SheetMode>('idle');
  const [searchText, setSearchText] = useState('');

  const snapPoints = useMemo(() => ['22%', '72%'], []);

  const handleSheetChange = useCallback((index: number) => {
    if (index === 0) setMode('idle');
  }, []);

  const handlePickupTap = () => {
    setMode('selectingPickup');
    onPickupPress();
  };

  const handleDestinationTap = () => {
    setMode('selectingDestination');
    onDestinationPress();
  };

  const handleSearchSubmit = () => {
    if (searchText.trim()) {
      onConfirmLocation(searchText.trim());
      setSearchText('');
      setMode('idle');
    }
  };

  const RECENT_PLACES = [
    { icon: '🏠', label: 'Home', address: '123 Main Street, Gulshan' },
    { icon: '💼', label: 'Office', address: '456 Business Ave, Clifton' },
    { icon: '🛒', label: 'Mall', address: 'Dolmen City Mall' },
    { icon: '✈️', label: 'Airport', address: 'Jinnah International' },
  ];

  const isSelecting = mode === 'selectingPickup' || mode === 'selectingDestination';

  return (
    <BottomSheet
      snapPoints={snapPoints}
      index={0}
      onChange={handleSheetChange}
      enablePanDownToClose={false}
      handleIndicatorStyle={styles.indicator}
      backgroundStyle={styles.background}
      containerStyle={styles.container}
    >
      <BottomSheetScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {isSelecting ? (
          <View style={styles.selectSection}>
            <View style={styles.searchRow}>
              <View style={styles.searchDot} />
              <TextInput
                style={styles.searchInput}
                placeholder={mode === 'selectingPickup' ? 'Enter pickup location...' : 'Where to?'}
                placeholderTextColor="rgba(255,255,255,0.35)"
                value={searchText}
                onChangeText={setSearchText}
                onSubmitEditing={handleSearchSubmit}
                returnKeyType="search"
                autoFocus
              />
            </View>
            <TouchableOpacity style={styles.confirmButton} onPress={handleSearchSubmit}>
              <Text style={styles.confirmText}>Confirm Location</Text>
            </TouchableOpacity>
            <Text style={styles.recentTitle}>Saved Places</Text>
            {RECENT_PLACES.map((place, idx) => (
              <TouchableOpacity
                key={idx}
                style={styles.recentItem}
                onPress={() => {
                  onConfirmLocation(place.label);
                  setMode('idle');
                }}
              >
                <View style={styles.recentDot}>
                  <Text>{place.icon}</Text>
                </View>
                <View style={styles.recentInfo}>
                  <Text style={styles.recentLabel}>{place.label}</Text>
                  <Text style={styles.recentAddress}>{place.address}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <View style={styles.idleSection}>
            <View style={styles.pickupRow}>
              <View style={styles.dotContainer}>
                <View style={styles.pickupDot} />
                <View style={styles.dotLine} />
                <View style={styles.destDot} />
              </View>
              <View style={styles.locationColumns}>
                <TouchableOpacity style={styles.locationRow} onPress={handlePickupTap}>
                  <Text style={styles.locationLabel}>Pickup</Text>
                  <Text style={styles.locationText} numberOfLines={1}>{pickup}</Text>
                </TouchableOpacity>
                <View style={styles.divider} />
                <TouchableOpacity style={styles.locationRow} onPress={handleDestinationTap}>
                  <Text style={styles.locationLabel}>Destination</Text>
                  <Text style={[styles.locationText, styles.destPlaceholder]} numberOfLines={1}>
                    {destination || 'Where to?'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <Text style={styles.recentTitle}>Recent Places</Text>
            {RECENT_PLACES.slice(0, 3).map((place, idx) => (
              <TouchableOpacity key={idx} style={styles.recentItem}>
                <View style={styles.recentDot}>
                  <Text>{place.icon}</Text>
                </View>
                <View style={styles.recentInfo}>
                  <Text style={styles.recentLabel}>{place.label}</Text>
                  <Text style={styles.recentAddress}>{place.address}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  container: {
    zIndex: 10,
  },
  background: {
    backgroundColor: '#0f172a',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  indicator: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  idleSection: {
    gap: 0,
  },
  pickupRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  dotContainer: {
    alignItems: 'center',
    width: 20,
    paddingTop: 4,
  },
  pickupDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: TEAL,
  },
  dotLine: {
    width: 2,
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginVertical: 4,
  },
  destDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: ORANGE,
  },
  locationColumns: {
    flex: 1,
    gap: 0,
  },
  locationRow: {
    paddingVertical: 12,
  },
  locationLabel: {
    fontFamily: 'Inter-Regular',
    fontSize: 11,
    color: 'rgba(255,255,255,0.4)',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  locationText: {
    fontFamily: 'Inter-Medium',
    fontSize: 15,
    color: WHITE,
  },
  destPlaceholder: {
    color: 'rgba(255,255,255,0.4)',
    fontFamily: 'Inter-Regular',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  selectSection: {
    gap: 16,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  searchDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: ORANGE,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Inter-Regular',
    fontSize: 15,
    color: WHITE,
    padding: 0,
  },
  confirmButton: {
    backgroundColor: ORANGE,
    borderRadius: 12,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmText: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 15,
    color: WHITE,
  },
  recentTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 13,
    color: 'rgba(255,255,255,0.5)',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 12,
  },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  recentDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentInfo: {
    flex: 1,
  },
  recentLabel: {
    fontFamily: 'Inter-Medium',
    fontSize: 14,
    color: WHITE,
    marginBottom: 2,
  },
  recentAddress: {
    fontFamily: 'Inter-Regular',
    fontSize: 12,
    color: 'rgba(255,255,255,0.4)',
  },
});
