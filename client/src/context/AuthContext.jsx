import { createContext, useContext, useEffect, useState } from "react";

import { apiRequest, googleLoginUser } from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check whether a student is already logged in
  const checkAuth = async (signal, isTimedOut = () => false) => {
    try {
      const data = await apiRequest("/auth/me", { signal });

      if (!signal?.aborted) {
        setUser(data.user);
      }
    } catch (error) {
      if (!signal?.aborted || isTimedOut()) {
        setUser(null);
      }
    } finally {
      if (!signal?.aborted || isTimedOut()) {
        setLoading(false);
      }
    }
  };

  // Check login when the application starts
  useEffect(() => {
    const controller = new AbortController();
    let timedOut = false;

    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 15000);

    checkAuth(controller.signal, () => timedOut);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, []);

  // Student login
  const login = async (email, password) => {
    const data = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });

    setUser(data.user);
    return data;
  };

  // Google student login
  const googleLogin = async (credential) => {
    const data = await googleLoginUser(credential);

    setUser(data.user);
    return data;
  };

  // Student registration
  const register = async (fullName, email, password) => {
    const data = await apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify({
        fullName,
        email,
        password,
      }),
    });

    // Do not log the student in yet.
    // They must verify their email first.
    return data;
  };

  // Student logout
  const logout = async () => {
    await apiRequest("/auth/logout", {
      method: "POST",
    });

    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        googleLogin,
        register,
        logout,
        checkAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// Reusable hook for accessing authentication
export const useAuth = () => {
  return useContext(AuthContext);
};
