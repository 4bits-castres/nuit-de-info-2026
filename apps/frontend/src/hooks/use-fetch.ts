import {useState, useEffect, useCallback} from 'react';
import {useNavigate} from "react-router-dom";
import type {ApiResponse} from "@/types/api-response";
import {useAuth} from "@/providers/auth-provider";

export const useFetch = <T>(route: string) =>
{
    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<Error | null>(null);
    const [refreshIndex, setRefreshIndex] = useState<number>(0);

    const navigate = useNavigate();
    const {token, logout} = useAuth();

    const refresh = useCallback(() =>
    {
        setRefreshIndex((prev) => prev + 1);
    }, []);

    useEffect(() =>
    {
        let isMounted = true;
        setLoading(true);
        setError(null);

        const headers: HeadersInit = {
            "Content-Type": "application/json",
        };

        if (token)
        {
            headers["Authorization"] = `Bearer ${token}`;
        }

        fetch(import.meta.env.VITE_API_URL + route, {
            headers,
        })
            .then(async (res) =>
            {
                if (res.status === 403)
                {
                    logout();
                    navigate("/login", {replace: true});
                    throw new Error('Session expirée');
                }

                const result: ApiResponse<T> = await res.json();

                if (!res.ok || !result.success)
                {
                    throw new Error(result.error || 'Erreur lors de la récupération des données');
                }

                return result.data as T;
            })
            .then((resultData) =>
            {
                if (isMounted)
                {
                    setData(resultData);
                    setLoading(false);
                }
            })
            .catch((err) =>
            {
                if (isMounted)
                {
                    setError(err);
                    setLoading(false);
                }
            });

        return () =>
        {
            isMounted = false;
        };
    }, [route, navigate, logout, token, refreshIndex]);

    return {data, loading, error, refresh};
}