// Expo SDK 54+ "expo-file-system" default export uses the new API which does not expose
// documentDirectory/cacheDirectory constants. For app-local persistent paths, use legacy API.
import * as FileSystem from "expo-file-system/legacy";
import * as MediaLibrary from "expo-media-library";

export type MediaType = "photo" | "video";

export type VaultItem = {
  id: string;
  type: MediaType;
  uri: string; // local file URI inside app sandbox
  createdAt: number;
};

export type AppSettings = {
  pin?: string;
  pinFailedAttempts?: number;
  pinLockoutUntil?: number;
};

function getBaseDirectory(): string | null {
  // Prefer documentDirectory (persistent). Some environments may return null; fall back to cacheDirectory.
  // Both are local to the device within the app sandbox.
  const dd = FileSystem.documentDirectory;
  if (typeof dd === "string" && dd.length > 0) return dd;
  const cd = FileSystem.cacheDirectory;
  if (typeof cd === "string" && cd.length > 0) return cd;
  return null;
}

function getPaths() {
  const base = getBaseDirectory();
  if (!base) return null;
  return {
    ROOT_DIR: `${base}vault/`,
    ITEMS_JSON: `${base}vault-items.json`,
    SETTINGS_JSON: `${base}vault-settings.json`,
  };
}

async function ensureVaultDir() {
  const p = getPaths();
  if (!p) {
    const dd = String((FileSystem as any).documentDirectory);
    const cd = String((FileSystem as any).cacheDirectory);
    if (typeof __DEV__ !== "undefined" && __DEV__) {
      throw new Error(`FS_BASEDIR_MISSING: documentDirectory=${dd} cacheDirectory=${cd}`);
    }
    throw new Error("FS_BASEDIR_MISSING");
  }
  const info = await FileSystem.getInfoAsync(p.ROOT_DIR);
  if (!info.exists) await FileSystem.makeDirectoryAsync(p.ROOT_DIR, { intermediates: true });
}

function makeId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function extFromUri(uri: string, fallback: string) {
  const m = uri.match(/\.([a-zA-Z0-9]+)(?:\?|#|$)/);
  return m ? m[1].toLowerCase() : fallback;
}

async function resolveToLocalUri(params: { uri: string; assetId?: string | null }): Promise<string> {
  const { uri, assetId } = params;

  // iOS can sometimes provide ph:// URIs; resolve via MediaLibrary when possible.
  const candidateAssetId =
    assetId && assetId.length > 0
      ? assetId
      : typeof uri === "string" && uri.startsWith("ph://")
        ? uri.replace("ph://", "")
        : null;

  if (candidateAssetId) {
    try {
      const perm = await MediaLibrary.requestPermissionsAsync();
      if (perm.status === "granted") {
        const info = await MediaLibrary.getAssetInfoAsync(candidateAssetId);
        if (info?.localUri) return info.localUri;
      }
    } catch {
      // ignore
    }
  }

  return uri;
}

export async function importAssetToVault(params: {
  sourceUri: string;
  type: MediaType;
  sourceAssetId?: string | null;
  sourceBase64?: string | null; // photos only
}): Promise<VaultItem> {
  await ensureVaultDir();
  const p = getPaths();
  if (!p) {
    const dd = String((FileSystem as any).documentDirectory);
    const cd = String((FileSystem as any).cacheDirectory);
    if (typeof __DEV__ !== "undefined" && __DEV__) {
      throw new Error(`FS_BASEDIR_MISSING: documentDirectory=${dd} cacheDirectory=${cd}`);
    }
    throw new Error("FS_BASEDIR_MISSING");
  }
  const id = makeId();

  const localSource = await resolveToLocalUri({ uri: params.sourceUri, assetId: params.sourceAssetId });
  const ext =
    params.type === "photo"
      ? // If we end up writing from base64, we will use jpg.
        extFromUri(localSource, "jpg")
      : extFromUri(localSource, "mp4");
  const dest = `${p.ROOT_DIR}${params.type}-${id}.${ext}`;

  try {
    // Preferred: copy the selected file into app sandbox (works for file:// URIs).
    await FileSystem.copyAsync({ from: localSource, to: dest });
  } catch (e: any) {
    // Fallback for iOS photo library ph:// URIs when local file isn't accessible.
    if (params.type === "photo" && params.sourceBase64 && params.sourceBase64.length > 0) {
      try {
        await FileSystem.writeAsStringAsync(dest, params.sourceBase64, { encoding: FileSystem.EncodingType.Base64 });
      } catch (w: any) {
        const wMsg = typeof w?.message === "string" ? w.message : String(w);
        throw new Error(`WRITE_BASE64_FAILED: ${wMsg}`);
      }
    } else {
      // Make it easier to detect in UI
      const hint =
        typeof localSource === "string" && localSource.startsWith("ph://")
          ? "PH_URI"
          : typeof params.sourceUri === "string" && params.sourceUri.startsWith("ph://")
            ? "PH_URI"
            : "COPY_FAILED";
      const msg = typeof e?.message === "string" ? e.message : String(e);
      throw new Error(`${hint}: ${msg}`);
    }
  }
  return { id, type: params.type, uri: dest, createdAt: Date.now() };
}

export async function deleteVaultItem(item: VaultItem): Promise<void> {
  try {
    const info = await FileSystem.getInfoAsync(item.uri);
    if (info.exists) await FileSystem.deleteAsync(item.uri, { idempotent: true });
  } catch {
    // ignore
  }
}

export async function deleteAllVaultFiles(): Promise<void> {
  const p = getPaths();
  if (!p) return;
  try {
    const info = await FileSystem.getInfoAsync(p.ROOT_DIR);
    if (info.exists) await FileSystem.deleteAsync(p.ROOT_DIR, { idempotent: true });
  } catch {
    // ignore
  }
  try {
    await ensureVaultDir();
  } catch {
    // ignore
  }
}

export async function readItems(): Promise<VaultItem[]> {
  const p = getPaths();
  if (!p) return [];
  try {
    const info = await FileSystem.getInfoAsync(p.ITEMS_JSON);
    if (!info.exists) return [];
    const raw = await FileSystem.readAsStringAsync(p.ITEMS_JSON);
    const parsed = JSON.parse(raw) as VaultItem[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x) => x && typeof x.id === "string" && (x.type === "photo" || x.type === "video") && typeof x.uri === "string");
  } catch {
    return [];
  }
}

export async function writeItems(items: VaultItem[]): Promise<void> {
  const p = getPaths();
  if (!p) return;
  await FileSystem.writeAsStringAsync(p.ITEMS_JSON, JSON.stringify(items), { encoding: FileSystem.EncodingType.UTF8 });
}

export async function readSettings(): Promise<AppSettings> {
  const p = getPaths();
  if (!p) return {};
  try {
    const info = await FileSystem.getInfoAsync(p.SETTINGS_JSON);
    if (!info.exists) return {};
    const raw = await FileSystem.readAsStringAsync(p.SETTINGS_JSON);
    const parsed = JSON.parse(raw) as AppSettings;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export async function writeSettings(settings: AppSettings): Promise<void> {
  const p = getPaths();
  if (!p) return;
  await FileSystem.writeAsStringAsync(p.SETTINGS_JSON, JSON.stringify(settings), { encoding: FileSystem.EncodingType.UTF8 });
}

export async function resetVaultData(): Promise<void> {
  const p = getPaths();
  if (!p) return;
  await deleteAllVaultFiles();
  try {
    await FileSystem.deleteAsync(p.ITEMS_JSON, { idempotent: true });
    await FileSystem.deleteAsync(p.SETTINGS_JSON, { idempotent: true });
  } catch {
    // ignore
  }
}

