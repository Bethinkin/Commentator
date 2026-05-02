import { useState } from "react";
import { setPassword } from "@/lib/env";
import { colors, radii, spacing, type } from "@/theme/tokens";

interface Props {
  onUnlock: () => void;
}

export function PasswordGate({ onUnlock }: Props) {
  const [value, setValue] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return;
    setPassword(value.trim());
    onUnlock();
  };

  return (
    <div
      style={{
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: spacing.lg,
      }}
    >
      <form
        onSubmit={submit}
        style={{
          width: "100%",
          maxWidth: 360,
          display: "flex",
          flexDirection: "column",
          gap: spacing.lg,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: spacing.sm }}>
          <h1
            style={{
              margin: 0,
              fontSize: type.display,
              fontWeight: 700,
              color: colors.text,
            }}
          >
            Commentator
          </h1>
          <p style={{ margin: 0, color: colors.textMuted, fontSize: type.body, lineHeight: "24px" }}>
            Enter your access password to continue.
          </p>
        </div>
        <input
          type="password"
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Password"
          style={{
            background: colors.surface,
            color: colors.text,
            border: `1px solid ${colors.border}`,
            borderRadius: radii.md,
            padding: `${spacing.md}px ${spacing.md}px`,
            fontSize: type.body,
            outline: "none",
          }}
        />
        <button
          type="submit"
          style={{
            background: colors.accent,
            color: colors.text,
            border: "none",
            borderRadius: radii.pill,
            padding: `${spacing.md}px`,
            fontSize: type.body,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Continue
        </button>
      </form>
    </div>
  );
}
