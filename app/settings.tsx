import React, { useMemo } from "react";
import { Alert, Button, StyleSheet, Text, View } from "react-native";
import { Stack, useRouter } from "expo-router";
import { HeaderLockButton } from "../src/HeaderLockButton";
import { t } from "../src/i18n";
import { useRequireUnlocked } from "../src/use-require-unlocked";
import { useStore } from "../src/store";

export default function SettingsScreen() {
  const router = useRouter();
  const { ready, unlocked } = useRequireUnlocked();
  const { counts, limits, deleteAllItems, resetApp, lock, isPremium } = useStore();
  if (!ready) return null;
  if (!unlocked) return null;

  const limitText = useMemo(() => {
    const photoLimit = limits.photo === null ? "∞" : String(limits.photo);
    const videoLimit = limits.video === null ? "∞" : String(limits.video);
    return `${t("photoCount")}: ${counts.photo}/${photoLimit}  ${t("videoCount")}: ${counts.video}/${videoLimit}`;
  }, [counts.photo, counts.video, limits.photo, limits.video]);

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: t("settings"),
          headerRight: () => <HeaderLockButton />,
        }}
      />

      <Text style={styles.title}>{t("settings")}</Text>
      <View style={styles.spacer} />

      <Text style={styles.section}>{t("countsTitle")}</Text>
      <Text style={styles.text}>{limitText}</Text>
      {isPremium ? null : <Text style={styles.note}>{t("limitTitle")}: {t("photoCount")} {limits.photo} / {t("videoCount")} {limits.video}</Text>}

      <View style={styles.spacer} />
      <Text style={styles.section}>{t("storageTitle")}</Text>

      <View style={styles.btn}>
        <Button title={t("changePin")} onPress={() => router.push("/change-pin")} />
      </View>

      <View style={styles.btn}>
        <Button
          title={t("lockNow")}
          onPress={() => {
            lock();
            router.replace("/lock");
          }}
        />
      </View>

      <View style={styles.btn}>
        <Button
          title={t("deleteAll")}
          color="#b00020"
          onPress={() => {
            Alert.alert(t("deleteAllConfirmTitle"), t("deleteAllConfirmMessage"), [
              { text: t("cancel"), style: "cancel" },
              {
                text: t("delete"),
                style: "destructive",
                onPress: async () => {
                  await deleteAllItems();
                },
              },
            ]);
          }}
        />
      </View>

      <View style={styles.btn}>
        <Button
          title={t("resetApp")}
          color="#b00020"
          onPress={() => {
            Alert.alert(t("resetConfirmTitle"), t("resetConfirmMessage"), [
              { text: t("cancel"), style: "cancel" },
              {
                text: t("ok"),
                style: "destructive",
                onPress: async () => {
                  await resetApp();
                  router.replace("/lock");
                },
              },
            ]);
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 24, paddingHorizontal: 16 },
  title: { fontSize: 24, marginBottom: 6 },
  spacer: { height: 14 },
  section: { fontSize: 16, fontWeight: "600", marginBottom: 6 },
  text: { fontSize: 14, opacity: 0.85 },
  note: { marginTop: 6, fontSize: 12, opacity: 0.7 },
  btn: { marginTop: 10 },
});

