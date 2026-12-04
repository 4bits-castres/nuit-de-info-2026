import {Outlet} from "react-router-dom";

export const MobileLayout = () =>
{
    return (
        <div className="min-h-screen">
            <Outlet/>
        </div>
    );
};
