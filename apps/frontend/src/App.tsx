import {BrowserRouter, Routes, Route, Navigate} from "react-router-dom";
import {HomeView} from "@/views/home-view.tsx";

export const App = () =>
    <BrowserRouter>
        <Routes>
            <Route path="/home" element={<HomeView/>}/>

            <Route path="*" element={<Navigate to="/home" replace/>}/>
        </Routes>
    </BrowserRouter>