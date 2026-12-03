import { createContext, useContext, useEffect, useState } from "react";

import { apiRequest, googleLoginUser } from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check whether a student is already logged in
  const checkAuth = async () => {
    try {
      const data = await apiRequest("/auth/me");
      setUser(data.user);
    } catch (error) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  // Check login when the application starts
  useEffect(() => {
    checkAuth();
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
