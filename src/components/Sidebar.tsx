import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Animated,
  Dimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

const WHITE = '#FFFFFF';
const TEAL = '#00635A';
const ORANGE = '#f97316';
const SIDEBAR_WIDTH = 280;

interface SidebarProps {
  isVisible: boolean;
  onClose: () => void;
}

interface NavRouteParams {
  Home?: undefined;
  Profile?: undefined;
  Wallet?: undefined;
  Trips?: undefined;
}

export default function Sidebar({ isVisible, onClose }: SidebarProps) {
  const navigation = useNavigation<NativeStackNavigationProp<NavRouteParams>>();
  const slideAnim = useState(new Animated.Value(-SIDEBAR_WIDTH))[0];

  useEffect(() => {
    if (isVisible) {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: -SIDEBAR_WIDTH,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [isVisible]);

  const handleNavigation = (screen: keyof NavRouteParams) => {
    navigation.navigate(screen);
    onClose();
  };

  return (
    <View style={StyleSheet.absoluteFillObject} pointerEvents={isVisible ? 'auto' : 'none'}>
      <TouchableOpacity
        style={StyleSheet.absoluteFillObject}
        onPress={onClose}
        activeOpacity={1}
      />
      <Animated.View style={[styles.sidebar, { transform: [{ translateX: slideAnim }] }]}>
        <View style={styles.sidebarContent}>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeX}>✕</Text>
          </TouchableOpacity>
          <View style={styles.profileSection}>
            <Image
              source={{ uri: 'https://randomuser.me/api/portraits/men/1.jpg' }}
              style={styles.profileImage}
            />
            <Text style={styles.userName}>John Doe</Text>
          </View>

          <View style={styles.navItems}>
            <TouchableOpacity style={styles.navItem} onPress={() => handleNavigation('Home')}>
              <Text style={styles.navText}>Home</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.navItem} onPress={() => handleNavigation('Profile')}>
              <Text style={styles.navText}>Profile</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.navItem} onPress={() => handleNavigation('Wallet')}>
              <Text style={styles.navText}>Wallet</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.navItem} onPress={() => handleNavigation('Trips')}>
              <Text style={styles.navText}>Trips</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: SIDEBAR_WIDTH,
    backgroundColor: '#0f172a',
    zIndex: 1000,
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  closeButton: {
    alignSelf: 'flex-end',
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  closeX: {
    fontSize: 16,
    color: WHITE,
    fontWeight: 'bold',
  },
  sidebarContent: {
    flex: 1,
  },
  profileSection: {
    alignItems: 'center',
    marginBottom: 40,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  profileImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginBottom: 12,
  },
  userName: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    color: WHITE,
  },
  navItems: {
    marginTop: 20,
  },
  navItem: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    marginBottom: 12,
  },
  navText: {
    fontSize: 16,
    fontFamily: 'Inter-Medium',
    color: WHITE,
  },
});
