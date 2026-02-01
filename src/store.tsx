import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Alert, AppState, type AppStateStatus } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { t } from "./i18n";
import {
  type AppSettings,
  deleteAllVaultFiles,
  deleteVaultItem,
  importAssetToVault,
  type MediaType,
  readItems,
  readSettings,
  resetVaultData,
  type VaultItem,
  writeItems,
  writeSettings,
} from "./storage";

export const FREE_LIMITS = {
  photo: 10,
  video: 5,
} as const;

const MAX_PIN_FAILED_ATTEMPTS = 5;
const PIN_LOCKOUT_MS = 30_000;

type Store = {
  ready: boolean;

  // auth/lock
  pinSet: boolean;
  unlocked: boolean;
  pinFailedAttempts: number;
  pinLockoutUntil: number;
  setPin: (pin: string) => Promise<void>;
  changePin: (params: { currentPin?: string; nextPin: string }) => Promise<boolean>;
  verifyPin: (pin: string) => boolean;
  recordFailedUnlockAttempt: () => Promise<{ lockedOutUntil: number; failedAttempts: number }>;
  resetPinSecurity: () => Promise<void>;
  unlock: () => void;
  lock: () => void;

  // premium (not implemented)
  isPremium: boolean;

  // vault
  items: VaultItem[];
  counts: { photo: number; video: number };
  limits: { photo: number | null; video: number | null }; // null = unlimited
  addFromPicker: (type: MediaType) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  deleteAllItems: () => Promise<void>;
  resetApp: () => Promise<void>;
};

const StoreContext = createContext<Store | null>(null);

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<AppSettings>({});
  const [items, setItems] = useState<VaultItem[]>([]);
  const [unlocked, setUnlocked] = useState(false);

  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  // NOTE: Premium/IAP is not enabled in this build.
  const isPremium = false;
  const pinSet = !!settings.pin;
  const pinFailedAttempts = settings.pinFailedAttempts ?? 0;
  const pinLockoutUntil = settings.pinLockoutUntil ?? 0;

  const counts = useMemo(() => {
    let photo = 0;
    let video = 0;
    for (const it of items) {
      if (it.type === "photo") photo += 1;
      if (it.type === "video") video += 1;
    }
    return { photo, video };
  }, [items]);

  const limits = useMemo(() => {
    if (isPremium) return { photo: null, video: null };
    return { photo: FREE_LIMITS.photo, video: FREE_LIMITS.video };
  }, [isPremium]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [s, it] = await Promise.all([readSettings(), readItems()]);
        if (!alive) return;
        setSettings(s);
        setItems(it);
      } catch (e) {
        // Never block app startup on storage issues.
        console.warn("Failed to load persisted data; continuing with defaults.", e);
        if (!alive) return;
        setSettings({});
        setItems([]);
      } finally {
        if (!alive) return;
        setReady(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (nextState) => {
      const prev = appStateRef.current;
      appStateRef.current = nextState;
      if ((nextState === "inactive" || nextState === "background") && unlocked) {
        console.log("Auto lock due to AppState change", { prev, nextState });
        setUnlocked(false);
      }
    });
    return () => sub.remove();
  }, [unlocked]);

  const setPin = async (pin: string) => {
    const next = { ...settings, pin, pinFailedAttempts: 0, pinLockoutUntil: 0 };
    setSettings(next);
    await writeSettings(next);
  };

  const changePin = async (params: { currentPin?: string; nextPin: string }) => {
    const nextPin = params.nextPin;
    if (!pinSet) {
      await setPin(nextPin);
      return true;
    }
    if (!verifyPin(params.currentPin ?? "")) return false;
    await setPin(nextPin);
    return true;
  };

  const verifyPin = (pin: string) => {
    return (settings.pin ?? "") === pin;
  };

  const resetPinSecurity = async () => {
    const next = { ...settings, pinFailedAttempts: 0, pinLockoutUntil: 0 };
    setSettings(next);
    await writeSettings(next);
  };

  const recordFailedUnlockAttempt = async (): Promise<{ lockedOutUntil: number; failedAttempts: number }> => {
    if (!pinSet) return { lockedOutUntil: 0, failedAttempts: 0 };
    const now = Date.now();
    const remaining = Math.max(0, (settings.pinLockoutUntil ?? 0) - now);
    if (remaining > 0) return { lockedOutUntil: settings.pinLockoutUntil ?? 0, failedAttempts: settings.pinFailedAttempts ?? 0 };

    const nextFailed = (settings.pinFailedAttempts ?? 0) + 1;
    if (nextFailed >= MAX_PIN_FAILED_ATTEMPTS) {
      const lockedOutUntil = now + PIN_LOCKOUT_MS;
      const next = { ...settings, pinFailedAttempts: 0, pinLockoutUntil: lockedOutUntil };
      setSettings(next);
      await writeSettings(next);
      return { lockedOutUntil, failedAttempts: 0 };
    }

    const next = { ...settings, pinFailedAttempts: nextFailed };
    setSettings(next);
    await writeSettings(next);
    return { lockedOutUntil: 0, failedAttempts: nextFailed };
  };

  const unlock = () => setUnlocked(true);
  const lock = () => setUnlocked(false);

  const ensureCanAdd = (type: MediaType): boolean => {
    if (isPremium) return true;
    const limit = type === "photo" ? FREE_LIMITS.photo : FREE_LIMITS.video;
    const count = type === "photo" ? counts.photo : counts.video;
    if (count < limit) return true;
    Alert.alert(t("limitReached"), t("limitReachedMessage"), [{ text: t("ok") }]);
    return false;
  };

  const addFromPicker = async (type: MediaType) => {
    if (!ready) return;
    if (!unlocked) {
      router.replace("/lock");
      return;
    }
    if (!ensureCanAdd(type)) return;

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(t("error"), t("permissionDenied"), [{ text: t("ok") }]);
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      // Use official enums (more reliable across iOS/Android and SDK versions)
      mediaTypes: type === "photo" ? ImagePicker.MediaTypeOptions.Images : ImagePicker.MediaTypeOptions.Videos,
      quality: 1,
      // iOS sometimes returns `ph://` URIs. For photos, keep a base64 fallback so we can always persist locally.
      base64: type === "photo",
    });
    if (result.canceled) return;

    if (!result.assets || result.assets.length === 0) {
      Alert.alert(t("error"), `${t("somethingWentWrong")}\n\n(code: ASSET_EMPTY)`, [{ text: t("ok") }]);
      return;
    }

    try {
      const asset = result.assets[0] as ImagePicker.ImagePickerAsset & { assetId?: string | null; base64?: string | null };
      if (!asset?.uri) {
        Alert.alert(t("error"), `${t("somethingWentWrong")}\n\n(code: ASSET_NO_URI)`, [{ text: t("ok") }]);
        return;
      }
      const imported = await importAssetToVault({
        sourceUri: asset.uri,
        type,
        sourceAssetId: asset.assetId ?? null,
        sourceBase64: type === "photo" ? (asset.base64 ?? null) : null,
      });
      const next = [imported, ...items];
      setItems(next);
      try {
        await writeItems(next);
      } catch (w: any) {
        const wMsg = typeof w?.message === "string" ? w.message : String(w);
        throw new Error(`WRITE_ITEMS_FAILED: ${wMsg}`);
      }
    } catch (e: any) {
      console.warn("Failed to import asset to vault", e);
      const raw = typeof e?.message === "string" ? e.message : String(e);
      const isPh =
        raw.includes("PHAsset") ||
        raw.includes("ph://") ||
        raw.includes("PH_URI") ||
        raw.includes("PH") ||
        raw.includes("ALAsset");

      const baseMsg = isPh ? t("iCloudNotDownloaded") : t("somethingWentWrong");

      // In production, avoid showing debug-ish codes (App Review may interpret as test/trial).
      // Keep logs for diagnosis.
      if (typeof __DEV__ !== "undefined" && __DEV__) {
        const code = raw.startsWith("PH_URI")
          ? "PH_URI"
          : raw.startsWith("COPY_FAILED")
            ? "COPY_FAILED"
            : raw.startsWith("WRITE_BASE64_FAILED")
              ? "WRITE_BASE64_FAILED"
              : raw.startsWith("WRITE_ITEMS_FAILED")
                ? "WRITE_ITEMS_FAILED"
                : raw.startsWith("FS_BASEDIR_MISSING")
                  ? "FS_BASEDIR_MISSING"
                  : "UNKNOWN";
        const short = raw.replace(/\s+/g, " ").slice(0, 140);
        Alert.alert(t("error"), `${baseMsg}\n\n(code: ${code})\n${short}`, [{ text: t("ok") }]);
      } else {
        Alert.alert(t("error"), baseMsg, [{ text: t("ok") }]);
      }
    }
  };

  const deleteItem = async (id: string) => {
    const item = items.find((x) => x.id === id);
    if (!item) return;
    const next = items.filter((x) => x.id !== id);
    setItems(next);
    await writeItems(next);
    await deleteVaultItem(item);
  };

  const deleteAllItems = async () => {
    setItems([]);
    await deleteAllVaultFiles();
    await writeItems([]);
  };

  const resetApp = async () => {
    setItems([]);
    setSettings({});
    setUnlocked(false);
    await resetVaultData();
  };

  const value = useMemo<Store>(
    () => ({
      ready,

      pinSet,
      unlocked,
      pinFailedAttempts,
      pinLockoutUntil,
      setPin,
      changePin,
      verifyPin,
      recordFailedUnlockAttempt,
      resetPinSecurity,
      unlock,
      lock,

      isPremium,

      items,
      counts,
      limits,
      addFromPicker,
      deleteItem,
      deleteAllItems,
      resetApp,
    }),
    [counts, isPremium, items, limits, pinSet, pinFailedAttempts, pinLockoutUntil, ready, settings, unlocked]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

