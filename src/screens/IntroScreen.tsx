import React, { useRef, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Text,
  AppState,
  TouchableOpacity,
  Image,
  Dimensions,
  Platform,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import LottieView from 'lottie-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import GlobalFonts from '../styles/GlobalFonts';
import AppColors from '../styles/AppColors';
import { useFocusEffect } from '@react-navigation/native';
import { handleNavigationTo } from '../utils/AppUtils';

const { width, height } = Dimensions.get('window');

const ORANGE = '#f97316';
const WHITE = '#FFFFFF';

const FEATURES = [
  { icon: '⚡', label: 'Fast pickup' },
  { icon: '🛡️', label: 'Verified drivers' },
  { icon: '💰', label: 'Fair pricing' },
];

export default function IntroScreen({ navigation }: any) {
  const animationRef = useRef<LottieView>(null);
  const appState = useRef(AppState.currentState);
  const pressed = useRef(false);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
        animationRef.current?.play();
      } else if (nextAppState.match(/inactive|background/)) {
        animationRef.current?.pause();
      }
      appState.current = nextAppState;
    });
    return () => subscription.remove();
  }, []);

  useFocusEffect(
    useCallback(() => {
      animationRef.current?.play();
      return () => animationRef.current?.pause();
    }, []),
  );

  const handlePress = () => {
    if (pressed.current) return;
    pressed.current = true;
    handleNavigationTo(navigation, 'Auth');
  };

  return (
    <View style={styles.container}>
      <LottieView
        ref={animationRef}
        source={require('../assets/animations/intro-car.json')}
        style={styles.background}
        autoPlay
        loop
        resizeMode="cover"
      />

      <LinearGradient
        colors={[
          'rgba(15,23,42,0.7)',
          'rgba(88,28,135,0.85)',
          'rgba(88,28,135,0.95)',
          'rgba(15,23,42,0.98)',
        ]}
        locations={[0, 0.3, 0.6, 1]}
        style={styles.overlay}
      />

      <View style={styles.topSection}>
        <View style={[styles.badge, { marginTop: insets.top + 16 }]}>
          <Text style={styles.badgeText}>🚗</Text>
        </View>
      </View>

      <View style={styles.middleSection}>
        <Image
          source={require('../assets/chal-sawari-logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.tagline}>Your ride. Your city. Anytime.</Text>

        <View style={styles.featureRow}>
          {FEATURES.map((f, i) => (
            <View key={i} style={styles.featureChip}>
              <Text style={styles.featureIcon}>{f.icon}</Text>
              <Text style={styles.featureLabel}>{f.label}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={[styles.bottomSection, { paddingBottom: insets.bottom + 24 }]}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handlePress}
          style={styles.button}
        >
          <Text style={styles.buttonText}>Get Started</Text>
          <Text style={styles.buttonArrow}>  →</Text>
        </TouchableOpacity>

        <Text style={styles.footer}>
          By continuing, you agree to our{' '}
          <Text style={styles.footerLink}>Terms</Text> &{' '}
          <Text style={styles.footerLink}>Privacy Policy</Text>
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.gradientDarkNavy,
  },
  background: {
    ...StyleSheet.absoluteFillObject,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  topSection: {
    alignItems: 'center',
  },
  badge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 24,
  },
  middleSection: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  logo: {
    width: width * 0.75,
    height: 80,
    marginBottom: 16,
    alignSelf: 'center',
  },
  tagline: {
    fontFamily: GlobalFonts.Inter.Regular,
    fontSize: 17,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 40,
    letterSpacing: 0.5,
  },
  featureRow: {
    flexDirection: 'row',
    gap: 12,
  },
  featureChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 24,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    gap: 6,
  },
  featureIcon: {
    fontSize: 14,
  },
  featureLabel: {
    fontFamily: GlobalFonts.Inter.Medium,
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
  },
  bottomSection: {
    paddingHorizontal: 28,
  },
  button: {
    backgroundColor: ORANGE,
    borderRadius: 16,
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    ...Platform.select({
      ios: {
        shadowColor: ORANGE,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.4,
        shadowRadius: 16,
      },
      android: {
        elevation: 10,
      },
    }),
  },
  buttonText: {
    fontFamily: GlobalFonts.Montserrat.Bold,
    fontSize: 17,
    color: WHITE,
    letterSpacing: 0.3,
  },
  buttonArrow: {
    fontSize: 17,
    color: WHITE,
    fontFamily: GlobalFonts.Montserrat.Bold,
  },
  footer: {
    fontFamily: GlobalFonts.Inter.Regular,
    fontSize: 11,
    color: 'rgba(255,255,255,0.35)',
    textAlign: 'center',
  },
  footerLink: {
    color: 'rgba(255,255,255,0.6)',
    fontFamily: GlobalFonts.Inter.SemiBold,
  },
});
