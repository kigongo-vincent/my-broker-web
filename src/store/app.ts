import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { FilterColumn } from "../pages/tabs/user/Filter";
import { PostI } from "../components/pages/tabs/Post";
import { AuthIntent, currentPath } from "../utils/authRedirect";

export interface BottomSheetContentI {
  title: string;
  body: string;
  action: { title: string; method: () => void };
  /** where to return / what to finish after login (see utils/authRedirect) */
  intent?: AuthIntent;
}

interface AlertI {
  title?: string;
  body: string;
}

export interface AppStoreI {
  completeOnBoarding?: boolean;
  setCompleteOnBoarding?: (v: boolean) => void;
  showInstall: boolean;
  setShowInstall: (v: boolean) => void;
  refresh: boolean;
  setRefresh?: (val: boolean) => void;
  filters: FilterColumn[];
  showHomeBadge: boolean;
  setShowHomeBadge: () => void;
  unread: number;
  setUnread: (v: number) => void;
  error: AlertI;
  postToUpdate?: PostI;
  setPostToUpdate: (p?: PostI) => void;
  setError: (e: AlertI) => void;
  success: AlertI;
  setSuccess: (e: AlertI) => void;
  favouritesCount: number;
  setFavouritesCount: (c: number) => void;
  RootBottomContent?: BottomSheetContentI;
  setRootBottomContent: (c?: BottomSheetContentI) => void;
  LoginPrompt: (page: string, intent?: AuthIntent) => void;
  selectedPost?: PostI;
  setSelectedPost: (p?: PostI) => void;
  updateFilters: (c: FilterColumn[]) => void;
  removeFilter: (column: string) => void;
}
const STORAGE_KEY = "app";
export const useAppStore = create<AppStoreI>()(
  persist(
    (set, get) => ({
      postToUpdate: undefined,
      showInstall: true,
      setShowInstall: (v) => {
        set({ showInstall: v });
      },
      refresh: false,
      setRefresh: (val: boolean) => set({ refresh: val }),
      setPostToUpdate: (p) => {
        set({ postToUpdate: p });
      },
      completeOnBoarding: false,
      setCompleteOnBoarding: (v) => {
        set({ completeOnBoarding: v });
      },
      unread: 0,
      setUnread: (v) => {
        set({ unread: v });
      },
      filters: [],
      favouritesCount: 0,
      setFavouritesCount: (c) => {
        set({ favouritesCount: c });
      },
      error: { body: "" },
      setError: (v) => {
        set({ error: v });
      },
      success: { body: "" },
      setSuccess: (v) => {
        set({ success: v });
      },
      showHomeBadge: false,
      setShowHomeBadge: () => {
        set({ showHomeBadge: !get()?.showHomeBadge });
      },
      LoginPrompt: (p, intent) => {
        set({
          RootBottomContent: {
            // captured now, while we still know which page the person is on
            intent: { path: intent?.path ?? currentPath(), action: intent?.action },
            title: "Login is required",
            body: "inorder to acess " + p + " you have to be logged in",
            action: {
              title: "get started",
              method: () => {
                set({ RootBottomContent: undefined });
                window.location.href = "/auth";
              },
            },
          },
        });
      },
      setSelectedPost: (p) => {
        set({ selectedPost: p });
      },
      setRootBottomContent: (c) => {
        set({ RootBottomContent: c });
      },
      updateFilters: (f) => {
        set({ filters: f });
      },
      removeFilter: (c) => {
        set({ filters: get()?.filters?.filter((f) => f?.column != c) });
      },
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        filters: state.filters,
        showHomeBadge: state.showHomeBadge,
        favouritesCount: state.favouritesCount,
        completeOnBoarding: state.completeOnBoarding,
        showInstall: state.showInstall,
        // only persist what actually needs to survive reload
      }),
    }
  )
);
