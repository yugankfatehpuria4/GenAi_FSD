import { useState,useEffect } from "react";
import { getMe } from "./services/auth.api";
import { AuthContext } from "./auth-context";



export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const getAndSetUser = async () => {
            try {
                const data = await getMe();
                setUser(data?.user || null);
            } catch (error) {
                if (error.response?.status !== 401) {
                    console.error("Error fetching user data:", error);
                }
            } finally {
                setLoading(false);
            }
        };
        getAndSetUser();
    }, []);

    return (
        <AuthContext.Provider value={{ user, setUser, loading, setLoading }}>
            {children}
        </AuthContext.Provider>
    )
}
