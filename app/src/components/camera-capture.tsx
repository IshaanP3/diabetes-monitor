import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AccessibleButton } from '@/components/accessible-button';
import { colors, spacing } from '@/theme/tokens';

export function CameraCapture({
  onCaptured,
  onCancel,
}: {
  onCaptured: (uri: string) => void;
  onCancel: () => void;
}) {
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const insets = useSafeAreaInsets();
  const [ready, setReady] = useState(false);

  if (!permission?.granted) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.background,
          padding: spacing.large,
          justifyContent: 'center',
          gap: spacing.medium,
        }}
      >
        <Text
          selectable
          style={{
            color: colors.text,
            fontSize: 22,
            lineHeight: 29,
            fontWeight: '700',
            textAlign: 'center',
          }}
        >
          Camera access is optional
        </Text>
        <Text
          selectable
          style={{
            color: colors.secondaryText,
            fontSize: 17,
            lineHeight: 24,
            textAlign: 'center',
          }}
        >
          A photo can be kept with this record as supporting evidence. It remains on this device.
        </Text>
        <AccessibleButton label="Allow camera access" onPress={() => void requestPermission()} />
        <AccessibleButton label="Continue without photo" variant="secondary" onPress={onCancel} />
      </View>
    );
  }

  async function takePhoto() {
    if (!ready || !camera.current) return;
    const photo = await camera.current.takePictureAsync({ quality: 0.8 });
    if (photo?.uri) onCaptured(photo.uri);
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#000000' }}>
      <CameraView
        ref={camera}
        style={{ flex: 1 }}
        facing="back"
        mode="picture"
        onCameraReady={() => setReady(true)}
      />
      <View
        style={{
          position: 'absolute',
          left: spacing.medium,
          right: spacing.medium,
          bottom: Math.max(insets.bottom, spacing.medium),
          gap: spacing.small,
        }}
      >
        <AccessibleButton
          label="Take photo"
          icon="camera.fill"
          disabled={!ready}
          onPress={() => void takePhoto()}
        />
        <AccessibleButton label="Cancel" variant="secondary" onPress={onCancel} />
      </View>
    </View>
  );
}
