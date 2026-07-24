import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
  TouchableWithoutFeedback,
  Platform,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import GlobalFonts from '../styles/GlobalFonts';

const { width } = Dimensions.get('window');
const SIDEBAR_WIDTH = width * 0.78;
const ORANGE = '#f97316';
const TEAL = '#00635A';
const WHITE = '#FFFFFF';

const MENU_ITEMS = [
  { icon: '👤', label: 'My Profile', screen: 'Profile' },
  { icon: '📋', label: 'My Trips', screen: 'Trips' },
  { icon: '💳', label: 'Payment', screen: 'Payment' },
  { icon: '🎁', label: 'Rewards', screen: 'Rewards' },
  { icon: '⚙️', label: 'Settings', screen: 'Settings' },
  { icon: '❓', label: 'Help & Support', screen: 'Help' },
];

interface SidebarProps {
  isVisible: boolean;
  onClose: () => void;
  onNavigate?: (screen: string) => void;
}

export default function Sidebar({ isVisible, onClose, onNavigate }: SidebarProps) {
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(-SIDEBAR_WIDTH)).current;
  const overlayOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isVisible) {
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          damping: 20,
          stiffness: 200,
        }),
        Animated.timing(overlayOpacity, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: -SIDEBAR_WIDTH,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(overlayOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isVisible]);

  return (
    <View style={styles.root} pointerEvents={isVisible ? 'auto' : 'none'}>
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View style={[styles.overlay, { opacity: overlayOpacity }]} />
      </TouchableWithoutFeedback>

      <Animated.View style={[styles.sidebar, { transform: [{ translateX: slideAnim }], paddingTop: insets.top + 20 }]}>
        <View style={styles.profileSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>Q</Text>
          </View>
          <Text style={styles.userName}>Qamar Abbas</Text>
          <Text style={styles.userPhone}>+92 300 1234567</Text>

          <View style={styles.ratingRow}>
            <Text style={styles.ratingStar}>⭐</Text>
            <Text style={styles.ratingText}>4.8</Text>
            <View style={styles.ratingDivider} />
            <Text style={styles.tripsText}>127 trips</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.menuSection}>
          {MENU_ITEMS.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={styles.menuItem}
              activeOpacity={0.6}
              onPress={() => {
                onClose();
                onNavigate?.(item.screen);
              }}
            >
              <Text style={styles.menuIcon}>{item.icon}</Text>
              <Text style={styles.menuLabel}>{item.label}</Text>
              <Text style={styles.menuArrow}>›</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.divider} />

        <TouchableOpacity style={styles.logoutBtn} activeOpacity={0.6} onPress={onClose}>
          <Text style={styles.logoutIcon}>🚪</Text>
          <Text style={styles.logoutText}>Log out</Text>
        </TouchableOpacity>

        <View style={styles.footerSection}>
          <Text style={styles.footerVersion}>v1.0.0</Text>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  sidebar: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: SIDEBAR_WIDTH,
    height: '100%',
    backgroundColor: '#0f172a',
    borderRightWidth: 1,
    borderRightColor: 'rgba(255,255,255,0.08)',
    paddingBottom: 20,
  },
  profileSection: {
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: TEAL,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  avatarText: {
    fontFamily: GlobalFonts.Montserrat.Bold,
    fontSize: 26,
    color: WHITE,
  },
  userName: {
    fontFamily: GlobalFonts.Montserrat.Bold,
    fontSize: 20,
    color: WHITE,
    marginBottom: 4,
  },
  userPhone: {
    fontFamily: GlobalFonts.Inter.Regular,
    fontSize: 13,
    color: 'rgba(255,255,255,0.45)',
    marginBottom: 14,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ratingStar: {
    fontSize: 13,
  },
  ratingText: {
    fontFamily: GlobalFonts.Inter.SemiBold,
    fontSize: 13,
    color: WHITE,
  },
  ratingDivider: {
    width: 1,
    height: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginHorizontal: 4,
  },
  tripsText: {
    fontFamily: GlobalFonts.Inter.Regular,
    fontSize: 13,
    color: 'rgba(255,255,255,0.5)',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginHorizontal: 24,
    marginVertical: 8,
  },
  menuSection: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 12,
    gap: 14,
  },
  menuIcon: {
    fontSize: 20,
    width: 28,
    textAlign: 'center',
  },
  menuLabel: {
    flex: 1,
    fontFamily: GlobalFonts.Inter.Medium,
    fontSize: 15,
    color: 'rgba(255,255,255,0.85)',
  },
  menuArrow: {
    fontFamily: GlobalFonts.Inter.Bold,
    fontSize: 20,
    color: 'rgba(255,255,255,0.25)',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    gap: 14,
  },
  logoutIcon: {
    fontSize: 20,
    width: 28,
    textAlign: 'center',
  },
  logoutText: {
    fontFamily: GlobalFonts.Inter.Medium,
    fontSize: 15,
    color: '#ef4444',
  },
  footerSection: {
    position: 'absolute',
    bottom: 20,
    left: 24,
  },
  footerVersion: {
    fontFamily: GlobalFonts.Inter.Regular,
    fontSize: 12,
    color: 'rgba(255,255,255,0.2)',
  },
});
