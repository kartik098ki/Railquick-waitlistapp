import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { AnimatePresence } from 'framer-motion';
import { App as CapApp } from '@capacitor/app';
import {
  supabase,
  extractUserProfile,
  syncUserProfileToSupabase,
  fetchUserProfilePhone,
  saveUserProfilePhone,
  saveUserProfileName,
  handleOAuthRedirectUrl,
  isCapacitorNative,
  updateNativeSystemBars,
} from './lib/supabase';
import { dispatchAppBack, useBackHandler } from './lib/backHandler';
import { computeAnvtCutoffState, isJourneyCompletedOrStale, isJourneyFinished } from './lib/anvtTimer';
import type {
  AppScreen,
  AppTheme,
  CartItem,
  CategoryItem,
  JourneyContext,
  OrderRecord,
  ProductItem,
  PublicConfig,
  StoreSettings,
  StoreTab,
  UserProfile,
} from './types';
import { SplashScreen } from './components/SplashScreen';
import { LoginScreen } from './components/LoginScreen';
import { PnrEntryScreen } from './components/PnrEntryScreen';
import { LiveStatusScreen } from './components/LiveStatusScreen';
import { StoreHomeScreen } from './components/StoreHomeScreen';
import { StoreClosedScreen } from './components/StoreClosedScreen';
import { ComingSoonScreen } from './components/ComingSoonScreen';
import { ContactScreen } from './components/ContactScreen';
import { CartSheet } from './components/CartSheet';
import { AccountSheet } from './components/AccountSheet';
import { ProductDetailSheet } from './components/ProductDetailSheet';
import { MaintenanceScreen } from './components/MaintenanceScreen';

const DEFAULT_STORE: StoreSettings = {
  station_code: 'ANVT',
  station_name: 'Anand Vihar Terminal',
  is_open: true,
  closed_message: 'The store was closed',
  open_hours: '06:00 AM - 11:30 PM',
  min_free_delivery: 199,
  delivery_fee: 19,
};

const DEFAULT_CONFIG: PublicConfig = {
  instagram_url: 'https://www.instagram.com/railquick/',
  support_email: 'support@railquick.in',
  support_phone: '+91 8882779769',
};

export function App() {
  const [screen, setScreen] = useState<AppScreen>('splash');
  const [previousScreen, setPreviousScreen] = useState<AppScreen>('pnr_entry');
  const [liveReturnScreen, setLiveReturnScreen] = useState<AppScreen>('pnr_entry');
  const [activeTopColor, setActiveTopColor] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [journey, setJourney] = useState<JourneyContext | null>(null);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(DEFAULT_STORE);
  const [publicConfig, setPublicConfig] = useState<PublicConfig>(DEFAULT_CONFIG);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [cart, setCart] = useState<Record<string, CartItem>>({});
  const [storeTab, setStoreTab] = useState<StoreTab>('home');
  const [appTheme, setAppTheme] = useState<AppTheme>(() => {
    try {
      return window.localStorage.getItem('rq_theme_v2') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const loadSavedJourney = useCallback((uid: string): JourneyContext | null => {
    try {
      const raw =
        window.localStorage.getItem(`rq_active_journey_${uid}`) ||
        window.localStorage.getItem('rq_active_journey_last');
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { journey?: JourneyContext; savedAt?: number };
      if (!parsed?.journey || isJourneyCompletedOrStale(parsed.journey, parsed.savedAt)) {
        window.localStorage.removeItem(`rq_active_journey_${uid}`);
        window.localStorage.removeItem('rq_active_journey_last');
        return null;
      }
      return parsed.journey;
    } catch {
      return null;
    }
  }, []);

  const persistJourney = useCallback((uid: string | undefined, next: JourneyContext | null) => {
    try {
      if (!next) {
        if (uid) window.localStorage.removeItem(`rq_active_journey_${uid}`);
        window.localStorage.removeItem('rq_active_journey_last');
      } else {
        const serialized = JSON.stringify({ journey: next, savedAt: Date.now() });
        if (uid) window.localStorage.setItem(`rq_active_journey_${uid}`, serialized);
        window.localStorage.setItem('rq_active_journey_last', serialized);
      }
    } catch {}
  }, []);

  const handleToggleTheme = (next: AppTheme) => {
    setAppTheme(next);
    try {
      window.localStorage.setItem('rq_theme_v2', next);
    } catch {}
  };
  const [accountOpen, setAccountOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(null);

  const screenRef = useRef(screen);
  screenRef.current = screen;
  const journeyRef = useRef(journey);
  journeyRef.current = journey;
  const userRef = useRef(user);
  userRef.current = user;

  // Background syncs only touch React state when the payload really changed,
  // so the big Store screen is not re-rendered for identical data (major lag source).
  const syncSigRef = useRef<Record<string, string>>({});
  const isNewPayload = (key: string, payload: unknown) => {
    let sig = '';
    try {
      sig = JSON.stringify(payload);
    } catch {
      return true;
    }
    if (syncSigRef.current[key] === sig) return false;
    syncSigRef.current[key] = sig;
    return true;
  };

  const fetchStoreStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/store-status');
      const json = await res.json();
      if (json.store && isNewPayload('store', json.store)) {
        setStoreSettings(json.store);
      }
      if (json.config && isNewPayload('config', json.config)) {
        setPublicConfig(json.config);
      }
    } catch {}
  }, []);

  const fetchCatalog = useCallback(async () => {
    try {
      const res = await fetch('/api/catalog');
      const json = await res.json();
      if (Array.isArray(json.categories) && isNewPayload('categories', json.categories)) {
        setCategories(json.categories);
      }
      if (Array.isArray(json.products) && isNewPayload('products', json.products)) {
        setProducts(json.products);
      }
    } catch {}
  }, []);

  const fetchOrders = useCallback(async (u: UserProfile) => {
    try {
      const res = await fetch('/api/orders', {
        headers: { 'x-user-id': u.id, 'x-user-email': u.email },
      });
      const json = await res.json();
      if (json.success && Array.isArray(json.orders) && isNewPayload('orders', json.orders)) {
        setOrders(json.orders);
      }
    } catch {}
  }, []);

  // Journey is "pinned" until the user changes it from the header, or the trip is really over.
  const clearSavedJourney = useCallback((uid?: string) => {
    try {
      if (uid) window.localStorage.removeItem(`rq_active_journey_${uid}`);
      window.localStorage.removeItem('rq_active_journey_last');
    } catch {}
  }, []);

  const lastJourneyResolvedAtRef = useRef(0);
  const revalidatingRef = useRef(false);
  const revalidateJourney = useCallback(async () => {
    const j = journeyRef.current;
    const u = userRef.current;
    if (!j || !u || revalidatingRef.current) return;
    if (!['store_home', 'coming_soon', 'store_closed'].includes(screenRef.current)) return;
    if (Date.now() - lastJourneyResolvedAtRef.current < 3 * 60 * 1000) return;
    revalidatingRef.current = true;
    try {
      const res = await fetch(`/api/train/${j.trainNumber}/live?date=${j.formattedDate}&exact=1`);
      const json = await res.json();
      if (!json?.success || !json.data) return;
      const d = json.data;
      const merged: JourneyContext = {
        ...j,
        statusNote: d.statusNote ?? j.statusNote,
        lastUpdate: d.lastUpdate ?? j.lastUpdate,
        currentStationCode: d.currentStationCode ?? j.currentStationCode,
        progressPercent: d.progress?.percent ?? j.progressPercent,
        timeline: d.timeline || j.timeline,
        routeStations: d.routeStations || j.routeStations,
        coachPosition: d.coachPosition ?? j.coachPosition,
        serviceability: d.serviceability || j.serviceability,
      };
      if (isJourneyFinished(merged)) {
        // Trip is over -> back to the "Delivered to your seat" PNR screen for a fresh journey
        clearSavedJourney(u.id);
        setJourney(null);
        setCart({});
        setScreen('pnr_entry');
        return;
      }
      setJourney(merged);
    } catch {
    } finally {
      revalidatingRef.current = false;
    }
  }, [clearSavedJourney]);

  // Keep the pinned journey saved while the user is inside Store / Coming Soon
  useEffect(() => {
    if (!user || !journey) return;
    if (screen !== 'store_home' && screen !== 'coming_soon' && screen !== 'store_closed') return;
    if (isJourneyFinished(journey)) return;
    persistJourney(user.id, journey);
  }, [screen, journey, user, persistJourney]);

  // Check cutoff threshold every 30s (prevents whole-tree 1-second re-renders & screen jitter!)
  useEffect(() => {
    if (screen !== 'store_home' && !cartOpen) return;
    const id = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(id);
  }, [screen, cartOpen]);

  const anvtCutoff = useMemo(() => computeAnvtCutoffState(journey, nowMs), [journey, nowMs]);

  // Bootstrap Auth fast (1.4s Splash reveal) + Stored Journey Restore + Realtime Sync
  useEffect(() => {
    let mounted = true;

    // Fire catalog & store sync immediately in background
    fetchStoreStatus();
    fetchCatalog();

    // Handle web OAuth error params if redirected back with an error
    if (!isCapacitorNative() && typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const hp = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const oauthErr =
        sp.get('error_description') ||
        hp.get('error_description') ||
        sp.get('error') ||
        hp.get('error');
      if (oauthErr) {
        try {
          window.history.replaceState({}, document.title, window.location.pathname || '/');
        } catch {}
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent('railquick:oauth-error', { detail: oauthErr }));
        }, 1500);
      }
    }

    const hasWebOAuthCallback =
      !isCapacitorNative() &&
      typeof window !== 'undefined' &&
      (window.location.search.includes('code=') ||
        window.location.hash.includes('access_token='));

    // Every app launch starts cleanly on the animated RailQuick logo splash (1.4s reveal)
    Promise.all([supabase.auth.getSession(), new Promise((r) => setTimeout(r, 1400))]).then(
      async ([sessionRes]) => {
        if (!mounted) return;
        let sessionUser = extractUserProfile(sessionRes.data?.session?.user);
        // On web OAuth return (?code=...), wait briefly for detectSessionInUrl PKCE exchange if still in flight
        if (!sessionUser && hasWebOAuthCallback) {
          for (let i = 0; i < 6 && mounted; i += 1) {
            await new Promise((r) => setTimeout(r, 400));
            const retry = await supabase.auth.getSession();
            sessionUser = extractUserProfile(retry.data?.session?.user);
            if (sessionUser) break;
          }
        }
        if (!mounted) return;
        if (sessionUser) {
          setUser(sessionUser);
          const restored = loadSavedJourney(sessionUser.id);
          if (restored) {
            setJourney(restored);
            setScreen(restored.serviceability?.isArrivingAtAnvt ? 'store_home' : 'coming_soon');
            setTimeout(() => revalidateJourney(), 1200);
          } else {
            setScreen('pnr_entry');
          }
          // Hydrate secondary user metadata in background without stalling UI transition
          syncUserProfileToSupabase(sessionUser);
          fetchUserProfilePhone(sessionUser.id).then((phone) => {
            if (phone) setUser((prev) => (prev ? { ...prev, phone } : prev));
          });
          fetchOrders(sessionUser);
        } else {
          setScreen('login');
        }
      }
    );

    let syncedUserKey = '';
    const hydrateUserSessionFast = (rawUser: any) => {
      const u = extractUserProfile(rawUser);
      if (!u) return;
      setUser(u);
      if (screenRef.current === 'login' || screenRef.current === 'splash') {
        const restored = loadSavedJourney(u.id);
        if (restored) {
          setJourney(restored);
          setScreen(restored.serviceability?.isArrivingAtAnvt ? 'store_home' : 'coming_soon');
        } else {
          setScreen('pnr_entry');
        }
      }
      // Clean ?code=... query param from Web browser URL cleanly after login
      if (!isCapacitorNative() && typeof window !== 'undefined' && window.location.search.includes('code=')) {
        try {
          window.history.replaceState({}, document.title, window.location.pathname || '/');
        } catch {}
      }
      if (syncedUserKey !== u.id) {
        syncedUserKey = u.id;
        syncUserProfileToSupabase(u);
        fetchUserProfilePhone(u.id).then((phone) => {
          if (phone) setUser((prev) => (prev ? { ...prev, phone } : prev));
        });
        fetchOrders(u);
      }
    };

    const { data: authSub } = supabase.auth.onAuthStateChange((event, session) => {
      const u = extractUserProfile(session?.user);
      if (u) {
        // Never interrupt Splash reveal animation on INITIAL_SESSION — let getSession() Promise complete 2.35s splash cleanly
        if (event === 'INITIAL_SESSION' && screenRef.current === 'splash') {
          return;
        }
        hydrateUserSessionFast(session?.user);
      } else if (event === 'SIGNED_OUT') {
        syncedUserKey = '';
        setUser(null);
        setJourney(null);
        setCart({});
        setScreen('login');
      }
    });

    // Handle Android Chrome Custom Tabs OAuth return (both deep link Intent & MainActivity loopback event)
    const processNativeAuthReturn = async (rawUrl: string) => {
      const res = await handleOAuthRedirectUrl(rawUrl);
      if (res.ok) {
        let rawUser = res.user;
        if (!rawUser) {
          const { data } = await supabase.auth.getSession();
          rawUser = data?.session?.user;
        }
        if (rawUser) {
          hydrateUserSessionFast(rawUser);
        }
      }
    };

    const onNativeAuthEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<string>).detail;
      if (typeof detail === 'string' && detail) {
        processNativeAuthReturn(detail);
      }
    };
    window.addEventListener('railquick:oauth-callback', onNativeAuthEvent);

    let capUrlHandle: { remove: () => Promise<void> } | null = null;
    let capBackHandle: { remove: () => Promise<void> } | null = null;
    if (isCapacitorNative()) {
      CapApp.getLaunchUrl()
        .then((launch) => {
          if (launch?.url) processNativeAuthReturn(launch.url);
        })
        .catch(() => {});
      CapApp.addListener('appUrlOpen', ({ url }) => {
        if (url) processNativeAuthReturn(url);
      })
        .then((h) => {
          capUrlHandle = h;
        })
        .catch(() => {});
      CapApp.addListener('backButton', () => {
        const handled = dispatchAppBack();
        if (!handled) {
          CapApp.minimizeApp().catch(() => {});
        }
      })
        .then((h) => {
          capBackHandle = h;
        })
        .catch(() => {});
    }

    // Realtime listener on Supabase store_settings + products
    const channel = supabase
      .channel('railquick-live-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'store_settings' },
        (payload) => {
          const row = payload.new as StoreSettings | undefined;
          if (row && row.station_code === 'ANVT') {
            setStoreSettings(row);
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'app_config' },
        () => {
          fetchStoreStatus();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'categories' },
        () => {
          fetchCatalog();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'products' },
        () => {
          fetchCatalog();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => {
          if (userRef.current) fetchOrders(userRef.current);
        }
      )
      .subscribe();

    // Realtime handles instant updates; this light fallback runs only while the app is visible
    const syncAll = () => {
      fetchStoreStatus();
      fetchCatalog();
      if (userRef.current) fetchOrders(userRef.current);
    };
    const pollId = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      syncAll();
    }, 20000);
    const journeyCheckId = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      revalidateJourney();
    }, 5 * 60 * 1000);
    const onVisible = () => {
      if (document.hidden) return;
      syncAll();
      revalidateJourney();
    };
    document.addEventListener('visibilitychange', onVisible);
    let capResumeHandle: { remove: () => Promise<void> } | null = null;
    if (isCapacitorNative()) {
      CapApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) onVisible();
      })
        .then((h) => {
          capResumeHandle = h;
        })
        .catch(() => {});
    }

    return () => {
      mounted = false;
      authSub.subscription.unsubscribe();
      window.removeEventListener('railquick:oauth-callback', onNativeAuthEvent);
      capUrlHandle?.remove().catch(() => {});
      capBackHandle?.remove().catch(() => {});
      supabase.removeChannel(channel);
      clearInterval(pollId);
      clearInterval(journeyCheckId);
      document.removeEventListener('visibilitychange', onVisible);
      capResumeHandle?.remove().catch(() => {});
    };
  }, [fetchCatalog, fetchOrders, fetchStoreStatus, revalidateJourney]);

  // Keep native Android status/navigation bars matched to active theme, hero slide & screen all the way to the top edge
  useEffect(() => {
    const isStoreDark = screen === 'store_home' && appTheme === 'dark';
    const isClosedStore = screen === 'store_closed' || (screen === 'store_home' && storeSettings.is_open === false);
    const topHex =
      screen === 'store_home' && activeTopColor
        ? activeTopColor
        : isClosedStore
        ? '#FDE28A'
        : isStoreDark
        ? '#06341A'
        : '#FFFFFF';
    const bottomHex = isStoreDark || screen === 'store_closed' ? '#0C0F14' : '#FFFFFF';
    const cleanHex = topHex.replace('#', '');
    const r = parseInt(cleanHex.slice(0, 2), 16) || 0;
    const g = parseInt(cleanHex.slice(2, 4), 16) || 0;
    const b = parseInt(cleanHex.slice(4, 6), 16) || 0;
    const topLightIcons = (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
    updateNativeSystemBars({
      topColor: topHex,
      bottomColor: bottomHex,
      darkStatusIcons: topLightIcons,
      darkNavIcons: !(isStoreDark || screen === 'store_closed'),
    });
  }, [screen, appTheme, accountOpen, cartOpen, storeSettings.is_open, activeTopColor]);

  // Global Hardware Back Button & Gesture Navigation Stack (keeps user inside saved Store/ComingSoon instead of bouncing to 2nd screen!)
  useBackHandler(
    Boolean(selectedProduct),
    () => {
      setSelectedProduct(null);
      return true;
    },
    45
  );

  useBackHandler(
    accountOpen,
    () => {
      setAccountOpen(false);
      return true;
    },
    40
  );

  useBackHandler(
    cartOpen,
    () => {
      setCartOpen(false);
      return true;
    },
    35
  );

  useBackHandler(
    screen !== 'splash' && screen !== 'login' && screen !== 'pnr_entry',
    () => {
      if (screen === 'contact') {
        setScreen(previousScreen);
        return true;
      }
      if (screen === 'live_status') {
        setScreen(liveReturnScreen);
        return true;
      }
      if (screen === 'store_home' && storeTab !== 'home') {
        setStoreTab('home');
        return true;
      }
      // On Store Home or Coming Soon Home -> let Android minimize cleanly instead of kicking back to PNR entry!
      return false;
    },
    10
  );

  const handleOrderUpdated = useCallback((updated: OrderRecord) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === updated.id || o.order_code === updated.order_code ? { ...o, ...updated } : o
      )
    );
  }, []);

  const navigateWithHistory = (next: AppScreen) => {
    setPreviousScreen(screen);
    setScreen(next);
  };

  const routeJourneyToOrderingOrFallback = useCallback(
    async (j: JourneyContext) => {
      // Refresh latest live store_settings from Supabase before deciding
      try {
        const res = await fetch('/api/store-status');
        const json = await res.json();
        if (json.store) {
          setStoreSettings(json.store);
        }
      } catch {}

      if (j.serviceability?.isArrivingAtAnvt) {
        // Always open store_home (when storeSettings.is_open is false, store shows "Store was closed" + ordering lock & locked Cafe!)
        setScreen('store_home');
      } else {
        setScreen('coming_soon');
      }
    },
    []
  );

  const navigateToLiveStatus = useCallback(
    (returnTo?: AppScreen) => {
      const origin = returnTo || (screenRef.current === 'live_status' ? liveReturnScreen : screenRef.current);
      setLiveReturnScreen(origin);
      setScreen('live_status');
    },
    [liveReturnScreen]
  );

  const handlePnrResolved = (j: JourneyContext) => {
    lastJourneyResolvedAtRef.current = Date.now();
    setJourney(j);
    if (!isJourneyFinished(j)) persistJourney(user?.id, j);
    routeJourneyToOrderingOrFallback(j);
  };

  const handleLiveResolved = (j: JourneyContext) => {
    lastJourneyResolvedAtRef.current = Date.now();
    setJourney(j);
    navigateToLiveStatus('pnr_entry');
  };

  const handleRefreshLiveStatus = async () => {
    if (!journey?.trainNumber) return;
    try {
      const res = await fetch(
        `/api/train/${journey.trainNumber}/live?date=${journey.formattedDate}&exact=1`
      );
      const json = await res.json();
      if (json.success && json.data) {
        const d = json.data;
        setJourney((prev) => {
          if (!prev) return prev;
          const updated: JourneyContext = {
            ...prev,
            statusNote: d.statusNote,
            lastUpdate: d.lastUpdate,
            currentStationCode: d.currentStationCode,
            progressPercent: d.progress?.percent,
            timeline: d.timeline || prev.timeline,
            routeStations: d.routeStations || prev.routeStations,
            coachPosition: d.coachPosition ?? prev.coachPosition,
            serviceability: d.serviceability || prev.serviceability,
          };
          persistJourney(user?.id, updated);
          return updated;
        });
      }
    } catch {}
  };

  // Users can always prepare their cart even if store is currently closed (checkout handles lock cleanly!)
  const handleAddToCart = (product: ProductItem, preferences?: string[], note?: string) => {
    setCart((prev) => {
      const existing = prev[product.id];
      return {
        ...prev,
        [product.id]: {
          product,
          quantity: existing ? existing.quantity + 1 : 1,
          preferences: preferences ?? existing?.preferences,
          note: note ?? existing?.note,
        },
      };
    });
  };

  const handleUpdateCartPreferences = (productId: string, preferences: string[], note: string) => {
    setCart((prev) => {
      const existing = prev[productId];
      if (!existing) return prev;
      return {
        ...prev,
        [productId]: { ...existing, preferences, note },
      };
    });
  };

  const handleAddById = (productId: string) => {
    const item = cart[productId];
    if (item) handleAddToCart(item.product);
  };

  const handleRemoveFromCart = (productId: string) => {
    setCart((prev) => {
      const existing = prev[productId];
      if (!existing) return prev;
      if (existing.quantity <= 1) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return {
        ...prev,
        [productId]: { ...existing, quantity: existing.quantity - 1 },
      };
    });
  };

  const handleSaveProfile = async (name: string, phone: string) => {
    if (!user) return { ok: false, error: 'Not signed in' };
    const phoneRes = await saveUserProfilePhone(user, phone);
    if (!phoneRes.ok) return { ok: false, error: phoneRes.error };
    const nameRes = await saveUserProfileName(user, name);
    if (!nameRes.ok) return { ok: false, error: nameRes.error };
    setUser((prev) => (prev ? { ...prev, phone: phoneRes.phone, fullName: nameRes.name } : prev));
    return { ok: true };
  };

  const handleSignOut = async () => {
    clearSavedJourney(user?.id);
    await supabase.auth.signOut();
    setUser(null);
    setJourney(null);
    setCart({});
    setScreen('login');
  };

  if (!isCapacitorNative()) {
    return <MaintenanceScreen />;
  }

  return (
    <div className="min-h-dvh w-full bg-[#080A0E] flex justify-center">
      <div className="w-full max-w-[430px] min-h-dvh relative shadow-[0_0_60px_rgba(0,0,0,0.65)] overflow-x-hidden bg-white">
        <AnimatePresence mode="wait">
          {screen === 'splash' && <SplashScreen key="splash" />}

          {screen === 'login' && <LoginScreen key="login" />}

          {screen === 'pnr_entry' && user && (
            <PnrEntryScreen
              key="pnr_entry"
              user={user}
              publicConfig={publicConfig}
              onPnrResolved={handlePnrResolved}
              onLiveResolved={handleLiveResolved}
              onOpenContact={() => navigateWithHistory('contact')}
              onOpenAccount={() => setAccountOpen(true)}
            />
          )}

          {screen === 'live_status' && journey && (
            <LiveStatusScreen
              key="live_status"
              journey={journey}
              onBack={() => setScreen(liveReturnScreen)}
              onRefresh={handleRefreshLiveStatus}
              onOrderNow={() => {
                lastJourneyResolvedAtRef.current = Date.now();
                routeJourneyToOrderingOrFallback(journey);
              }}
            />
          )}

          {screen === 'store_home' && user && journey && (
            <StoreHomeScreen
              key="store_home"
              theme={appTheme}
              user={user}
              journey={journey}
              storeSettings={storeSettings}
              anvtCutoff={anvtCutoff}
              categories={categories}
              products={products}
              cart={cart}
              orders={orders}
              activeTab={storeTab}
              onTabChange={setStoreTab}
              onAddToCart={handleAddToCart}
              onRemoveFromCart={handleRemoveFromCart}
              onSelectProduct={(p) => setSelectedProduct(p)}
              onOpenCart={() => setCartOpen(true)}
              isCheckoutOpen={cartOpen || accountOpen}
              onOpenAccount={() => setAccountOpen(true)}
              onOpenContact={() => navigateWithHistory('contact')}
              onOrderUpdated={handleOrderUpdated}
              onHeaderColorChange={setActiveTopColor}
              onSwitchTrain={() => {
                persistJourney(user?.id, null);
                setScreen('pnr_entry');
              }}
              onUpdateSeat={(coach, seat) =>
                setJourney((prev) => {
                  if (!prev) return prev;
                  const upd = { ...prev, coach, seatNumber: seat };
                  persistJourney(user?.id, upd);
                  return upd;
                })
              }
            />
          )}

          {screen === 'store_closed' && user && journey && (
            <StoreClosedScreen
              key="store_closed"
              user={user}
              journey={journey}
              storeSettings={storeSettings}
              onOpenAccount={() => setAccountOpen(true)}
              onOpenLiveStatus={() => navigateToLiveStatus('store_closed')}
              onOpenContact={() => navigateWithHistory('contact')}
              onSwitchTrain={() => {
              persistJourney(user?.id, null);
              setScreen('pnr_entry');
            }}
            />
          )}

          {screen === 'coming_soon' && user && journey && (
            <ComingSoonScreen
              key="coming_soon"
              user={user}
              journey={journey}
              publicConfig={publicConfig}
              onOpenAccount={() => setAccountOpen(true)}
              onOpenContact={() => navigateWithHistory('contact')}
              onOpenLiveStatus={() => navigateToLiveStatus('coming_soon')}
              onSwitchTrain={() => {
                persistJourney(user?.id, null);
                setScreen('pnr_entry');
              }}
            />
          )}

          {screen === 'contact' && user && (
            <ContactScreen
              key="contact"
              user={user}
              publicConfig={publicConfig}
              defaultPnr={journey?.pnr}
              defaultTrainNumber={journey?.trainNumber}
              onBack={() => setScreen(previousScreen)}
            />
          )}
        </AnimatePresence>

        {/* Modals: Cart & Account */}
        {user && journey && (
          <CartSheet
            theme={appTheme}
            open={cartOpen}
            onClose={() => setCartOpen(false)}
            onBackToHome={() => {
              setCartOpen(false);
              setStoreTab('home');
            }}
            onOpenContact={() => {
              setCartOpen(false);
              navigateWithHistory('contact');
            }}
            user={user}
            journey={journey}
            storeSettings={storeSettings}
            anvtCutoff={anvtCutoff}
            activeTrainOrdersCount={
              orders.filter(
                (o) =>
                  o.train_number === journey.trainNumber &&
                  !['delivered', 'completed', 'cancelled'].includes(String(o.status).toLowerCase())
              ).length
            }
            products={products}
            cart={cart}
            onAddProduct={handleAddToCart}
            onAdd={handleAddById}
            onRemove={handleRemoveFromCart}
            onUpdatePreferences={handleUpdateCartPreferences}
            onUpdateSeat={(coach, seat) =>
              setJourney((prev) => {
                if (!prev) return prev;
                const upd = { ...prev, coach, seatNumber: seat };
                persistJourney(user?.id, upd);
                return upd;
              })
            }
            onOrderSuccess={(ord) => {
              setOrders((prev) => [ord, ...prev]);
              setCart({});
              setStoreTab('orders');
            }}
            onOrderUpdated={handleOrderUpdated}
            onStoreClosedDuringCheckout={() => {
              fetchStoreStatus();
            }}
          />
        )}

        {user && (
          <ProductDetailSheet
            product={selectedProduct}
            quantity={selectedProduct ? cart[selectedProduct.id]?.quantity || 0 : 0}
            savedPreferences={selectedProduct ? cart[selectedProduct.id]?.preferences : undefined}
            savedNote={selectedProduct ? cart[selectedProduct.id]?.note : undefined}
            isCafe={selectedProduct?.mode === 'cafe'}
            theme={appTheme}
            storeOpen={storeSettings.is_open}
            isOrderingClosed={anvtCutoff.isOrderingClosed}
            onClose={() => setSelectedProduct(null)}
            onAdd={handleAddToCart}
            onRemove={handleRemoveFromCart}
            onUpdatePreferences={handleUpdateCartPreferences}
          />
        )}

        {user && (
          <AccountSheet
            open={accountOpen}
            onClose={() => setAccountOpen(false)}
            theme={appTheme}
            allowThemeToggle={true}
            onToggleTheme={handleToggleTheme}
            user={user}
            journey={journey}
            orders={orders}
            ordersCount={orders.length}
            publicConfig={publicConfig}
            onSaveProfile={handleSaveProfile}
            onViewOrders={() => {
              if (journey?.serviceability?.isArrivingAtAnvt) {
                setStoreTab('orders');
                setScreen('store_home');
              } else {
                setScreen('pnr_entry');
              }
            }}
            onViewLiveStatus={() => {
              if (journey) navigateToLiveStatus(screen);
              else setScreen('pnr_entry');
            }}
            onSwitchTrain={() => {
              persistJourney(user?.id, null);
              setScreen('pnr_entry');
            }}
            onOpenContact={() => navigateWithHistory('contact')}
            onSignOut={handleSignOut}
          />
        )}
      </div>
    </div>
  );
}

export default App;
