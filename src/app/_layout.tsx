import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen
        name="(tabs)"
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="wardrobe/add-item"
        options={{ title: 'Add Item', headerShown: true }}
      />
    </Stack>
  );
}
