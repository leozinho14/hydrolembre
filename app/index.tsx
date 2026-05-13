import { Redirect } from 'expo-router';

// Redirect root "/" to the welcome screen on first open.
// After the user taps "Começar agora", expo-router replaces the stack
// with "(tabs)", so this only runs once per cold-start.
export default function Index() {
  return <Redirect href="/welcome" />;
}
