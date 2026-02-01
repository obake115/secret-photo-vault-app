import React, { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Button, StyleSheet, Text, TextInput, View } from "react-native";
import { Stack, useRouter } from "expo-router";
import { HeaderLockButton } from "../src/HeaderLockButton";
import { t } from "../src/i18n";
import { useRequireUnlocked } from "../src/use-require-unlocked";
import { useStore } from "../src/store";

export default function ChangePinScreen() {
  const router = useRouter();
  const { ready, unlocked } = useRequireUnlocked();
  const { pinSet, changePin } = useStore();
  if (!ready) return null;
  if (!unlocked) return null;

  const [currentPin, setCurrentPin] = useState("");
  const [nextPin, setNextPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");

  const currentRef = useRef<TextInput>(null);
  const nextRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);

  useEffect(() => {
    const timer = setTimeout(() => (pinSet ? currentRef.current?.focus() : nextRef.current?.focus()), 200);
    return () => clearTimeout(timer);
  }, [pinSet]);

  const valid = useMemo(() => {
    const okLen = nextPin.length === 4 && confirmPin.length === 4;
    const okMatch = nextPin === confirmPin;
    const okCur = !pinSet || currentPin.length === 4;
    return okLen && okMatch && okCur;
  }, [confirmPin.length, currentPin.length, nextPin, nextPin.length, pinSet]);

  const save = async () => {
    if (nextPin.length !== 4 || confirmPin.length !== 4) {
      Alert.alert(t("error"), t("pinInvalid"), [{ text: t("ok") }]);
      return;
    }
    if (nextPin !== confirmPin) {
      Alert.alert(t("error"), t("pinMismatch"), [{ text: t("ok") }]);
      return;
    }
    const ok = await changePin({ currentPin: pinSet ? currentPin : undefined, nextPin });
    if (!ok) {
      Alert.alert(t("error"), t("pinWrong"), [{ text: t("ok") }]);
      return;
    }
    setCurrentPin("");
    setNextPin("");
    setConfirmPin("");
    Alert.alert(t("ok"), "", [{ text: t("ok"), onPress: () => router.back() }]);
  };

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: t("changePin"),
          headerRight: () => <HeaderLockButton />,
        }}
      />

      <Text style={styles.title}>{t("changePin")}</Text>
      <View style={styles.spacer} />

      {pinSet ? (
        <>
          <TextInput
            ref={currentRef}
            value={currentPin}
            onChangeText={(v) => setCurrentPin(v.replace(/\D/g, "").slice(0, 4))}
            placeholder={t("currentPin")}
            keyboardType="number-pad"
            secureTextEntry
            maxLength={4}
            style={styles.input}
            returnKeyType="next"
            onSubmitEditing={() => nextRef.current?.focus()}
          />
          <View style={styles.spacerSmall} />
        </>
      ) : null}

      <TextInput
        ref={nextRef}
        value={nextPin}
        onChangeText={(v) => setNextPin(v.replace(/\D/g, "").slice(0, 4))}
        placeholder={t("newPin")}
        keyboardType="number-pad"
        secureTextEntry
        maxLength={4}
        style={styles.input}
        returnKeyType="next"
        onSubmitEditing={() => confirmRef.current?.focus()}
      />
      <View style={styles.spacerSmall} />
      <TextInput
        ref={confirmRef}
        value={confirmPin}
        onChangeText={(v) => setConfirmPin(v.replace(/\D/g, "").slice(0, 4))}
        placeholder={t("confirmNewPin")}
        keyboardType="number-pad"
        secureTextEntry
        maxLength={4}
        style={styles.input}
        returnKeyType="done"
        onSubmitEditing={save}
      />

      <View style={styles.spacer} />
      <Button title={t("save")} onPress={save} disabled={!valid} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 24, paddingHorizontal: 16 },
  title: { fontSize: 24, marginBottom: 6 },
  spacer: { height: 16 },
  spacerSmall: { height: 10 },
  input: {
    width: "100%",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
});

