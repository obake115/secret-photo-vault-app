import React from "react";
import { Alert, Button, Image, StyleSheet, Text, View } from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useRequireUnlocked } from "../src/use-require-unlocked";
import { HeaderLockButton } from "../src/HeaderLockButton";
import { t } from "../src/i18n";
import { useStore } from "../src/store";
import { Video, ResizeMode } from "expo-av";

export default function DetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { ready, unlocked } = useRequireUnlocked();
  const { items, deleteItem } = useStore();
  if (!ready) return null;
  if (!unlocked) return null;

  const item = items.find((x) => x.id === id);

  const handleBack = () => {
    console.log("Back to Vault List");
    router.push("/vault");
  };

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: t("detailTitle"),
          headerRight: () => <HeaderLockButton />,
        }}
      />
      <Text style={styles.title}>{t("detailTitle")}</Text>

      {!item ? (
        <Text style={styles.subtitle}>{t("notFound")}</Text>
      ) : item.type === "photo" ? (
        <Image source={{ uri: item.uri }} style={styles.preview} resizeMode="contain" />
      ) : (
        <View style={styles.videoWrap}>
          <Video
            source={{ uri: item.uri }}
            style={styles.video}
            useNativeControls
            resizeMode={ResizeMode.CONTAIN}
          />
        </View>
      )}

      <View style={styles.spacer} />
      <Button title={t("back")} onPress={handleBack} />

      {item ? (
        <>
          <View style={styles.spacer} />
          <Button
            title={t("delete")}
            color="#b00020"
            onPress={() => {
              Alert.alert(t("deleteConfirmTitle"), t("deleteConfirmMessage"), [
                { text: t("cancel"), style: "cancel" },
                {
                  text: t("delete"),
                  style: "destructive",
                  onPress: async () => {
                    await deleteItem(item.id);
                    router.replace("/vault");
                  },
                },
              ]);
            }}
          />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center" },
  title: { fontSize: 24, marginBottom: 6 },
  subtitle: { fontSize: 14, opacity: 0.7 },
  spacer: { height: 14 },
  card: { marginTop: 14, padding: 12, borderWidth: 1, borderColor: "#ddd", borderRadius: 8, width: "80%" },
  preview: { width: "90%", height: 320, backgroundColor: "#f6f6f6", borderRadius: 8, marginTop: 14 },
  videoWrap: { width: "90%", height: 320, backgroundColor: "#f6f6f6", borderRadius: 8, marginTop: 14 },
  video: { width: "100%", height: "100%", borderRadius: 8 },
});

