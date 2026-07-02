import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import GlobalFonts from '../styles/GlobalFonts';
import AppColors from '../styles/AppColors';

const WHITE = '#FFFFFF';

export default function WalletScreen() {
  return (
    <LinearGradient
      colors={AppColors.gradientStandard}
      locations={AppColors.gradientStandardLocations}
      style={styles.container}
    >
      <View style={styles.content}>
        <Text style={styles.title}>Wallet</Text>
        <Text style={styles.balance}>$0.00</Text>
        <Text style={styles.subtitle}>No payment methods added</Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  title: {
    fontFamily: GlobalFonts.Montserrat.Bold,
    fontSize: 22,
    color: WHITE,
    marginBottom: 8,
  },
  balance: {
    fontFamily: GlobalFonts.Montserrat.Bold,
    fontSize: 40,
    color: WHITE,
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: GlobalFonts.Inter.Regular,
    fontSize: 14,
    color: 'rgba(255,255,255,0.5)',
  },
});
