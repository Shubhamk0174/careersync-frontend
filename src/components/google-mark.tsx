import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

export function GoogleMark({ size = 24 }: { size?: number }) {
  return (
    <View style={[styles.badge, { width: size + 2, height: size + 2 }]}>
      <Image
        source={require('@/assets/images/google-icon.png')}
        contentFit="contain"
        style={{ width: size, height: size }}
        accessible={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
