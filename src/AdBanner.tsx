import React, { useEffect, useMemo, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { canShowAdsInThisRuntime, getAdMobBannerUnitId } from "./admob";

/**
 * Shows AdMob banner only when enabled.
 *
 * Notes:
 * - Expo Go cannot show AdMob (native module not available) => returns null.
 * - Production build never falls back to test ads. If not configured, returns null.
 */
export function AdBanner(props: { enabled: boolean }) {
  const { enabled } = props;
  const [ready, setReady] = useState(false);

  const unitId = useMemo(() => getAdMobBannerUnitId(), []);
  const canShow = enabled && canShowAdsInThisRuntime() && unitId.trim().length > 0;

  useEffect(() => {
    let alive = true;
    if (!canShow) return;

    (async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const mobileAds = require("react-native-google-mobile-ads").default as () => { initialize: () => Promise<unknown> };
        await mobileAds().initialize();
        if (!alive) return;
        setReady(true);
      } catch {
        if (!alive) return;
        setReady(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [canShow]);

  if (!canShow || !ready) return null;

  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { BannerAd, BannerAdSize } = require("react-native-google-mobile-ads") as {
    BannerAd: React.ComponentType<{
      unitId: string;
      size: unknown;
      onAdFailedToLoad?: (err: unknown) => void;
    }>;
    BannerAdSize: { ANCHORED_ADAPTIVE_BANNER: unknown; BANNER: unknown };
  };

  const size = BannerAdSize.ANCHORED_ADAPTIVE_BANNER;

  return (
    <View style={styles.wrap} pointerEvents="box-none">
      <View style={styles.inner}>
        <BannerAd
          unitId={unitId}
          size={size}
          onAdFailedToLoad={() => {
            // avoid noisy loops; just hide
            setReady(false);
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: "100%" },
  inner: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    paddingTop: Platform.OS === "ios" ? 8 : 6,
    paddingBottom: Platform.OS === "ios" ? 8 : 6,
  },
});

