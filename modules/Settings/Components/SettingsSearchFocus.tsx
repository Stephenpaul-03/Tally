import React from "react";

type Request = { label: string; sequence: number; expiresAt: number };
export const SettingsSearchFocusContext = React.createContext<{
  request: Request | null;
  reveal: (label: string) => void;
  claim: (request: Request) => boolean;
} | null>(null);
export const SettingsSearchDestinationReady = React.createContext(true);

export function SettingsSearchFocusProvider({ children }: { children: React.ReactNode }) {
  const [request, setRequest] = React.useState<Request | null>(null);
  const sequence = React.useRef(0);
  const claimed = React.useRef(0);
  const reveal = React.useCallback((label: string) => {
    setRequest({ label, sequence: ++sequence.current, expiresAt: Date.now() + 4000 });
  }, []);
  const claim = React.useCallback((next: Request) => {
    if (next.sequence !== sequence.current || claimed.current === next.sequence || Date.now() > next.expiresAt) return false;
    claimed.current = next.sequence;
    return true;
  }, []);
  const value = React.useMemo(() => ({ request, reveal, claim }), [request, reveal, claim]);
  return <SettingsSearchFocusContext.Provider value={value}>{children}</SettingsSearchFocusContext.Provider>;
}

export function useSettingsSearchFocus() {
  return React.useContext(SettingsSearchFocusContext);
}
