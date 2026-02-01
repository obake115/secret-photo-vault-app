import * as Localization from "expo-localization";

type Lang = "ja" | "en";

const dict: Record<Lang, Record<string, string>> = {
  ja: {
    appName: "Kawa Vault",
    loading: "読み込み中…",

    // lock / pin
    lockTitle: "PIN を入力",
    setPinTitle: "PIN を設定",
    pinPlaceholder: "PIN（4桁）",
    confirmPin: "PIN をもう一度（4桁）",
    unlock: "解除",
    setPin: "設定",
    pinInvalid: "PINは4桁で入力してください。",
    pinMismatch: "PINが一致しません。",
    pinWrong: "PINが違います。",
    pinLockedOut: "一定回数失敗したためロックしました。",
    tryAgainInSeconds: "再試行まで",

    // vault
    vaultTitle: "Vault",
    photosVideos: "写真 / 動画",
    addPhoto: "写真を追加",
    addVideo: "動画を追加",
    settings: "設定",
    emptyVault: "まだ保存がありません",
    photos: "写真",
    videos: "動画",
    tapToOpen: "タップして開く",
    lockNow: "今すぐロック",

    // detail
    detailTitle: "詳細",
    notFound: "見つかりませんでした。",
    back: "戻る",
    delete: "削除",
    deleteConfirmTitle: "削除しますか？",
    deleteConfirmMessage: "この項目を削除します。元に戻せません。",
    cancel: "キャンセル",
    ok: "OK",

    // settings
    countsTitle: "保存数",
    photoCount: "写真",
    videoCount: "動画",
    limitTitle: "無料上限",
    storageTitle: "データ管理",
    deleteAll: "全削除",
    resetApp: "リセット",
    changePin: "PIN変更",
    deleteAllConfirmTitle: "全削除しますか？",
    deleteAllConfirmMessage: "すべての写真/動画を削除します。元に戻せません。",
    resetConfirmTitle: "リセットしますか？",
    resetConfirmMessage: "PIN と保存データをすべて削除します。元に戻せません。",

    // change pin
    currentPin: "現在のPIN",
    newPin: "新しいPIN（4桁）",
    confirmNewPin: "新しいPIN（確認）",
    save: "保存",

    // limits
    limitReached: "上限に達しました",
    limitReachedMessage: "無料の保存上限に達しました。削除して枠を空けてください。",

    // generic errors
    error: "エラー",
    somethingWentWrong: "エラーが発生しました。もう一度お試しください。",
    permissionDenied: "権限が許可されていません。",
    iCloudNotDownloaded: "この写真/動画が端末に保存されていない可能性があります。端末にダウンロードしてから再試行してください。",
  },
  en: {
    appName: "Kawa Vault",
    loading: "Loading…",

    lockTitle: "Enter PIN",
    setPinTitle: "Set PIN",
    pinPlaceholder: "PIN (4 digits)",
    confirmPin: "Confirm PIN (4 digits)",
    unlock: "Unlock",
    setPin: "Set",
    pinInvalid: "PIN must be 4 digits.",
    pinMismatch: "PINs do not match.",
    pinWrong: "Wrong PIN.",
    pinLockedOut: "Locked due to failed attempts.",
    tryAgainInSeconds: "Try again in",

    vaultTitle: "Vault",
    photosVideos: "Photos / Videos",
    addPhoto: "Add Photo",
    addVideo: "Add Video",
    settings: "Settings",
    emptyVault: "No items yet",
    photos: "Photos",
    videos: "Videos",
    tapToOpen: "Tap to open",
    lockNow: "Lock now",

    detailTitle: "Detail",
    notFound: "Not found.",
    back: "Back",
    delete: "Delete",
    deleteConfirmTitle: "Delete?",
    deleteConfirmMessage: "This cannot be undone.",
    cancel: "Cancel",
    ok: "OK",

    countsTitle: "Counts",
    photoCount: "Photos",
    videoCount: "Videos",
    limitTitle: "Free limits",
    storageTitle: "Data",
    deleteAll: "Delete all",
    resetApp: "Reset",
    changePin: "Change PIN",
    deleteAllConfirmTitle: "Delete all?",
    deleteAllConfirmMessage: "This cannot be undone.",
    resetConfirmTitle: "Reset app?",
    resetConfirmMessage: "This deletes PIN and all saved items.",

    currentPin: "Current PIN",
    newPin: "New PIN (4 digits)",
    confirmNewPin: "Confirm new PIN",
    save: "Save",

    limitReached: "Limit reached",
    limitReachedMessage: "You reached the free limit. Delete items to free up space.",

    error: "Error",
    somethingWentWrong: "Something went wrong. Please try again.",
    permissionDenied: "Permission denied.",
    iCloudNotDownloaded: "This item may not be downloaded to your device yet. Please download it and try again.",
  },
};

function getLang(): Lang {
  const tag = (Localization.getLocales?.()[0]?.languageTag ?? Localization.locale ?? "en").toLowerCase();
  if (tag.startsWith("ja")) return "ja";
  return "en";
}

export function t(key: string): string {
  const lang = getLang();
  return dict[lang]?.[key] ?? dict.en[key] ?? key;
}

