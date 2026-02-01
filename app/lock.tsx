import React, { useEffect, useMemo, useRef, useState } from "react";
import { Button, StyleSheet, Text, TextInput, View, Vibration } from "react-native";
import { useRouter } from "expo-router";
import { t } from "../src/i18n";
import { useStore } from "../src/store";

export default function LockScreen() {
  const router = useRouter();
  const { ready, pinSet, setPin, unlock, verifyPin, unlocked, pinLockoutUntil, recordFailedUnlockAttempt, resetPinSecurity } = useStore();

  const [pin, setPinInput] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const inputRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);

  const isValidLength = useMemo(() => pin.length === 4, [pin.length]);
  const remainingMs = useMemo(() => Math.max(0, (pinLockoutUntil ?? 0) - Date.now()), [pinLockoutUntil, tick]);
  const lockedOut = pinSet && remainingMs > 0;
  const remainingSec = useMemo(() => Math.ceil(remainingMs / 1000), [remainingMs]);

  const goVault = () => router.replace("/vault");

  useEffect(() => {
    const timer = setTimeout(() => inputRef.current?.focus(), 200);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!pinSet) return;
    const id = setInterval(() => setTick(Date.now()), 500);
    return () => clearInterval(id);
  }, [pinSet]);

  useEffect(() => {
    if (ready && unlocked) goVault();
  }, [ready, unlocked]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleUnlock = async () => {
    if (lockedOut) {
      setError(null);
      Vibration.vibrate(40);
      setPinInput("");
      inputRef.current?.focus();
      return;
    }
    if (!isValidLength) {
      setError(t("pinInvalid"));
      Vibration.vibrate(40);
      return;
    }
    if (!verifyPin(pin)) {
      const res = await recordFailedUnlockAttempt();
      if (res.lockedOutUntil > 0) {
        setError(null);
      } else {
        setError(t("pinWrong"));
      }
      Vibration.vibrate(60);
      setPinInput("");
      inputRef.current?.focus();
      return;
    }
    setError(null);
    setPinInput("");
    setConfirm("");
    await resetPinSecurity();
    unlock();
    goVault();
  };

  const handleSetPin = async () => {
    if (!isValidLength) {
      setError(t("pinInvalid"));
      Vibration.vibrate(40);
      return;
    }
    if (pin !== confirm) {
      setError(t("pinMismatch"));
      Vibration.vibrate(60);
      return;
    }
    setError(null);
    await setPin(pin);
    setPinInput("");
    setConfirm("");
    unlock();
    goVault();
  };

  useEffect(() => {
    if (!ready) return;
    if (lockedOut) return;
    if (pin.length === 4) {
      if (pinSet) {
        handleUnlock();
      } else {
        confirmRef.current?.focus();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin, ready, pinSet, lockedOut]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{pinSet ? t("lockTitle") : t("setPinTitle")}</Text>
      <Text style={styles.subtitle}>{t("appName")}</Text>
      <View style={styles.spacer} />
      {!ready ? <Text>{t("loading")}</Text> : null}
      {lockedOut ? (
        <Text style={styles.lockout}>
          {t("pinLockedOut")} ({t("tryAgainInSeconds")} {remainingSec})
        </Text>
      ) : null}
      <TextInput
        ref={inputRef}
        value={pin}
        onChangeText={(v) => {
          const next = v.replace(/\D/g, "").slice(0, 4);
          setPinInput(next);
          if (error) setError(null);
        }}
        onFocus={() => {
          setPinInput("");
          if (error) setError(null);
        }}
        placeholder={t("pinPlaceholder")}
        keyboardType="number-pad"
        inputMode="numeric"
        secureTextEntry
        maxLength={4}
        style={styles.input}
        editable={!lockedOut}
      />
      {!pinSet ? (
        <>
          <View style={styles.spacerSmall} />
          <TextInput
            ref={confirmRef}
            value={confirm}
            onChangeText={(v) => {
              const next = v.replace(/\D/g, "").slice(0, 4);
              setConfirm(next);
              if (error) setError(null);
            }}
            placeholder={t("confirmPin")}
            keyboardType="number-pad"
            inputMode="numeric"
            secureTextEntry
            maxLength={4}
            style={styles.input}
            editable={!lockedOut}
          />
        </>
      ) : null}
      {error && !lockedOut ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.spacer} />
      <Button title={pinSet ? t("unlock") : t("setPin")} onPress={pinSet ? handleUnlock : handleSetPin} disabled={lockedOut} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center" },
  title: { fontSize: 24, marginBottom: 6 },
  subtitle: { fontSize: 14, opacity: 0.7 },
  spacer: { height: 16 },
  spacerSmall: { height: 10 },
  input: {
    width: "70%",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    textAlign: "center",
    fontSize: 18,
    letterSpacing: 6,
  },
  error: { marginTop: 10, color: "#b00020" },
  lockout: { marginBottom: 10, color: "#b00020" },
});

