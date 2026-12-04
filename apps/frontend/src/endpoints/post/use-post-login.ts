import {useMutation} from "@/hooks/use-mutation";

type LoginResponse = {
    token: string;
    username: string;
};

type LoginParams = {
    username: string;
    password: string;
};

export const usePostLogin = () =>
    useMutation<LoginResponse, LoginParams>('auth/login', 'POST');