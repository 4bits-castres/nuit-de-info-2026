import {BrowserRouter, Routes, Route, Navigate, Outlet} from "react-router-dom";
import {HomeView} from "@/views/home-view.tsx";
import {AuthProvider, useAuth} from "@/providers/auth-provider.tsx";
import {MobileLayout} from "@/layouts/mobile-layout.tsx";
import {LoginView} from "@/views/login-view.tsx";

const ProtectedRoute = () =>
{
    const {isAuthenticated} = useAuth();

    // if (!isAuthenticated)
    // {
    //     return <Navigate to="/login" replace/>;
    // }

    return <Outlet/>;
};

export const App = () =>
    <AuthProvider>
        <BrowserRouter>
            <Routes>
                <Route path="/login" element={<LoginView/>}/>

                <Route element={<ProtectedRoute/>}>
                    <Route element={<MobileLayout/>}>
                        <Route index element={<Navigate to="/home" replace/>}/>
                        <Route path="/home" element={<HomeView/>}/>
                    </Route>
                </Route>

                <Route path="*" element={<Navigate to="/home" replace/>}/>
            </Routes>
        </BrowserRouter>
    </AuthProvider>