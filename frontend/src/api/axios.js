
import axios from "axios";

// Normalize baseURL so it always points to /api regardless of whether
// VITE_API_URL was set with or without the trailing /api in Render/hosting
const rawApiUrl = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").trim();
const cleanApiUrl = rawApiUrl.replace(/\/+$/, "");
const baseURL = cleanApiUrl.endsWith("/api") ? cleanApiUrl : `${cleanApiUrl}/api`;

const api = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach the saved login token to API requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Handle expired or invalid authentication
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || "";

    // Only clear the session when an authenticated API request
    // receives 401 Unauthorized.
    const isAuthRequest =
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/register");

    if (
      status === 401 &&
      !isAuthRequest &&
      localStorage.getItem("token")
    ) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");

      // Avoid redirecting repeatedly if already on an auth page.
      const isOnAuthPage =
        window.location.pathname === "/login" ||
        window.location.pathname === "/register";

      if (!isOnAuthPage) {
        window.location.replace("/login");
      }
    }

    return Promise.reject(error);
  }
);

export default api;
