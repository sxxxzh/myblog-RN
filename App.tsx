import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AuthProvider, ThemeProvider, useAuth, useTheme } from './src/context';
import HomeScreen from './src/screens/HomeScreen';
import PostDetailScreen from './src/screens/PostDetailScreen';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import TodosScreen from './src/screens/TodosScreen';
import GuestbookScreen from './src/screens/GuestbookScreen';
import ToolsScreen from './src/screens/ToolsScreen';
import ChatHomeScreen from './src/screens/ChatHomeScreen';
import ChatRoomScreen from './src/screens/ChatRoomScreen';
import {
  View,
  ActivityIndicator,
  Alert,
  Linking,
  BackHandler,
  Modal,
  Pressable,
  Text,
  Platform,
  StyleSheet,
} from 'react-native';
import { HeaderMenuButton } from './src/components/HeaderMenu';
import { HeaderBrandTitle } from './src/components/HeaderBrandTitle';
import { APP_VERSION_CODE, APP_VERSION_NAME } from './src/version';
import RNBlobUtil from 'react-native-blob-util';
import { navigationRef } from './src/services/navigation'
import { InAppToastHost } from './src/components/InAppToastHost'
import { chatMessageCenter } from './src/services/chatMessageCenter'
import { Globe } from 'lucide-react-native'

const Stack = createNativeStackNavigator();

const AppNavigator = () => {
  const { isLoading, user } = useAuth();
  const { theme, isLoading: themeLoading } = useTheme();
  const checkedUpdateRef = useRef(false);
  const downloadTaskRef = useRef<any>(null);
  const [updateState, setUpdateState] = useState<{
    visible: boolean;
    title: string;
    isForce: boolean;
    received: number;
    total: number;
  }>({
    visible: false,
    title: '',
    isForce: false,
    received: 0,
    total: 0,
  });

  const styles = useMemo(
    () =>
      StyleSheet.create({
        updateBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: 18 },
        updateCard: {
          backgroundColor: theme.tokens.colors.card,
          borderRadius: theme.tokens.radii.xl,
          borderWidth: theme.effects.card.borderWidth,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          padding: 16,
          gap: 12,
          ...(theme.effects.card.shadowStyle as any),
        },
        updateTitle: {
          color: theme.tokens.colors.text,
          fontWeight: '900',
          fontSize: 14,
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
          textAlign: 'center',
        },
        updateSub: { color: theme.tokens.colors.textMuted, fontWeight: '800', textAlign: 'center' },
        progressTrack: {
          height: 10,
          borderRadius: 999,
          backgroundColor: theme.tokens.colors.surface,
          borderWidth: theme.id === 'pixel' ? 2 : 1,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          overflow: 'hidden',
        },
        progressFill: {
          height: '100%',
          backgroundColor: theme.tokens.colors.accent,
        },
        actions: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
        actionBtn: {
          paddingVertical: 10,
          paddingHorizontal: 14,
          borderRadius: theme.tokens.radii.lg,
          borderWidth: theme.id === 'pixel' ? 2 : 1,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          backgroundColor: theme.tokens.colors.surface,
        },
        actionText: { color: theme.tokens.colors.text, fontWeight: '900' },
      }),
    [theme],
  );

  const progressRatio = useMemo(() => {
    if (!updateState.visible) return 0;
    if (!updateState.total || updateState.total <= 0) return 0;
    return Math.max(0, Math.min(1, updateState.received / updateState.total));
  }, [updateState]);

  const cancelDownload = () => {
    try {
      downloadTaskRef.current?.cancel?.();
    } catch {
    }
    downloadTaskRef.current = null;
    setUpdateState({ visible: false, title: '', isForce: false, received: 0, total: 0 });
  };

  useEffect(() => {
    if (isLoading || themeLoading) return;
    if (checkedUpdateRef.current) return;
    checkedUpdateRef.current = true;

    const isJest =
      typeof process !== 'undefined' &&
      (process as any)?.env &&
      Boolean((process as any).env.JEST_WORKER_ID);
    if (isJest) return;

    const controller = new AbortController();
    const url = 'https://android.szhaovo.cn/api/versions/latest';

    const downloadAndInstall = async (apkUrl: string, latestName: string, latestCode: number, isForce: boolean, fileSize?: number) => {
      if (Platform.OS !== 'android') {
        if (apkUrl) Linking.openURL(apkUrl).catch(() => {});
        return;
      }
      if (!apkUrl) return;

      const destName = `androidBlog_v${latestName || latestCode}.apk`;
      const updateDir = `${RNBlobUtil.fs.dirs.DocumentDir}/updates`;
      const destPath = `${updateDir}/${destName}`;

      try {
        try {
          const existsDir = await RNBlobUtil.fs.exists(updateDir);
          if (!existsDir) await RNBlobUtil.fs.mkdir(updateDir);
        } catch {
        }

        const exists = await RNBlobUtil.fs.exists(destPath);
        if (exists && typeof fileSize === 'number' && fileSize > 0) {
          try {
            const stat = await RNBlobUtil.fs.stat(destPath);
            const localSize = Number((stat as any)?.size);
            if (Number.isFinite(localSize) && localSize === fileSize) {
              RNBlobUtil.android.actionViewIntent(destPath, 'application/vnd.android.package-archive');
              return;
            }
          } catch {
          }
        }
      } catch {
      }

      setUpdateState({ visible: true, title: `正在下载 v${latestName || latestCode}…`, isForce, received: 0, total: fileSize || 0 });

      try {
        const task = RNBlobUtil.config({ fileCache: true, path: destPath, overwrite: true }).fetch('GET', apkUrl);
        downloadTaskRef.current = task;

        task.progress({ count: 20 }, (received: number, total: number) => {
          setUpdateState((prev) => ({ ...prev, received: Number(received) || 0, total: Number(total) || prev.total || 0 }));
        });

        const res = await task;
        downloadTaskRef.current = null;
        setUpdateState({ visible: false, title: '', isForce: false, received: 0, total: 0 });
        const p = typeof res?.path === 'function' ? res.path() : destPath;
        RNBlobUtil.android.actionViewIntent(p, 'application/vnd.android.package-archive');
      } catch {
        downloadTaskRef.current = null;
        setUpdateState({ visible: false, title: '', isForce: false, received: 0, total: 0 });
        if (isForce) {
          Alert.alert('更新失败', '下载失败，请检查网络后重试', [
            { text: '重试', onPress: () => downloadAndInstall(apkUrl, latestName, latestCode, isForce, fileSize) },
            { text: '退出', style: 'destructive', onPress: () => BackHandler.exitApp() },
          ]);
        } else {
          Alert.alert('更新失败', '下载失败，请稍后重试', [
            { text: '取消', style: 'cancel' },
            { text: '重试', onPress: () => downloadAndInstall(apkUrl, latestName, latestCode, isForce, fileSize) },
          ]);
        }
      }
    };

    const run = async () => {
      try {
        const resp = await fetch(url, { signal: controller.signal });
        const json = await resp.json();
        const data = json?.data;
        if (!data || typeof data.version_code !== 'number') return;

        const latestCode = Number(data.version_code);
        const latestName = String(data.version_name || '');
        const apkUrl = String(data.apk_url || '');
        const notes = String(data.release_notes || '').trim();
        const isForce = Number(data.is_force_update || 0) === 1;

        if (latestCode <= APP_VERSION_CODE) return;

        if (isForce) {
          await downloadAndInstall(apkUrl, latestName, latestCode, true, Number(data.file_size) || undefined);
          return;
        }

        const title = `发现新版本 v${latestName || latestCode}`;
        const message = notes
          ? `${notes}\n\n当前版本：v${APP_VERSION_NAME} (${APP_VERSION_CODE})`
          : `当前版本：v${APP_VERSION_NAME} (${APP_VERSION_CODE})`;

        Alert.alert(title, message, [
          { text: '暂不更新', style: 'cancel' },
          {
            text: '下载更新',
            onPress: () => {
              downloadAndInstall(apkUrl, latestName, latestCode, false, Number(data.file_size) || undefined);
            },
          },
        ]);
      } catch {
      }
    };

    run();
    return () => controller.abort();
  }, [isLoading, themeLoading]);

  useEffect(() => {
    if (isLoading || themeLoading) return
    chatMessageCenter.setUser(user)
    if (user) chatMessageCenter.start()
    else chatMessageCenter.stop()
  }, [isLoading, themeLoading, user])

  if (isLoading || themeLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.tokens.colors.background }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: theme.tokens.colors.card },
          headerTintColor: theme.tokens.colors.text,
          headerTitleStyle: {
            fontWeight: '900',
            fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
          },
          headerShadowVisible: false,
          headerTitle: () => <HeaderBrandTitle />,
          headerRight: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Pressable
                onPress={() => {
                  Linking.openURL('https://www.szhaovo.cn').catch(() => {})
                }}
                hitSlop={10}
                style={{ paddingHorizontal: 10, paddingVertical: 8 }}
              >
                <Globe size={18} color={theme.tokens.colors.textMuted} />
              </Pressable>
              <HeaderMenuButton />
            </View>
          ),
          headerBackVisible: false,
          headerLeft: () => null,
          animation: 'none',
        }}
      >
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="PostDetail" component={PostDetailScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="Todos" component={TodosScreen} />
      <Stack.Screen name="Guestbook" component={GuestbookScreen} />
      <Stack.Screen name="Tools" component={ToolsScreen} />
      <Stack.Screen name="ChatHome" component={ChatHomeScreen} />
      <Stack.Screen name="ChatRoom" component={ChatRoomScreen} />
    </Stack.Navigator>

      {updateState.visible ? (
        <Modal transparent visible>
          <View style={styles.updateBackdrop}>
            <View style={styles.updateCard}>
              <Text style={styles.updateTitle}>{updateState.title}</Text>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${Math.round(progressRatio * 100)}%` }]} />
              </View>
              <Text style={styles.updateSub}>{updateState.total > 0 ? `${Math.round(progressRatio * 100)}%` : '下载中…'}</Text>
              {!updateState.isForce ? (
                <View style={styles.actions}>
                  <Pressable onPress={cancelDownload}>
                    <View style={styles.actionBtn}>
                      <Text style={styles.actionText}>取消</Text>
                    </View>
                  </Pressable>
                </View>
              ) : null}
            </View>
          </View>
        </Modal>
      ) : null}
    </>
  );
};

const App = () => {
  const isJest =
    typeof process !== 'undefined' &&
    (process as any)?.env &&
    Boolean((process as any).env.JEST_WORKER_ID);

  return (
    <ThemeProvider>
      <AuthProvider>
        <NavigationContainer {...(!isJest ? { ref: navigationRef } : {})}>
          <AppNavigator />
          <InAppToastHost />
        </NavigationContainer>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
