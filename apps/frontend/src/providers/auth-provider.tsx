import {createContext, useContext, useState, type ReactNode} from "react";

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
        return localStorage.getItem("jwt_token");
    });

    const [username, setUsername] = useState<string | null>(() =>
    {
        return localStorage.getItem("username");
    });

    const login = (newToken: string, username: string) =>
    {
        localStorage.setItem("jwt_token", newToken);
        setToken(newToken);
        localStorage.setItem("username", username);
        setUsername(username);
    };

    const logout = () =>
    {
        localStorage.removeItem("jwt_token");
        setToken(null);
        localStorage.removeItem("username");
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