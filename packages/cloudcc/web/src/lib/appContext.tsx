import { createContext, useContext } from 'react';
import type { MetaResponse, OverviewResponse, StatusResponse } from '@shared/api';

export interface AppCtx {
  status: StatusResponse;
  overview?: OverviewResponse;
  meta?: MetaResponse;
  refreshOverview: () => Promise<void>;
  /** number of enabled profiles; switcher and badges only show when > 1 */
  multiProfile: boolean;
  profileFilter: string | 'all';
  setProfileFilter: (id: string | 'all') => void;
  profileLabel: (id: string) => string;
  /** opens the floating search (also Cmd/Ctrl+K) */
  openSearch: () => void;
}

export const AppContext = createContext<AppCtx | null>(null);
export function useApp(): AppCtx {
  const c = useContext(AppContext);
  if (!c) throw new Error('useApp outside provider');
  return c;
}
