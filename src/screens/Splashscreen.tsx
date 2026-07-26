import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Image, Animated, StyleSheet, Dimensions } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation, CommonActions } from '@react-navigation/native';
import LottieView from 'lottie-react-native';
import { recolorLottie } from '../utils/lottieUtils';
import GlobalFonts from '../styles/GlobalFonts';
import AppColors from '../styles/AppColors';

const { width } = Dimensions.get('window');

const TEAL = '#00635A';

const exploreWhite = recolorLottie(require('../assets/animations/tab-icons/explore.json'), '#FFFFFF');

export default function Splashscreen() {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(100)).current;
  const taglineAnim = useRef(new Animated.Value(0)).current;
  const cardAnim = useRef(new Animated.Value(0)).current;
  const navigation = useNavigation();
  const [showLoader, setShowLoader] = useState(false);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 1200, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 1200, useNativeDriver: true }),
    ]).start(() => {
      Animated.timing(taglineAnim, { toValue: 1, duration: 600, useNativeDriver: true }).start();
      setShowLoader(true);
      Animated.timing(cardAnim, { toValue: 1, duration: 500, useNativeDriver: true }).start();
      setTimeout(() => {
        navigation.dispatch(
          CommonActions.reset({ index: 0, routes: [{ name: 'Intro' }] })
        );
      }, 2500);
    });
  }, []);

  return (
    <View style={styles.container}>
      <Image source={require('../assets/splash-bg.png')} style={styles.background} />

      <LinearGradient
        colors={['rgba(15,23,42,0.3)', 'rgba(88,28,135,0.7)', 'rgba(15,23,42,0.9)']}
        locations={[0, 0.4, 1]}
        style={styles.gradient}
      />

      <View style={styles.contentCenter}>
        <Animated.View
          style={[styles.logoWrapper, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}
        >
          <Image
            source={require('../assets/chal-sawari-logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </Animated.View>

        <Animated.Text style={[styles.tagline, { opacity: taglineAnim }]}>
          Your ride. Your city. Anytime.
        </Animated.Text>

        {showLoader && (
          <Animated.View style={[styles.compassContainer, { opacity: taglineAnim }]}>
            <LottieView
              source={exploreWhite}
              style={styles.compass}
              loop
              autoPlay
              resizeMode="contain"
            />
          </Animated.View>
        )}
      </View>

      <Animated.View style={[styles.bottomCard, { opacity: cardAnim, transform: [{ translateY: cardAnim.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] }]}>
        <Text style={styles.bottomCardTitle}>Chalsawari</Text>
        <Text style={styles.bottomCardSub}>Safe rides, fair prices</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.gradientDarkNavy,
  },
  background: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  gradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  contentCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  logoWrapper: {
    alignItems: 'center',
  },
  logo: {
    width: width * 0.65,
    height: 120,
  },
  tagline: {
    fontFamily: GlobalFonts.Inter.Regular,
    fontSize: 15,
    color: 'rgba(255,255,255,0.55)',
    marginTop: 8,
    marginBottom: 40,
    letterSpacing: 0.3,
  },
  compassContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  compass: {
    width: 44,
    height: 44,
  },
  bottomCard: {
    position: 'absolute',
    left: 28,
    right: 28,
    bottom: 50,
    backgroundColor: TEAL,
    borderRadius: 20,
    paddingVertical: 18,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  bottomCardTitle: {
    fontFamily: GlobalFonts.Montserrat.Bold,
    fontSize: 18,
    color: '#FFFFFF',
    marginBottom: 4,
  },
  bottomCardSub: {
    fontFamily: GlobalFonts.Inter.Regular,
    fontSize: 13,
    color: 'rgba(255,255,255,0.75)',
  },
});
