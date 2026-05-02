import { useState } from "react";
import { useSessionStore } from "@/state/store";
import { getPassword } from "@/lib/env";
import { PasswordGate } from "@/components/PasswordGate";
import { ConsentScreen } from "@/components/ConsentScreen";
import { ListeningScreen } from "@/components/ListeningScreen";

export function App() {
  const [unlocked, setUnlocked] = useState<boolean>(() => getPassword() !== null);
  const consentAcceptedAt = useSessionStore((s) => s.consentAcceptedAt);

  if (!unlocked) {
    return <PasswordGate onUnlock={() => setUnlocked(true)} />;
  }
  if (!consentAcceptedAt) {
    return <ConsentScreen />;
  }
  return <ListeningScreen onAuthFailed={() => setUnlocked(false)} />;
}
