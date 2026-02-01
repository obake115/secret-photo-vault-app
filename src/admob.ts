type AdMode = "test" | "prod";

// Google test banner unit id (safe for dev only)
const FALLBACK_TEST_BANNER_UNIT_ID = "ca-app-pub-3940256099942544/6300978111";

function isExpoGo(): boolean {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const Constants = require("expo-constants").default;
    return Constants?.appOwnership === "expo";
  } catch {
    return false;
  }
}

function getExpoConfigExtra() {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const Constants = require("expo-constants").default;
    return (Constants?.expoConfig ?? Constants?.manifest2?.extra?.expoClient?.expoConfig)?.extra;
  } catch {
    return undefined;
  }
}

function getTestBannerUnitId(): string {
  if (isExpoGo()) return FALLBACK_TEST_BANNER_UNIT_ID;
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require("react-native-google-mobile-ads");
    const TestIds = mod?.TestIds as { BANNER?: string } | undefined;
    return TestIds?.BANNER ?? FALLBACK_TEST_BANNER_UNIT_ID;
  } catch {
    return FALLBACK_TEST_BANNER_UNIT_ID;
  }
}

function pickProdBannerUnitId(): string {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const Platform = require("react-native").Platform as { OS: "ios" | "android" | string };

  const perPlatform =
    Platform?.OS === "ios"
      ? process.env.EXPO_PUBLIC_ADMOB_BANNER_UNIT_ID_IOS
      : Platform?.OS === "android"
        ? process.env.EXPO_PUBLIC_ADMOB_BANNER_UNIT_ID_ANDROID
        : undefined;

  const common = process.env.EXPO_PUBLIC_ADMOB_BANNER_UNIT_ID;
  const picked =
    perPlatform && perPlatform.trim().length > 0
      ? perPlatform.trim()
      : common && common.trim().length > 0
        ? common.trim()
        : "";

  if (picked) return picked;

  const extra = getExpoConfigExtra() as { admob?: { bannerUnitIdIos?: string; bannerUnitIdAndroid?: string } } | undefined;
  if (Platform?.OS === "ios" && extra?.admob?.bannerUnitIdIos) return String(extra.admob.bannerUnitIdIos);
  if (Platform?.OS === "android" && extra?.admob?.bannerUnitIdAndroid) return String(extra.admob.bannerUnitIdAndroid);

  return "";
}

/**
 * Banner unit id to use right now.
 *
 * - Dev: uses test ids (or fallback).
 * - Prod: NEVER falls back to test ids. If not configured, returns empty => hide ads.
 */
export function getAdMobBannerUnitId(): string {
  const mode = (process.env.EXPO_PUBLIC_ADMOB_MODE as AdMode | undefined) ?? (__DEV__ ? "test" : "prod");
  if (mode === "test") return getTestBannerUnitId();
  return pickProdBannerUnitId();
}

export function canShowAdsInThisRuntime(): boolean {
  return !isExpoGo();
}

