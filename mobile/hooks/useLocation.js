import { useState, useCallback } from 'react';
import * as Location from 'expo-location';
import { Alert, Linking, Platform } from 'react-native';

/**
 * Maps a LocationGeocodedAddress from expo-location into the shape
 * expected by the address form fields.
 */
export function mapGeocodeToForm(geocode) {
  const streetParts = [geocode.streetNumber, geocode.street].filter(Boolean);
  const addressLine1 = streetParts.length > 0 ? streetParts.join(' ') : (geocode.name || '');

  // Use district or subregion as the secondary address line (area / locality)
  const addressLine2Parts = [geocode.subregion, geocode.district].filter(
    (v) => v && v !== geocode.city && v !== geocode.region
  );
  const addressLine2 = addressLine2Parts[0] || '';

  return {
    addressLine1: addressLine1.trim(),
    addressLine2: addressLine2.trim(),
    city: (geocode.city || geocode.subregion || '').trim(),
    state: (geocode.region || '').trim(),
    pincode: (geocode.postalCode || '').replace(/\s/g, ''),
    country: (geocode.country || 'India').trim(),
  };
}

export function useCurrentLocation() {
  const [locating, setLocating] = useState(false);

  const requestLocation = useCallback(async ({ onSuccess, onError } = {}) => {
    setLocating(true);
    try {
      // Check existing permission before requesting to avoid unnecessary prompts
      const { status: existing, canAskAgain } = await Location.getForegroundPermissionsAsync();

      let finalStatus = existing;

      if (existing !== Location.PermissionStatus.GRANTED) {
        if (!canAskAgain) {
          // Permanently denied — direct user to device settings
          Alert.alert(
            'Location Permission Blocked',
            'Location access is permanently denied. Please open Settings and enable it for ShopApp.',
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Open Settings',
                onPress: () => Linking.openSettings(),
              },
            ]
          );
          return;
        }

        const { status: requested } = await Location.requestForegroundPermissionsAsync();
        finalStatus = requested;
      }

      if (finalStatus !== Location.PermissionStatus.GRANTED) {
        onError?.('Location permission denied. Please allow access to auto-fill your address.');
        return;
      }

      // Fetch GPS coordinates with balanced accuracy (fast + reasonably precise)
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const { latitude, longitude } = position.coords;

      // Reverse geocode to a human-readable address
      const results = await Location.reverseGeocodeAsync({ latitude, longitude });

      if (!results || results.length === 0) {
        onError?.('Could not determine address for your current location. Please fill it in manually.');
        return;
      }

      onSuccess?.({
        coords: { latitude, longitude },
        geocode: results[0],
        formFields: mapGeocodeToForm(results[0]),
      });
    } catch (err) {
      if (
        err.code === 'ERR_LOCATION_SERVICES_DISABLED' ||
        err.message?.includes('Location services are disabled')
      ) {
        Alert.alert(
          'Location Services Off',
          'Your device location services are turned off. Please enable them to use this feature.',
          [
            { text: 'Cancel', style: 'cancel' },
            ...(Platform.OS === 'ios'
              ? [{ text: 'Open Settings', onPress: () => Linking.openURL('App-Prefs:Privacy&path=LOCATION') }]
              : []),
          ]
        );
      } else {
        onError?.(err.message || 'Unable to fetch location. Please try again.');
      }
    } finally {
      setLocating(false);
    }
  }, []);

  return { locating, requestLocation };
}
