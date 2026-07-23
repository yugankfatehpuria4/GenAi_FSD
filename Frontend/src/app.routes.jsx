import {createBrowserRouter} from "react-router"
import Register from "./features/auth/pages/Register";
import Login from "./features/auth/pages/Login";
import Protected from "./features/auth/components/Protected";
import Home from "./features/interview/pages/Home";
import Interview from "./features/interview/pages/interview";
import LandingPage from "./features/interview/pages/LandingPage";
import MockInterview from "./features/mock/pages/MockInterview";

export const router = createBrowserRouter([
    {
        path: "/",
        element: <LandingPage/>
    },
    {
        path: "/login",
        element: <Login/>
    },
    {
        path: "/register",
        element: <Register/>
    },
    {
        path: "/dashboard",
        element: <Protected><Home/></Protected>
    },
    {
        path: "/interview/:interviewId",
        element: <Protected><Interview/></Protected>
    },
    {
        path: "/mock",
        element: <Protected><MockInterview/></Protected>
    },
    {
        path: "/mock/:sessionId",
        element: <Protected><MockInterview/></Protected>
    }
]);