import {BrowserRouter, Routes, Route, Navigate} from "react-router-dom";
import {HomeView} from "@/views/home-view.tsx";
import {AuthProvider} from "@/providers/auth-provider.tsx";

export const App = () =>
    <AuthProvider>
        <BrowserRouter>
            <Routes>
                <Route path="/home" element={<HomeView/>}/>

                <Route path="*" element={<Navigate to="/home" replace/>}/>
            </Routes>
        </BrowserRouter>
    </AuthProvider>