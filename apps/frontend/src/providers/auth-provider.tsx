import {createContext, useContext, useState, type ReactNode} from "react";

const TOKEN_STORAGE_KEY = "surfbreak_token";
const USERNAME_STORAGE_KEY = "surfbreak_username";

const readStoredValue = (key: string) =>
{
    try
    {
        return localStorage.getItem(key);
    }
    catch
    {
        return null;
    }
};

const writeStoredValue = (key: string, value: string) =>
{
    try
    {
        localStorage.setItem(key, value);
    }
    catch
    {
        // Storage can be disabled by the browser; the in-memory session still works.
    }
};

const removeStoredValue = (key: string) =>
{
    try
    {
        localStorage.removeItem(key);
    }
    catch
    {
        // Ignore unavailable storage.
    }
};

type AuthContextType = {
    token: string | null;
    username: string | null;
    login: (token: string, username: string) => void;
    logout: () => void;
    isAuthenticated: boolean;
};

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({children}: { children: ReactNode }) =>
{
    const [token, setToken] = useState<string | null>(() =>
    {
        return readStoredValue(TOKEN_STORAGE_KEY);
    });

    const [username, setUsername] = useState<string | null>(() =>
    {
        return readStoredValue(USERNAME_STORAGE_KEY);
    });

    const login = (newToken: string, username: string) =>
    {
        writeStoredValue(TOKEN_STORAGE_KEY, newToken);
        writeStoredValue(USERNAME_STORAGE_KEY, username);
        setToken(newToken);
        setUsername(username);
    };

    const logout = () =>
    {
        removeStoredValue(TOKEN_STORAGE_KEY);
        removeStoredValue(USERNAME_STORAGE_KEY);
        setToken(null);
        setUsername(null);
    };

    return (
        <AuthContext.Provider value={{token, username, login, logout, isAuthenticated: !!token}}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () =>
{
    const context = useContext(AuthContext);
    if (!context)
    {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
};
