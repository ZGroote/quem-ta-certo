// Placeholder for the "+" tab; pressing it opens /novo (see (tabs)/_layout.tsx). Only reached by direct URL.
import { Redirect } from "expo-router";

export default function Abrir() {
  return <Redirect href="/novo" />;
}
