import { createContext, useContext, useMemo, useState } from "react";

const AnalyticsRefreshContext = createContext(null);

export function AnalyticsRefreshProvider({ children }) {
  const [revision, setRevision] = useState(0);
  const value = useMemo(() => ({
    revision,
    refreshAnalytics: () => setRevision((current) => current + 1)
  }), [revision]);

  return (
    <AnalyticsRefreshContext.Provider value={value}>
      {children}
    </AnalyticsRefreshContext.Provider>
  );
}

export function useAnalyticsRefresh() {
  const context = useContext(AnalyticsRefreshContext);
  if (!context) throw new Error("useAnalyticsRefresh must be used within AnalyticsRefreshProvider");
  return context;
}
