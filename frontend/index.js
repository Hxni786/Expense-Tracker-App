import 'react-native-gesture-handler';
import { registerRootComponent } from 'expo';
import { Platform } from 'react-native';

// Polyfills for certain libraries that expect a global or process object in the browser
if (Platform.OS === 'web') {
  window.global = window;
}

import App from './App';

registerRootComponent(App);
