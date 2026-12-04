import type {ReactNode} from "react";
import {Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card";
import {cn} from "@/lib/utils";

interface WidgetProps
{
    title: string;
    description?: string;
    icon?: ReactNode;
    action?: ReactNode;
    children: ReactNode;
    className?: string;
}

export const Widget = ({title, description, icon, action, children, className}: WidgetProps) =>
    (
        <Card className={cn("gap-4", className)}>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    {icon && (
                        <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary [&_svg]:size-4">
                            {icon}
                        </span>
                    )}
                    {title}
                </CardTitle>
                {description && <CardDescription>{description}</CardDescription>}
                {action && <CardAction>{action}</CardAction>}
            </CardHeader>
            <CardContent>{children}</CardContent>
        </Card>
    );
