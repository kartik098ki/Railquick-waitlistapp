import { createClient } from '@supabase/supabase-js';
import { registerPlugin } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import type { UserProfile } from '../types';

interface RailQuickAuthPluginInterface {
  getGoogleIdToken(options: { clientId: string; nonce?: string }): Promise<{
    success: boolean;
    idToken?: string;
    fallbackRequired?: boolean;
    cancelled?: boolean;
    errorType?: string;
    reason?: string;
  }>;
  setSystemBars(options: {
    topColor: string;
    bottomColor: string;
    darkStatusIcons: boolean;
    darkNavIcons: boolean;
  }): Promise<void>;
  openInstagram(options: { url: string }): Promise<void>;
  openWhatsApp(options: { phone: string; text?: string }): Promise<void>;
  openExternalUrl(options: { url: string }): Promise<void>;
  shareContent(options: { title?: string; text: string }): Promise<void>;
  nativeHttpFetch(options: {
    url: string;
    method?: string;
    headers?: Record<string, string>;
    body?: string;
  }): Promise<{ status: number; body: string; contentType?: string }>;
}

const RailQuickAuth = registerPlugin<RailQuickAuthPluginInterface>('RailQuickAuth');

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || 'https://iywgzqgxgqjruaiojhnd.supabase.co';
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_IsbxXOl9mCehGfR2LvKdEA_oEm-Cvfh';
const googleClientId =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  '825968192991-bv5ive88pkci5k5angtcirf46403dgvr.apps.googleusercontent.com';

export function isCapacitorNative(): boolean {
  return typeof window !== 'undefined' && Boolean((window as any).Capacitor?.isNativePlatform?.());
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    flowType: 'pkce',
    autoRefreshToken: true,
    persistSession: true,
    // Inside native APK, MainActivity + Capacitor appUrlOpen handle OAuth callback explicitly without racing WebView URL
    detectSessionInUrl: !isCapacitorNative(),
  },
});

export function updateNativeSystemBars(options: {
  topColor: string;
  bottomColor: string;
  darkStatusIcons: boolean;
  darkNavIcons: boolean;
}) {
  if (!isCapacitorNative()) return;
  RailQuickAuth.setSystemBars(options).catch(() => {});
}

export function openInstagramDirect(url = 'https://www.instagram.com/railquick/') {
  if (isCapacitorNative()) {
    RailQuickAuth.openInstagram({ url }).catch(() => {
      window.open(url, '_blank', 'noopener,noreferrer');
    });
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

export function openWhatsAppDirect(phone = '918882779769', text = '') {
  const digits = phone.replace(/\D/g, '');
  const fullPhone = digits.length === 10 ? `91${digits}` : digits;
  if (isCapacitorNative()) {
    RailQuickAuth.openWhatsApp({ phone: fullPhone, text }).catch(() => {
      window.open(`https://wa.me/${fullPhone}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    });
    return;
  }
  window.open(`https://wa.me/${fullPhone}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
}

export function openExternalDirect(url: string) {
  if (!url) return;
  if (isCapacitorNative()) {
    RailQuickAuth.openExternalUrl({ url }).catch(() => {
      window.open(url, '_blank', 'noopener,noreferrer');
    });
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

export async function nativeHttpFetch(
  url: string,
  options: { method?: string; headers?: Record<string, string>; body?: string } = {}
) {
  return RailQuickAuth.nativeHttpFetch({
    url,
    method: options.method || 'GET',
    headers: options.headers || {},
    body: options.body,
  });
}

export async function shareContentNative(options: { title?: string; text: string }) {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(options.text).catch(() => {});
    }
  } catch {}

  if (isCapacitorNative()) {
    try {
      await RailQuickAuth.shareContent({ title: options.title || 'RailQuick Live Train Status', text: options.text });
      return { copied: true, shared: true };
    } catch {}
  }

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: options.title || 'RailQuick Live Train Status',
        text: options.text,
      });
      return { copied: true, shared: true };
    } catch {}
  }
  return { copied: true, shared: false };
}

function generateOAuthNonce(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

const NATIVE_CM_SKIP_KEY = 'rq_skip_cm_until_v1';

export async function signInWithGoogleOAuth() {
  const native = isCapacitorNative();

  // 1) Inside Android APK: try Native Google Credential Manager (unless recently flagged unconfigured)
  if (native) {
    let skipCm = false;
    try {
      const until = Number(window.localStorage.getItem(NATIVE_CM_SKIP_KEY) || 0);
      skipCm = Date.now() < until;
    } catch {}

    if (!skipCm) {
      try {
        const rawNonce = generateOAuthNonce();
        const nativeRes = await RailQuickAuth.getGoogleIdToken({
          clientId: googleClientId,
          nonce: rawNonce,
        });
        if (nativeRes.cancelled) {
          return { data: null, error: { message: 'Google sign-in cancelled.' } };
        }
        if (nativeRes.success && nativeRes.idToken) {
          const { data, error } = await supabase.auth.signInWithIdToken({
            provider: 'google',
            token: nativeRes.idToken,
            nonce: rawNonce,
          });
          if (!error && data?.session) {
            return { data, error: null };
          }
          // Skip failing CredentialManager briefly so fallback opens immediately
          try {
            window.localStorage.setItem(NATIVE_CM_SKIP_KEY, String(Date.now() + 6 * 3600 * 1000));
          } catch {}
        } else if (nativeRes.fallbackRequired) {
          const reason = String(nativeRes.reason || '').toLowerCase();
          if (reason.includes('developer') || reason.includes('no credential') || reason.includes('configure')) {
            try {
              window.localStorage.setItem(NATIVE_CM_SKIP_KEY, String(Date.now() + 6 * 3600 * 1000));
            } catch {}
          }
        }
      } catch {}
    }
  }

  // 2) Pre-warmed Chrome Custom Tabs (native) or standard Web OAuth redirect
  const webRedirectOrigin =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'railquickapp.com' ||
      window.location.hostname === 'www.railquickapp.com')
      ? 'https://railquickapp.com'
      : window.location.origin;
  const redirectTo = native ? 'http://localhost:5173' : webRedirectOrigin;

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: native,
      queryParams: {
        access_type: 'offline',
        prompt: 'select_account',
      },
    },
  });

  if (native && !error && data?.url) {
    try {
      await Browser.open({
        url: data.url,
        toolbarColor: '#0C831F',
        presentationStyle: 'popover',
      });
    } catch (e: any) {
      return { data, error: { message: e?.message || 'Unable to open browser for Google login.' } };
    }
  }

  return { data, error };
}

const processedAuthUrls = new Set<string>();
let inFlightAuthExchange: Promise<{ ok: boolean; user?: any; error?: string }> | null = null;

export async function handleOAuthRedirectUrl(rawUrl: string): Promise<{ ok: boolean; user?: any; error?: string }> {
  if (!rawUrl) return { ok: false };
  const cleaned = rawUrl.trim();
  if (processedAuthUrls.has(cleaned)) return { ok: true };

  let queryStr = '';
  let hashStr = '';
  const qIdx = cleaned.indexOf('?');
  const hIdx = cleaned.indexOf('#');
  if (hIdx !== -1) hashStr = cleaned.slice(hIdx + 1);
  if (qIdx !== -1) {
    queryStr = hIdx !== -1 && hIdx > qIdx ? cleaned.slice(qIdx + 1, hIdx) : cleaned.slice(qIdx + 1);
  }

  const queryParams = new URLSearchParams(queryStr);
  const hashParams = new URLSearchParams(hashStr);

  const errDesc =
    queryParams.get('error_description') ||
    hashParams.get('error_description') ||
    queryParams.get('error') ||
    hashParams.get('error');
  if (errDesc) {
    Browser.close().catch(() => {});
    window.dispatchEvent(new CustomEvent('railquick:oauth-error', { detail: errDesc }));
    return { ok: false, error: errDesc };
  }

  const code = queryParams.get('code');
  const accessToken = hashParams.get('access_token') || queryParams.get('access_token');
  const refreshToken = hashParams.get('refresh_token') || queryParams.get('refresh_token');

  if (!code && !(accessToken && refreshToken)) {
    return { ok: false };
  }
  if (inFlightAuthExchange) {
    return inFlightAuthExchange;
  }
  if (code && processedAuthUrls.has(`code:${code}`)) {
    return { ok: true };
  }

  processedAuthUrls.add(cleaned);
  if (code) processedAuthUrls.add(`code:${code}`);

  Browser.close().catch(() => {});
  window.dispatchEvent(new CustomEvent('railquick:oauth-exchanging'));

  inFlightAuthExchange = (async () => {
    const withTimeout = <T,>(promise: Promise<T>, ms = 11000): Promise<T> =>
      Promise.race([
        promise,
        new Promise<T>((_, reject) => setTimeout(() => reject(new Error('Google sign-in timed out. Please try again.')), ms)),
      ]);

    try {
      if (code) {
        const { data, error } = await withTimeout(supabase.auth.exchangeCodeForSession(code));
        if (error) {
          window.dispatchEvent(new CustomEvent('railquick:oauth-error', { detail: error.message }));
          return { ok: false, error: error.message };
        }
        window.dispatchEvent(new CustomEvent('railquick:oauth-done'));
        return { ok: true, user: data?.session?.user };
      } else if (accessToken && refreshToken) {
        const { data, error } = await withTimeout(
          supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          })
        );
        if (error) {
          window.dispatchEvent(new CustomEvent('railquick:oauth-error', { detail: error.message }));
          return { ok: false, error: error.message };
        }
        window.dispatchEvent(new CustomEvent('railquick:oauth-done'));
        return { ok: true, user: data?.session?.user };
      }
      return { ok: true };
    } catch (e: any) {
      const msg = e?.message || 'Unable to complete Google sign-in.';
      window.dispatchEvent(new CustomEvent('railquick:oauth-error', { detail: msg }));
      return { ok: false, error: msg };
    } finally {
      inFlightAuthExchange = null;
    }
  })();

  return inFlightAuthExchange;
}

export async function syncUserProfileToSupabase(profile: UserProfile) {
  try {
    await supabase.from('profiles').upsert(
      {
        id: profile.id,
        email: profile.email,
        full_name: profile.fullName,
        avatar_url: profile.avatarUrl,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
  } catch {
    // Graceful no-op
  }
}

export async function fetchUserProfilePhone(userId: string): Promise<string | null> {
  const localKey = `rq_phone_${userId}`;
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('phone')
      .eq('id', userId)
      .maybeSingle();
    if (!error && data?.phone && String(data.phone).trim()) {
      const cleaned = String(data.phone).trim();
      try {
        window.localStorage.setItem(localKey, cleaned);
      } catch {}
      return cleaned;
    }
  } catch {}
  try {
    const cached = window.localStorage.getItem(localKey);
    return cached && cached.trim() ? cached.trim() : null;
  } catch {
    return null;
  }
}

export async function saveUserProfilePhone(
  profile: UserProfile,
  phone: string
): Promise<{ ok: boolean; phone: string; error?: string }> {
  const cleaned = phone.replace(/[^\d+]/g, '').trim();
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length < 10) {
    return { ok: false, phone: '', error: 'Please enter a valid 10-digit mobile number.' };
  }
  const normalized =
    digits.length === 10
      ? `+91 ${digits}`
      : digits.length === 12 && digits.startsWith('91')
        ? `+91 ${digits.slice(2)}`
        : cleaned;

  const localKey = `rq_phone_${profile.id}`;
  try {
    window.localStorage.setItem(localKey, normalized);
  } catch {}

  try {
    const { error } = await supabase.from('profiles').upsert(
      {
        id: profile.id,
        email: profile.email,
        full_name: profile.fullName,
        avatar_url: profile.avatarUrl,
        phone: normalized,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
    supabase.auth.updateUser({ data: { phone: normalized } }).catch(() => {});
    if (error) {
      return { ok: false, phone: normalized, error: error.message };
    }
  } catch {}
  return { ok: true, phone: normalized };
}

export async function saveUserProfileName(
  profile: UserProfile,
  name: string
): Promise<{ ok: boolean; name: string; error?: string }> {
  const cleaned = name.trim().replace(/\s+/g, ' ').slice(0, 40);
  if (cleaned.length < 2) {
    return { ok: false, name: profile.fullName, error: 'Please enter your name.' };
  }
  try {
    window.localStorage.setItem(`rq_name_${profile.id}`, cleaned);
  } catch {}
  try {
    // display_name is ours; Google re-sync never overwrites it (unlike full_name)
    supabase.auth.updateUser({ data: { display_name: cleaned } }).catch(() => {});
    const { error } = await supabase.from('profiles').upsert(
      {
        id: profile.id,
        email: profile.email,
        full_name: cleaned,
        avatar_url: profile.avatarUrl,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
    if (error) return { ok: true, name: cleaned };
  } catch {}
  return { ok: true, name: cleaned };
}

export function extractUserProfile(user: any): UserProfile | null {
  if (!user) return null;
  const meta = user.user_metadata || {};
  let cachedPhone: string | null = null;
  let cachedName: string | null = null;
  try {
    cachedPhone = window.localStorage.getItem(`rq_phone_${user.id}`);
    cachedName = window.localStorage.getItem(`rq_name_${user.id}`);
  } catch {}
  return {
    id: user.id,
    email: user.email || '',
    fullName:
      meta.display_name ||
      cachedName ||
      meta.full_name ||
      meta.name ||
      (user.email ? user.email.split('@')[0] : 'RailQuick Passenger'),
    avatarUrl: meta.avatar_url || meta.picture || null,
    phone: meta.phone || cachedPhone || null,
  };
}
