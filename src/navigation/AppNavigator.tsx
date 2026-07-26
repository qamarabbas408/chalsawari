import * as React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { NavigationContainer } from '@react-navigation/native';

import SplashScreen from '../screens/Splashscreen';
import IntroScreen from '../screens/IntroScreen';
// import LoginScreen from '../screens/AuthScreen';
import AuthScreen from '../screens/AuthScreen';
import LoginScreen from '../screens/LoginScreen';
import ExploreScreen from '../screens/ExploreScreen';
import SearchScreen from '../screens/SearchScreen';
import RideRequestScreen from '../screens/RideRequestScreen';
import RideActiveScreen from '../screens/RideActiveScreen';
import LocationPickerScreen from '../screens/LocationPickerScreen';
// import BottomNavigator from './BottomNavigator';
const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{
        headerShown: false,
        animation: 'fade', // options: 'default', 'fade', 'slide_from_right', 'slide_from_left', 'slide_from_bottom'
      }}>
        {/* <Stack.Screen name="Splash" component={SplashScreen} /> */}
        {/* <Stack.Screen name="Intro" component={IntroScreen} /> */}
        {/* <Stack.Screen name="Auth" component={AuthScreen} /> */}
        {/* <Stack.Screen name="Login" component={LoginScreen} /> */}
        <Stack.Screen name="Explore" component={ExploreScreen} />
        <Stack.Screen name="Search" component={SearchScreen} options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="LocationPicker" component={LocationPickerScreen} options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="RideRequest" component={RideRequestScreen} options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="RideActive" component={RideActiveScreen} options={{ animation: 'slide_from_bottom' }} />
        {/* <Stack.Screen name="BottomTabs" component={BottomNavigator} /> */}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
