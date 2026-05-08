import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AUTH_TOKEN_KEY, USER_DATA_KEY } from './constants';
import { User } from './types';
import { ThemeId, ThemeRuntime, getThemeRuntime, listThemes, loadSavedThemeId, saveThemeId } from './theme/themeSdk';

interface AuthContextType {
  user: User | null;
  login: (token: string, user: User) => Promise<void>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface ThemeContextType {
  theme: ThemeRuntime;
  themeId: ThemeId;
  setThemeId: (id: ThemeId) => Promise<void>;
  availableThemes: ThemeRuntime[];
  isLoading: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within a AuthProvider');
  return ctx;
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within a ThemeProvider');
  return ctx;
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themeId, setThemeIdState] = useState<ThemeId>('light');
  const [isLoading, setIsLoading] = useState(true);
  const pendingThemeChangeRef = useRef<{
    timer: ReturnType<typeof setTimeout> | null;
    latestId: ThemeId | null;
    resolvers: Array<() => void>;
  }>({ timer: null, latestId: null, resolvers: [] });

  useEffect(() => {
    let active = true;
    loadSavedThemeId()
      .then((id) => {
        if (!active) return;
        setThemeIdState(id);
      })
      .finally(() => {
        if (!active) return;
        setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      const pending = pendingThemeChangeRef.current;
      if (pending.timer) clearTimeout(pending.timer);
      pending.timer = null;
      pending.latestId = null;
      pending.resolvers = [];
    };
  }, []);

  const setThemeId = (id: ThemeId) => {
    if (id === themeId) return Promise.resolve();

    const DEBOUNCE_MS = 180;
    const pending = pendingThemeChangeRef.current;
    pending.latestId = id;

    return new Promise<void>((resolve) => {
      pending.resolvers.push(resolve);

      if (pending.timer) clearTimeout(pending.timer);
      pending.timer = setTimeout(async () => {
        const nextId = pending.latestId;
        pending.timer = null;
        pending.latestId = null;

        if (nextId != null) {
          setThemeIdState(nextId);
          try {
            await saveThemeId(nextId);
          } catch {
          }
        }

        const resolvers = pending.resolvers;
        pending.resolvers = [];
        resolvers.forEach((r) => r());
      }, DEBOUNCE_MS);
    });
  };

  const theme = useMemo(() => getThemeRuntime(themeId), [themeId]);
  const availableThemes = useMemo(() => listThemes(), []);

  return (
    <ThemeContext.Provider value={{ theme, themeId, setThemeId, availableThemes, isLoading }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const storedUser = await AsyncStorage.getItem(USER_DATA_KEY);
      const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY);
      if (storedUser && token) {
        setUser(JSON.parse(storedUser));
      }
    } catch (e) {
      console.error('Failed to load user', e);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (token: string, userData: User) => {
    await AsyncStorage.setItem(AUTH_TOKEN_KEY, token);
    await AsyncStorage.setItem(USER_DATA_KEY, JSON.stringify(userData));
    setUser(userData);
  };

  const logout = async () => {
    await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
    await AsyncStorage.removeItem(USER_DATA_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};
