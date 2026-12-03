import {useFetch} from "@/hooks/use-fetch";

export const useGetHealth = () =>
    useFetch(`health`)