import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useLocation } from "wouter";
import { useGetCurrentUser, type User } from "@workspace/api-client-react";

interface AuthContextType {
  token: string | null;
  user: User | null;
  isLoading: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  apiConfig: { request: { headers: Record<string, string> } };
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(localStorage.getItem("ca_token"));
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (token) {
      localStorage.setItem("ca_token", token);
    } else {
      localStorage.removeItem("ca_token");
    }
  }, [token]);

  const apiConfig = {
    request: {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    },
  };

  const { data: user, isLoading, isError } = useGetCurrentUser({
    request: apiConfig.request,
    query: {
      enabled: !!token,
      retry: false,
    }
  });

  useEffect(() => {
    if (isError && token) {
      // Token invalid or expired
      setToken(null);
      setLocation("/login");
    }
  }, [isError, token, setLocation]);

  const login = (newToken: string, newUser: User) => {
    setToken(newToken);
    setLocation("/dashboard");
  };

  const logout = () => {
    setToken(null);
    setLocation("/");
  };

  return (
    <AuthContext.Provider value={{ token, user: user || null, isLoading: isLoading && !!token, login, logout, apiConfig }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
