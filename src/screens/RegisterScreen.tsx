import React, { useMemo, useState } from 'react';
import { Image, View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { api } from '../services/api';
import { useAuth } from '../context';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../context';
import { Card, Screen } from '../components/Themed';
import { PrimaryButton, ThemedInput } from '../components/Controls';
import { ScreenTransition } from '../components/ScreenTransition'

const RegisterScreen = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login } = useAuth();
  const navigation = useNavigation<any>();
  const [loading, setLoading] = useState(false);
  const { theme } = useTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: { flex: 1, padding: theme.tokens.spacing.screen, justifyContent: 'center' },
        hero: { alignItems: 'center', marginBottom: 14 },
        avatar: {
          width: 56,
          height: 56,
          borderRadius: 999,
          borderWidth: theme.id === 'pixel' ? 4 : 2,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.accent,
          backgroundColor: theme.tokens.colors.surface,
          marginBottom: 10,
        },
        header: {
          fontSize: 24,
          fontWeight: '900',
          textAlign: 'center',
          color: theme.tokens.colors.text,
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
        },
        sub: { marginTop: 6, fontSize: 12, color: theme.tokens.colors.textMuted, textAlign: 'center' },
        footer: { marginTop: 16, flexDirection: 'row', justifyContent: 'center', gap: 6 },
        footerText: { color: theme.tokens.colors.textMuted },
        footerLink: { color: theme.tokens.colors.accent, fontWeight: '800' },
      }),
    [theme],
  );

  const handleRegister = async () => {
    if (!name || !email || !password) return Alert.alert('错误', '请填写完整信息');
    setLoading(true);
    try {
      const res: any = await api.auth.register({ name, email, password });
      if (res?.token && res?.user) {
        await login(res.token, res.user);
        navigation.navigate('Home');
        return;
      }
      Alert.alert('成功', '注册成功，请登录');
      navigation.replace('Login');
    } catch (e: any) {
      Alert.alert('注册失败', e?.message || '请求失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen variant="auth">
      <ScreenTransition>
        <View style={styles.container}>
          <Card style={{ padding: theme.tokens.spacing.card }}>
            <View style={styles.hero}>
              {theme.assets.profilePlaceholder ? <Image source={theme.assets.profilePlaceholder} style={styles.avatar} /> : null}
              <Text style={styles.header}>注册</Text>
              <Text style={styles.sub}>创建账号后即可评论与下载附件</Text>
            </View>

            <ThemedInput
              placeholder="昵称"
              value={name}
              onChangeText={setName}
              autoCapitalize="none"
            />
            <View style={{ height: 12 }} />
            <ThemedInput
              placeholder="邮箱"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <View style={{ height: 12 }} />
            <ThemedInput
              placeholder="密码"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            <View style={{ height: 12 }} />
            <PrimaryButton title={loading ? '注册中…' : '注册'} onPress={handleRegister} disabled={loading} />

            <View style={styles.footer}>
              <Text style={styles.footerText}>已有账号？</Text>
              <TouchableOpacity onPress={() => navigation.replace('Login')}>
                <Text style={styles.footerLink}>去登录</Text>
              </TouchableOpacity>
            </View>
          </Card>
        </View>
      </ScreenTransition>
    </Screen>
  );
};

export default RegisterScreen;
