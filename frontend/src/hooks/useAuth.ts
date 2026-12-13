"use client";

import { useState, useEffect, useCallback } from "react";
import { usePathname } from "next/navigation";
import { User, getMe, getToken, removeToken } from "@/lib/api";

interface AuthState {
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  refresh: () => void;
  logout: () => void;
}

export function useAuth(): AuthState {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const pathname = usePathname();

  const fetchUser = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await getMe();
      setUser(me);
    } catch {
      setUser(null);
      removeToken();
    } finally {
      setLoading(false);
    }
  }, []);

  // 首次挂载 + 路由变化时重新校验登录态
  // 这样从 /login 跳回首页后，导航栏能立刻反映登录状态
  useEffect(() => {
    fetchUser();
  }, [fetchUser, pathname]);

  // 监听自定义事件：登录/登出后立即刷新，无需等待路由跳转
  useEffect(() => {
    function onAuthChange() {
      fetchUser();
    }
    window.addEventListener("auth-change", onAuthChange);
    return () => window.removeEventListener("auth-change", onAuthChange);
  }, [fetchUser]);

  const logout = useCallback(() => {
    removeToken();
    setUser(null);
    window.dispatchEvent(new Event("auth-change"));
  }, []);

  return {
    user,
    loading,
    isAdmin: user?.role === "ADMIN",
    refresh: fetchUser,
    logout,
  };
}
