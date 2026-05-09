import React, { createContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import api from '../api/axios';

export interface User {
    id: number;
    username: string;
    email: string;
    first_name?: string;
    last_name?: string;
}

export interface AuthContextType {
    user: User | null;
    loading: boolean;
    login: (username: string, password: string) => Promise<void>;
    register: (username: string, email: string, password: string) => Promise<void>;
    logout: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    const login = async (username: string, password: string) => {
        console.log('🔐 Login function called');
        try {
            const response = await api.post('auth/login', { username, password });
            console.log('📡 Login response:', response.data);

            const { access, refresh } = response.data;

            localStorage.setItem('access_token', access);
            localStorage.setItem('refresh_token', refresh);
            api.defaults.headers.common['Authorization'] = `Bearer ${access}`;

            const userResponse = await api.get('auth/me/');
            console.log('👤 User data:', userResponse.data);

            setUser(userResponse.data);
            console.log('✅ User set in context');
        } catch (error) {
            console.error('❌ Login failed:', error);
            throw error;
        }
    };

    const register = async (username: string, email: string, password: string) => {
        console.log('📝 Register function called');
        try {
            await api.post('auth/register/', { username, email, password });
            console.log('✅ Registration successful, logging in...');
            await login(username, password);
        } catch (error) {
            console.error('❌ Registration failed:', error);
            throw error;
        }
    };

    const logout = () => {
        console.log('🚪 Logging out');
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        delete api.defaults.headers.common['Authorization'];
        setUser(null);
    };

    useEffect(() => {
        const checkAuth = async () => {
            const token = localStorage.getItem('access_token');
            console.log('🔍 Checking auth, token exists:', !!token);

            if (token) {
                try {
                    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
                    const response = await api.get('auth/me/');
                    console.log('✅ Auto-login successful:', response.data.username);
                    setUser(response.data);
                } catch (err) {
                    console.error('❌ Auto-login failed:', err);
                    localStorage.removeItem('access_token');
                    localStorage.removeItem('refresh_token');
                }
            }
            setLoading(false);
            console.log('🏁 Auth check complete, loading:', false);
        };

        checkAuth();
    }, []);

    return (
        <AuthContext.Provider value={{ user, loading, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
};
