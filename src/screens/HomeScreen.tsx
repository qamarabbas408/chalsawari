import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { MapView, Camera, UserLocation } from '@rnmapbox/maps';
import Sidebar from '../components/Sidebar';
import RideSheet from '../components/RideSheet';

const ORANGE = '#f97316';
const WHITE = '#FFFFFF';

export default function HomeScreen() {
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [selectingMode, setSelectingMode] = useState(false);
  const [pickup, setPickup] = useState('Current Location');
  const [destination, setDestination] = useState('');
  const [markerCoord, setMarkerCoord] = useState<[number, number]>([67.0011, 24.8607]);
  const cameraRef = useRef<Camera>(null);

  const handlePickupPress = useCallback(() => {
    setSelectingMode(true);
  }, []);

  const handleDestinationPress = useCallback(() => {
    setSelectingMode(true);
  }, []);

  const handleConfirmLocation = useCallback((location: string) => {
    setPickup(location);
    setSelectingMode(false);
  }, []);

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        styleURL="mapbox://styles/mapbox/streets-v12"
      >
        <Camera
          ref={cameraRef}
          zoomLevel={14}
          centerCoordinate={[67.0011, 24.8607]}
        />
        <UserLocation visible />
      </MapView>

      {selectingMode && (
        <View style={styles.dropPinContainer} pointerEvents="none">
          <View style={styles.dropPinCircle}>
            <View style={styles.dropPinInner} />
          </View>
          <View style={styles.dropPinStem} />
        </View>
      )}

      <Sidebar isVisible={sidebarVisible} onClose={() => setSidebarVisible(false)} />
      <TouchableOpacity style={styles.hamburgerButton} onPress={() => setSidebarVisible(true)}>
        <Text style={styles.hamburgerText}>☰</Text>
      </TouchableOpacity>

      <RideSheet
        pickup={pickup}
        destination={destination}
        onPickupPress={handlePickupPress}
        onDestinationPress={handleDestinationPress}
        onConfirmLocation={handleConfirmLocation}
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
  hamburgerButton: {
    position: 'absolute',
    top: 56,
    left: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  hamburgerText: {
    fontSize: 20,
    color: WHITE,
  },
  dropPinContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 50,
  },
  dropPinCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: ORANGE,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: WHITE,
  },
  dropPinInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: WHITE,
  },
  dropPinStem: {
    width: 3,
    height: 20,
    backgroundColor: ORANGE,
  },
});
