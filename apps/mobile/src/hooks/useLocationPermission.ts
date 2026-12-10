import { useState, useCallback } from 'react';
import { Platform, PermissionsAndroid, Alert } from 'react-native';

export interface PermissionStatusState {
  locationGranted: boolean;
  notificationsGranted: boolean;
  permissionDenied: boolean;
}

export const useLocationPermission = () => {
  const [hasPermission, setHasPermission] = useState<boolean>(false);
  const [hasNotificationPermission, setHasNotificationPermission] = useState<boolean>(false);
  const [permissionDenied, setPermissionDenied] = useState<boolean>(false);

  const requestPermission = useCallback(async (role: 'CUSTOMER' | 'PROVIDER' = 'CUSTOMER'): Promise<boolean> => {
    if (Platform.OS === 'ios') {
      // iOS runtime prompts are triggered by Geolocation.requestAuthorization() / PushNotificationIOS
      setHasPermission(true);
      setHasNotificationPermission(true);
      setPermissionDenied(false);
      return true;
    }

    try {
      const rationaleMessage =
        role === 'PROVIDER'
          ? 'EcivreS needs precise foreground location to match you with nearby instant service requests and share arrival ETA once you accept.'
          : 'EcivreS uses your location to show verified nearby professionals and verify your service address.';

      const locationGranted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: 'EcivreS Location Access',
          message: rationaleMessage,
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Use Manual Address',
          buttonPositive: 'Allow Location',
        },
      );

      let notificationsGranted = true;
      const apiLevel = typeof Platform.Version === 'number' ? Platform.Version : Number(Platform.Version) || 0;
      if (apiLevel >= 33 && (PermissionsAndroid.PERMISSIONS as any).POST_NOTIFICATIONS) {
        const notifResult = await PermissionsAndroid.request(
          (PermissionsAndroid.PERMISSIONS as any).POST_NOTIFICATIONS,
          {
            title: 'Urgent Job & Booking Alerts',
            message: 'Allow high-priority notifications so you never miss incoming dispatch requests or provider arrival updates.',
            buttonPositive: 'Allow Alerts',
            buttonNegative: 'Skip',
          },
        );
        notificationsGranted = notifResult === PermissionsAndroid.RESULTS.GRANTED;
      }

      const granted = locationGranted === PermissionsAndroid.RESULTS.GRANTED;
      setHasPermission(granted);
      setHasNotificationPermission(notificationsGranted);
      setPermissionDenied(!granted);

      if (!granted) {
        Alert.alert(
          'Manual Address Fallback Active',
          'Location permission was declined. You can search, drop a map pin, or pick a saved address instead.',
        );
      }
      return granted;
    } catch {
      setHasPermission(false);
      setPermissionDenied(true);
      return false;
    }
  }, []);

  return {
    hasPermission,
    hasNotificationPermission,
    permissionDenied,
    requestPermission,
  };
};
