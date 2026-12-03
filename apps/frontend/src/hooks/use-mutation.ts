import {useState} from 'react';
import {useNavigate} from "react-router-dom";
import type {ApiResponse} from "@/types/api-response";
import {useAuth} from "@/providers/auth-provider";

//@ts-ignore
//oxlint-disable-next-line no-unused-vars
type MutationOptions<TData, TParams> = {
    onSuccess?: (data: TData) => void;
    onError?: (error: Error) => void;
};

export const useMutation = <TData, TParams>(
    route: string,
    method: 'POST' | 'PUT' | 'DELETE' = 'POST'
) =>
{
    const [data, setData] = useState<TData | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<Error | null>(null);
    const navigate = useNavigate();
    const {token, logout} = useAuth();

    const mutate = async (variables: TParams, options?: MutationOptions<TData, TParams>) =>
    {
        setLoading(true);
        setError(null);

        try
        {
            const headers: HeadersInit = {
                "Content-Type": "application/json",
            };

            if (token)
            {
                headers["Authorization"] = `Bearer ${token}`;
            }

            const res = await fetch(import.meta.env.VITE_API_URL + route, {
                method,
                headers,
                body: JSON.stringify(variables),
            });

            if (res.status === 403 && !route.includes('auth/login'))
            {
                logout();
                navigate("/login", {replace: true});
                throw new Error('Session expirée');
            }

            const result: ApiResponse<TData> = await res.json();

            if (!res.ok || !result.success)
            {
                throw new Error(result.error || 'La requête a échoué');
            }

            setData(result.data ?? (result as unknown as TData));
            options?.onSuccess?.(result.data as TData);
            return result.data;
        }
        catch (err: any)
        {
            const errorObj = err instanceof Error ? err : new Error('Une erreur est survenue');
            setError(errorObj);
            options?.onError?.(errorObj);
            throw errorObj;
        }
        finally
        {
            setLoading(false);
        }
    };

    return {mutate, data, loading, error};
};