import {LogOut, Sun, Users, Wind} from "lucide-react";
import {useAuth} from "@/providers/auth-provider.tsx";
import {Badge} from "@/components/ui/badge";
import {Button} from "@/components/ui/button";
import {Progress} from "@/components/ui/progress";
import {Separator} from "@/components/ui/separator";
import {Widget} from "@/components/views/home/widget";

const weather = {
    location: "Côte des Basques, Biarritz",
    temperature: 22,
    condition: "Ensoleillé",
    wind: "12 km/h",
};

const frequentation = {
    status: "Peu fréquenté",
    level: 28,
    updatedAt: "il y a 5 min",
};

export const HomeView = () =>
{
    const {username, logout} = useAuth();

    return (
        <div className="flex flex-1 flex-col gap-6">
            <header className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Bonjour</p>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        {username ?? "Surfeur"}
                    </h1>
                </div>
                <Button variant="ghost" size="icon" onClick={logout} aria-label="Se déconnecter">
                    <LogOut/>
                </Button>
            </header>

            <div className="flex flex-col gap-4">
                <Widget title="Météo" description={weather.location} icon={<Sun/>}>
                    <div className="flex items-end justify-between gap-4">
                        <div>
                            <p className="text-4xl font-semibold tabular-nums">
                                {weather.temperature}°C
                            </p>
                            <p className="text-sm text-muted-foreground">{weather.condition}</p>
                        </div>
                        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                            <Wind className="size-4"/>
                            <span>{weather.wind}</span>
                        </div>
                    </div>
                </Widget>

                <Widget title="Fréquentation" description="Conditions actuelles" icon={<Users/>}>
                    <div className="flex flex-col gap-3">
                        <div className="flex items-center justify-between gap-3">
                            <Badge variant="secondary">{frequentation.status}</Badge>
                            <span className="text-sm text-muted-foreground tabular-nums">
                                {frequentation.level}%
                            </span>
                        </div>
                        <Progress
                            value={frequentation.level}
                            aria-label={`Fréquentation : ${frequentation.level}%`}
                        />
                        <Separator/>
                        <p className="text-xs text-muted-foreground">
                            Mis à jour {frequentation.updatedAt}
                        </p>
                    </div>
                </Widget>
            </div>
        </div>
    );
};
