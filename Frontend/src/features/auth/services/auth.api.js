import axios from "axios";
import { API_ORIGIN } from "../../../lib/apiBase";

const api = axios.create({
    baseURL: `${API_ORIGIN}/api/auth`,
    withCredentials: true,
});
export async function register({username, email, password}) {
    try {
        const response = await api.post("/register",
        {username, email, password}
        );
        return response.data; 
    } catch (error) {
        console.error("Error registering user:", error);
        throw error;
    }
}  

export async function login({email, password}) {
    try {
        const response = await api.post("/login",
        {email, password}
        );
        return response.data; 
    } catch (error) {
        console.error("Error logging in user:", error);
        throw error;
    }
}

export async function logout() {
    try {
        const response = await api.get("/logout");
        return response.data; 
    } catch (error) {
        console.error("Error logging out user:", error);
        throw error;
    }
}

export async function getMe() {
    try {
        const response = await api.get("/get-me");
        return response.data; 
    } catch (error) {
        if (error.response?.status !== 401) {
            console.error("Error fetching user data:", error);
        }
        throw error;
    }
}