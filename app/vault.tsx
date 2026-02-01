import React from "react";
import { Alert, Button, FlatList, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Stack, useRouter } from "expo-router";
import { HeaderLockButton } from "../src/HeaderLockButton";
import { AdBanner } from "../src/AdBanner";
import { t } from "../src/i18n";
import { useRequireUnlocked } from "../src/use-require-unlocked";
import { type VaultItem } from "../src/storage";
import { useStore } from "../src/store";

export default function VaultListScreen() {
  const router = useRouter();
  const { ready, unlocked } = useRequireUnlocked();
  const { items, addFromPicker, deleteItem, isPremium } = useStore();
  if (!ready) return null;
  if (!unlocked) return null;

  const goToSettings = () => router.push("/settings");

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: t("vaultTitle"),
          headerRight: () => <HeaderLockButton />,
        }}
      />
      <Text style={styles.title}>{t("vaultTitle")}</Text>
      <Text style={styles.subtitle}>{t("photosVideos")}</Text>

      <View style={styles.actions}>
        <Button title={t("addPhoto")} onPress={() => addFromPicker("photo")} />
        <View style={styles.actionsSpacer} />
        <Button title={t("addVideo")} onPress={() => addFromPicker("video")} />
        <View style={styles.actionsSpacer} />
        <Button title={t("settings")} onPress={goToSettings} />
      </View>

      <View style={styles.spacer} />
      {items.length === 0 ? <Text style={styles.empty}>{t("emptyVault")}</Text> : null}
      <FlatList
        style={styles.list}
        contentContainerStyle={styles.listContent}
        data={items}
        keyExtractor={(item) => `${item.type}-${item.id}`}
        renderItem={({ item }: { item: VaultItem }) => {
          const label = item.type === "photo" ? t("photos") : t("videos");
          return (
            <Pressable
              style={styles.row}
              onPress={() => {
                router.push({ pathname: "/detail", params: { id: item.id } });
              }}
              onLongPress={() => {
                Alert.alert(t("deleteConfirmTitle"), t("deleteConfirmMessage"), [
                  { text: t("cancel"), style: "cancel" },
                  { text: t("delete"), style: "destructive", onPress: () => deleteItem(item.id) },
                ]);
              }}
            >
              {item.type === "photo" ? (
                <Image source={{ uri: item.uri }} style={styles.thumb} />
              ) : (
                <View style={styles.videoThumb}>
                  <Text style={styles.videoThumbText}>VIDEO</Text>
                </View>
              )}
              <View style={styles.rowBody}>
                <Text style={styles.rowTitle}>
                  {label} #{item.id.slice(0, 6)}
                </Text>
                <Text style={styles.rowHint}>{t("tapToOpen")}</Text>
              </View>
            </Pressable>
          );
        }}
      />
      <AdBanner enabled={!isPremium} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 24, paddingHorizontal: 16 },
  title: { fontSize: 24, marginBottom: 6 },
  subtitle: { fontSize: 14, opacity: 0.7 },
  spacer: { height: 14 },
  actions: { flexDirection: "row", alignItems: "center" },
  actionsSpacer: { width: 10 },
  list: { flex: 1 },
  listContent: { paddingTop: 8, paddingBottom: 12, gap: 10 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    gap: 12,
  },
  thumb: { width: 48, height: 48, borderRadius: 6, backgroundColor: "#f3f3f3" },
  videoThumb: {
    width: 48,
    height: 48,
    borderRadius: 6,
    backgroundColor: "#222",
    alignItems: "center",
    justifyContent: "center",
  },
  videoThumbText: { color: "white", fontSize: 10, letterSpacing: 0.5 },
  rowBody: { flex: 1 },
  rowTitle: { fontSize: 16, marginBottom: 4 },
  rowHint: { fontSize: 12, opacity: 0.7 },
  empty: { opacity: 0.7, marginBottom: 8 },
});

