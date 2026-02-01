import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { useRouter } from "expo-router";
import { useStore } from "./store";
import { t } from "./i18n";

export function HeaderLockButton() {
  const router = useRouter();
  const { lock } = useStore();

  return (
    <Pressable
      onPress={() => {
        console.log("Header Lock");
        lock();
        router.replace("/lock");
      }}
      hitSlop={10}
      style={styles.button}
    >
      <Text style={styles.text}>{t("lockNow")}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { paddingHorizontal: 10, paddingVertical: 6 },
  text: { fontSize: 16, fontWeight: "600" },
});

