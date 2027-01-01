"use client";

import {
  createContext,
  useContext,
  useMemo,
  useCallback,
  useEffect,
  useState,
} from "react";
import { user as defaultUser } from "@/data/user";
import { isMockMode } from "@/services/apiClient";
import { userService } from "@/services/userService";
import { useAuth } from "./AuthContext";

const EMPTY_LIVE_PROFILE = {
  id: "",
  name: "",
  email: "",
  phone: "",
  schoolIds: [],
  schools: [],
  linkedSchools: [],
  initial: "U",
};

const ProfileContext = createContext({
  profile: EMPTY_LIVE_PROFILE,
  updateProfile: async () => {},
});

const STORAGE_KEY = "vardhman_profile_data_v1";

export function ProfileProvider({ children }) {
  const mock = isMockMode();
  const { authUser, isSignedIn, isHydrated } = useAuth();
  const [profile, setProfile] = useState(mock ? defaultUser : EMPTY_LIVE_PROFILE);

  useEffect(() => {
    if (!isHydrated) return;
    let active = true;

    if (mock) {
      Promise.resolve().then(() => {
        if (!active) return;
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.name) {
              setProfile({
                ...defaultUser,
                ...parsed,
                initial: parsed.name.trim().charAt(0).toUpperCase(),
              });
              return;
            }
          }
        } catch {
          // Fallback below
        }
        setProfile(defaultUser);
      });
      return () => {
        active = false;
      };
    }

    if (!isSignedIn) {
      Promise.resolve().then(() => {
        if (active) setProfile(EMPTY_LIVE_PROFILE);
      });
      return () => {
        active = false;
      };
    }

    userService.getUserProfile().then((res) => {
      if (!active) return;
      if (res.success && res.data) {
        setProfile(res.data);
      } else if (authUser) {
        setProfile({
          ...EMPTY_LIVE_PROFILE,
          id: authUser.id || "",
          name: authUser.name || "",
          email: authUser.email || "",
          phone: authUser.phone || "",
          initial: (authUser.name || authUser.email || "U").trim().charAt(0).toUpperCase(),
        });
      }
    });
    return () => {
      active = false;
    };
  }, [isHydrated, isSignedIn, authUser, mock]);

  const updateProfile = useCallback(
    async (updatedFields) => {
      if (mock) {
        setProfile((prev) => {
          const next = {
            ...prev,
            ...updatedFields,
            initial: (updatedFields.name || prev.name || "U").trim().charAt(0).toUpperCase(),
          };
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
          } catch {
            // Ignore
          }
          return next;
        });
        return { success: true };
      }

      const res = await userService.updateUserProfile(updatedFields);
      if (res.success && res.data) {
        setProfile(res.data);
        return { success: true, data: res.data };
      }
      return { success: false, error: res.error?.message || "Could not update profile." };
    },
    [mock]
  );

  const value = useMemo(() => ({ profile, updateProfile }), [profile, updateProfile]);
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile() {
  return useContext(ProfileContext);
}
