import React from "react";
import { Stack } from "expo-router";
import { StoreProvider } from "../src/store";

export default function Layout() {
  return (
    <StoreProvider>
      <Stack>
        <Stack.Screen name="lock" options={{ headerShown: false }} />
        <Stack.Screen name="vault" options={{ title: "Vault" }} />
        <Stack.Screen name="detail" options={{ title: "Detail" }} />
        <Stack.Screen name="settings" options={{ title: "Settings" }} />
        <Stack.Screen name="change-pin" options={{ title: "Change PIN" }} />
      </Stack>
    </StoreProvider>
  );
}

