import {Outlet} from "react-router-dom";
import {Waves} from "lucide-react";

export const MobileLayout = () =>
{
    return (
        <div className="flex min-h-dvh justify-center bg-muted/30">
            <div className="flex min-h-dvh w-full max-w-md flex-col border-border bg-background sm:border-x">
                <header className="flex items-center gap-2 border-b px-5 py-4">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Waves className="size-4"/>
                    </span>
                    <span className="font-heading text-base font-semibold tracking-tight">
                        SurfBreak
                    </span>
                </header>

                <main className="flex flex-1 flex-col px-5 py-6">
                    <Outlet/>
                </main>
            </div>
        </div>
    );
};
