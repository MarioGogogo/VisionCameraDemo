/**
 * VisionCamera Demo - 仿微信扫码
 * @format
 */

import { useState, useEffect, useRef } from 'react';
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
  useCodeScanner,
} from 'react-native-vision-camera';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Alert,
  Animated,
  Dimensions,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
  Easing,
  Linking,
  Clipboard,
} from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SCAN_AREA_SIZE = SCREEN_WIDTH * 0.65;

function App() {
  const isDarkMode = useColorScheme() === 'dark';

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <AppContent />
    </SafeAreaProvider>
  );
}

// 扫描框组件
function ScanFrame() {
  const scanLineAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(scanLineAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(scanLineAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [scanLineAnim]);

  const translateY = scanLineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, SCAN_AREA_SIZE - 4],
  });

  return (
    <View style={scanStyles.container}>
      {/* 四个角 */}
      <View style={[scanStyles.corner, scanStyles.topLeft]} />
      <View style={[scanStyles.corner, scanStyles.topRight]} />
      <View style={[scanStyles.corner, scanStyles.bottomLeft]} />
      <View style={[scanStyles.corner, scanStyles.bottomRight]} />

      {/* 扫描线 */}
      <Animated.View
        style={[
          scanStyles.scanLine,
          { transform: [{ translateY }] },
        ]}
      />
    </View>
  );
}

const scanStyles = StyleSheet.create({
  container: {
    width: SCAN_AREA_SIZE,
    height: SCAN_AREA_SIZE,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderColor: '#07C160',
    borderWidth: 3,
  },
  topLeft: {
    top: 0,
    left: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
  topRight: {
    top: 0,
    right: 0,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderRightWidth: 0,
    borderTopWidth: 0,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderLeftWidth: 0,
    borderTopWidth: 0,
  },
  scanLine: {
    position: 'absolute',
    left: 4,
    right: 4,
    height: 2,
    backgroundColor: '#07C160',
    shadowColor: '#07C160',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
  },
});

function AppContent() {
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [lastScannedCode, setLastScannedCode] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const device = useCameraDevice('back');
  const { hasPermission, requestPermission } = useCameraPermission();
  const insets = useSafeAreaInsets();

  const codeScanner = useCodeScanner({
    codeTypes: ['qr', 'ean-13', 'code-128', 'code-39', 'upc-e', 'pdf-417'],
    onCodeScanned: (codes) => {
      if (isScanning) return;
      setIsScanning(true);

      const values = codes
        .map((code) => code.value)
        .filter((v): v is string => v != null);

      if (values.length > 0) {
        // 扫到码后自动返回并显示结果
        setLastScannedCode(values[0]);
        setIsCameraActive(false);
      }

      setTimeout(() => setIsScanning(false), 500);
    },
  });

  const handleOpenCamera = async () => {
    if (!hasPermission) {
      const granted = await requestPermission();
      if (!granted) {
        Alert.alert('权限被拒绝', '需要相机权限才能使用扫码功能');
        return;
      }
    }
    setIsCameraActive(true);
  };

  const handleCloseCamera = () => {
    setIsCameraActive(false);
  };

  const handleCopyResult = () => {
    if (lastScannedCode) {
      Clipboard.setString(lastScannedCode);
      Alert.alert('已复制', '扫描结果已复制到剪贴板');
    }
  };

  const handleOpenLink = () => {
    if (lastScannedCode && (lastScannedCode.startsWith('http://') || lastScannedCode.startsWith('https://'))) {
      Linking.openURL(lastScannedCode);
    } else {
      Alert.alert('提示', '该内容不是有效链接');
    }
  };

  // 扫码界面
  if (isCameraActive && device) {
    return (
      <View style={styles.cameraContainer}>
        <Camera
          style={StyleSheet.absoluteFill}
          device={device}
          isActive={isCameraActive}
          codeScanner={codeScanner}
          onError={(error) => {
            console.error('Camera Error:', error);
            Alert.alert('相机错误', `${error.code}: ${error.message}`);
            setIsCameraActive(false);
          }}
        />

        {/* 半透明遮罩 */}
        <View style={styles.overlay}>
          <View style={styles.overlayTop} />
          <View style={styles.overlayMiddle}>
            <View style={styles.overlaySide} />
            <ScanFrame />
            <View style={styles.overlaySide} />
          </View>
          <View style={styles.overlayBottom}>
            <Text style={styles.tipText}>将二维码/条码放入框内，即可自动扫描</Text>
          </View>
        </View>

        {/* 顶部栏 */}
        <View style={[styles.topBar, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity onPress={handleCloseCamera} style={styles.backButton}>
            <Text style={styles.backButtonText}>✕</Text>
          </TouchableOpacity>
          <Text style={styles.titleText}>扫一扫</Text>
          <View style={styles.placeholder} />
        </View>
      </View>
    );
  }

  // 主界面
  return (
    <View style={styles.container}>
      <View style={styles.mainContent}>
        <TouchableOpacity style={styles.scanButton} onPress={handleOpenCamera}>
          <View style={styles.scanIconContainer}>
            <Text style={styles.scanIcon}>📷</Text>
          </View>
          <Text style={styles.scanButtonText}>扫一扫</Text>
        </TouchableOpacity>

        {/* 扫描结果显示区域 */}
        {lastScannedCode && (
          <View style={styles.resultContainer}>
            <Text style={styles.resultLabel}>扫描结果</Text>
            <View style={styles.resultBox}>
              <Text style={styles.resultText} numberOfLines={3}>
                {lastScannedCode}
              </Text>
            </View>
            <View style={styles.resultActions}>
              <TouchableOpacity style={styles.actionButton} onPress={handleCopyResult}>
                <Text style={styles.actionButtonText}>复制</Text>
              </TouchableOpacity>
              {(lastScannedCode.startsWith('http://') || lastScannedCode.startsWith('https://')) && (
                <TouchableOpacity style={[styles.actionButton, styles.actionButtonPrimary]} onPress={handleOpenLink}>
                  <Text style={[styles.actionButtonText, styles.actionButtonTextPrimary]}>打开链接</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  mainContent: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 120,
  },
  scanButton: {
    alignItems: 'center',
  },
  scanIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#07C160',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#07C160',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  scanIcon: {
    fontSize: 36,
  },
  scanButtonText: {
    marginTop: 12,
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  resultContainer: {
    marginTop: 40,
    width: SCREEN_WIDTH - 48,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  resultLabel: {
    fontSize: 14,
    color: '#999',
    marginBottom: 8,
  },
  resultBox: {
    backgroundColor: '#f8f8f8',
    borderRadius: 8,
    padding: 12,
    minHeight: 60,
  },
  resultText: {
    fontSize: 15,
    color: '#333',
    lineHeight: 22,
  },
  resultActions: {
    flexDirection: 'row',
    marginTop: 16,
    gap: 12,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
  },
  actionButtonPrimary: {
    backgroundColor: '#07C160',
  },
  actionButtonText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  actionButtonTextPrimary: {
    color: '#fff',
  },
  cameraContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  overlayTop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  overlayMiddle: {
    flexDirection: 'row',
  },
  overlaySide: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  overlayBottom: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    paddingTop: 24,
  },
  tipText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '300',
  },
  titleText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  placeholder: {
    width: 40,
  },
});

export default App;
