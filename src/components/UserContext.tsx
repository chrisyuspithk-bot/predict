'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';

interface User {
  id: string;
  username: string;
  balance: number;
}

interface UserContextType {
  user: User | null;
  login: () => void;
  logout: () => void;
  refreshUser: () => void;
}

const UserContext = createContext<UserContextType>({
  user: null,
  login: () => {},
  logout: () => {},
  refreshUser: () => {},
});

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  const refreshUser = useCallback(async () => {
    const stored = localStorage.getItem('userId');
    if (!stored) return;
    try {
      const res = await fetch(`/api/users/${stored}`);
      if (res.ok) setUser(await res.json());
    } catch {}
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem('userId');
    if (stored) refreshUser();
  }, [refreshUser]);

  const login = async () => {
    const username = prompt('Enter your username:');
    if (!username) return;
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username }),
    });
    if (res.ok) {
      const u = await res.json();
      localStorage.setItem('userId', u.id);
      setUser(u);
    }
  };

  const logout = () => {
    localStorage.removeItem('userId');
    setUser(null);
  };

  return (
    <UserContext.Provider value={{ user, login, logout, refreshUser }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  return useContext(UserContext);
}
