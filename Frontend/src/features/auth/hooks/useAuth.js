import { useContext, useState } from "react";
import { AuthContext } from "../auth-context";
import {login, register,logout} from "../services/auth.api";

export const useAuth = () => {
    const context = useContext(AuthContext);
    const { user, setUser, loading, setLoading } = context;
    const [error, setError] = useState(null);

    const handleLogin = async ({email, password}) => {
        setLoading(true);
        setError(null);
        try {
            const data = await login({email, password});
            setUser(data?.user || null);
            return true;
        } catch (error) {
            console.error("Error logging in user:", error);
            setError(error.response?.data?.message || "Could not log in. Please try again.");
            return false;
        } finally {
            setLoading(false);
        }
    }
    const handleRegister = async ({username, email, password}) => {
        setLoading(true);
        setError(null);
        try {
            const data = await register({username, email, password});
            setUser(data?.user || null);
            return true;
        } catch (error) {
            console.error("Error registering user:", error);
            setError(error.response?.data?.message || "Could not register. Please try again.");
            return false;
        } finally {
            setLoading(false);
        }
    }
    const handleLogout = async () => {
        setLoading(true);
        try {
            await logout();
            setUser(null);
        } catch (error) {
            console.error("Error logging out user:", error);
        } finally {
            setLoading(false);
        }
    }

    return { user, loading, error, handleLogin, handleRegister, handleLogout };
};
