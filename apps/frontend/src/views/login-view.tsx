import {useState} from "react";
import {useNavigate} from "react-router-dom";
import {useAuth} from "@/providers/auth-provider";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Field, FieldLabel} from "@/components/ui/field";
import {Card, CardContent, CardHeader, CardTitle, CardDescription} from "@/components/ui/card";
import * as React from "react";
import {usePostLogin} from "@/endpoints/post/use-post-login";
import {toast} from "sonner";

export const LoginView = () =>
{
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const {login} = useAuth();
    const navigate = useNavigate();

    const {mutate: loginMutation, loading} = usePostLogin()

    const handleSubmit = async (e: React.SubmitEvent) =>
    {
        e.preventDefault();

        if (username && password)
        {
            try
            {
                const res = await loginMutation({username, password});
                if (res?.token && res?.username)
                {
                    login(res.token, res.username);
                    navigate("/home", {replace: true});
                }
            }
            catch (err: any)
            {
                toast.error("Échec de la connexion", {
                    description: err?.message
                });
            }
        }
    };

    return (
        <div className="flex flex-col min-h-screen items-center justify-center bg-gray-50/50 p-4 space-y-8">
            <h1 className='text-6xl font-bold'>SurfBreak</h1>
            <Card className="w-full max-w-md shadow-lg">
                <CardHeader className="space-y-1">
                    <CardTitle className="text-2xl font-bold tracking-tight">Connexion</CardTitle>
                    <CardDescription>Entrez vos identifiants pour accéder à SurfBreak.</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <Field>
                            <FieldLabel htmlFor="username">Nom d'utilisateur</FieldLabel>
                            <Input
                                id="username"
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="Jean Bon"
                                required
                            />
                        </Field>
                        <Field>
                            <FieldLabel htmlFor="password">Mot de passe</FieldLabel>
                            <Input
                                id="password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                        </Field>
                        <Button type="submit" className="w-full p-6 hover:scale-101" disabled={loading}>
                            {loading ? "Connexion..." : "Se connecter"}
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
};