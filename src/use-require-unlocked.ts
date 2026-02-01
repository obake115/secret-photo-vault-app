import { useEffect } from "react";
import { useRootNavigationState, useRouter } from "expo-router";
import { useStore } from "./store";

/**
 * Redirect to /lock when not unlocked.
 * Screen components should gate rendering (return null) to avoid flicker.
 */
export function useRequireUnlocked() {
  const router = useRouter();
  const rootState = useRootNavigationState();
  const { ready, unlocked } = useStore();

  useEffect(() => {
    if (!ready) return;
    if (!rootState?.key) return;
    if (!unlocked) router.replace("/lock");
  }, [ready, rootState?.key, router, unlocked]);

  return { ready, unlocked };
}

