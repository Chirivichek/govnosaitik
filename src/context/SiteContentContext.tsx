import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { vtuberConfig, type VTuberConfig } from '../data/vtuberConfig';
import { fetchSiteContent } from '../lib/siteContent';

interface SiteContentContextValue {
  /** Текущий контент сайта (Supabase или локальный fallback). */
  config: VTuberConfig;
  loading: boolean;
  refresh: () => Promise<void>;
}

const SiteContentContext = createContext<SiteContentContextValue | undefined>(undefined);

export function SiteContentProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<VTuberConfig>(vtuberConfig);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const nextConfig = await fetchSiteContent();
      setConfig(nextConfig);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <SiteContentContext.Provider value={{ config, loading, refresh }}>
      {children}
    </SiteContentContext.Provider>
  );
}

export function useSiteContent(): SiteContentContextValue {
  const context = useContext(SiteContentContext);
  if (!context) {
    throw new Error('useSiteContent должен использоваться внутри SiteContentProvider');
  }
  return context;
}
