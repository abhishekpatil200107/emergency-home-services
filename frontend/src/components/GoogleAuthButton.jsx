import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

export default function GoogleAuthButton({
  role = "customer",
  text = "Continue with Google",
  onSuccess,
  onError,
}) {
  const navigate = useNavigate();
  const tokenClientRef = useRef(null);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [clientIdInput, setClientIdInput] = useState("");

  const [clientId, setClientId] = useState(
    () =>
      import.meta.env.VITE_GOOGLE_CLIENT_ID ||
      localStorage.getItem("resq_google_client_id") ||
      ""
  );

  const handleAuthSuccess = (token, user) => {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));

    if (onSuccess) {
      onSuccess(token, user);
      return;
    }

    if (user.role === "admin") {
      navigate("/admin/dashboard", { replace: true });
    } else if (user.role === "technician") {
      navigate("/technician/dashboard", { replace: true });
    } else {
      navigate("/customer/dashboard", { replace: true });
    }
  };

  const handleCredentialResponse = async (response) => {
    setLoading(true);
    setErrorMsg("");

    try {
      const res = await api.post("/auth/google", {
        credential: response.credential,
        role,
      });

      if (res.data.success && res.data.token) {
        handleAuthSuccess(res.data.token, res.data.user);
      } else {
        throw new Error(res.data.message || "Google authentication failed.");
      }
    } catch (err) {
      const msg =
        err.response?.data?.message || err.message || "Google sign-in error.";
      setErrorMsg(msg);
      if (onError) onError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleTokenResponse = async (tokenResponse) => {
    if (tokenResponse.error) {
      console.error("Google token error:", tokenResponse.error);
      setErrorMsg(tokenResponse.error_description || "Google sign-in was cancelled or blocked.");
      return;
    }

    setLoading(true);
    setErrorMsg("");

    try {
      const res = await api.post("/auth/google", {
        access_token: tokenResponse.access_token,
        role,
      });

      if (res.data.success && res.data.token) {
        handleAuthSuccess(res.data.token, res.data.user);
      } else {
        throw new Error(res.data.message || "Google authentication failed.");
      }
    } catch (err) {
      const msg =
        err.response?.data?.message || err.message || "Google authentication failed.";
      setErrorMsg(msg);
      if (onError) onError(msg);
    } finally {
      setLoading(false);
    }
  };

  // Initialize Google Identity Services
  useEffect(() => {
    if (!clientId) return;

    let mounted = true;

    const initGsi = () => {
      if (!window.google?.accounts) return;

      try {
        // 1. Initialize Google One Tap & ID Token
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: handleCredentialResponse,
          auto_select: false,
          cancel_on_tap_outside: true,
        });

        // 2. Initialize OAuth 2.0 token client for custom button direct click
        if (window.google.accounts.oauth2) {
          tokenClientRef.current = window.google.accounts.oauth2.initTokenClient({
            client_id: clientId,
            scope: "email profile openid",
            callback: handleTokenResponse,
          });
        }

        // 4. Prompt Google One-Tap automatically to show device accounts
        try {
          window.google.accounts.id.prompt((notification) => {
            if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
              // Notification was dismissed, timed out, or suppressed by browser FedCM
            }
          });
        } catch {
          // ignore prompt throttling
        }
      } catch (err) {
        console.warn("Google initialization warning:", err);
      }
    };

    const interval = setInterval(() => {
      if (window.google?.accounts) {
        clearInterval(interval);
        if (mounted) initGsi();
      }
    }, 200);

    const timeout = setTimeout(() => clearInterval(interval), 4000);

    return () => {
      mounted = false;
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [clientId, role]);

  const handleCustomButtonClick = () => {
    if (!clientId) {
      setShowConfigModal(true);
      return;
    }

    if (tokenClientRef.current) {
      // Directly opens Google's native device account chooser dialog!
      tokenClientRef.current.requestAccessToken({ prompt: "select_account" });
    } else if (window.google?.accounts?.id) {
      try {
        window.google.accounts.id.prompt();
      } catch {
        setShowConfigModal(true);
      }
    } else {
      setErrorMsg("Google services script is still loading. Please check your connection.");
    }
  };

  const handleSaveClientId = (e) => {
    e.preventDefault();
    const trimmed = clientIdInput.trim();
    if (!trimmed) return;

    localStorage.setItem("resq_google_client_id", trimmed);
    setClientId(trimmed);
    setShowConfigModal(false);
    setErrorMsg("");

    // Once saved, trigger immediate Google OAuth device account picker
    setTimeout(() => {
      if (window.google?.accounts?.oauth2) {
        const client = window.google.accounts.oauth2.initTokenClient({
          client_id: trimmed,
          scope: "email profile openid",
          callback: handleTokenResponse,
        });
        tokenClientRef.current = client;
        client.requestAccessToken({ prompt: "select_account" });
      }
    }, 300);
  };

  return (
    <div className="w-full space-y-2">
      {/* Single, cohesive Google Sign-In button that triggers device account picker */}
      <button
        type="button"
        onClick={handleCustomButtonClick}
        disabled={loading}
        className="w-full py-3.5 px-4 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-black shadow-xs hover:shadow-md transition flex items-center justify-center gap-3 active:scale-95 group"
      >
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
          />
        </svg>
        <span className="tracking-wide">
          {loading ? "Connecting to Google..." : text}
        </span>
      </button>

      {errorMsg && (
        <p className="text-[11px] text-red-600 font-bold text-center px-1">
          {errorMsg}
        </p>
      )}

      {/* Google OAuth Client ID Setup Modal */}
      {showConfigModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="h-10 w-10 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
              </div>
              <div>
                <h4 className="text-sm font-black text-slate-900 font-display">
                  Connect Google Device Sign-In
                </h4>
                <p className="text-[10px] text-slate-400 font-bold">
                  Google OAuth 2.0 Authentication
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              To directly open your device's Google account picker popup, Google requires your Google Cloud OAuth Client ID:
            </p>

            <form onSubmit={handleSaveClientId} className="space-y-3">
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-600 mb-1">
                  Google Web Client ID
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 123456789-abcdef.apps.googleusercontent.com"
                  value={clientIdInput}
                  onChange={(e) => setClientIdInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-500 space-y-1">
                <p className="font-bold text-slate-700">How to get a Google Client ID (Free):</p>
                <p>1. Go to Google Cloud Console (<a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noreferrer" className="text-blue-600 underline">console.cloud.google.com</a>)</p>
                <p>2. Create Credentials &rarr; <strong>OAuth client ID</strong> &rarr; <strong>Web application</strong></p>
                <p>3. Set Authorized JavaScript origins to <code className="bg-slate-200 px-1 rounded">http://localhost:5173</code></p>
                <p>4. Paste the generated Client ID above or in <code className="bg-slate-200 px-1 rounded">frontend/.env</code> as <code className="bg-slate-200 px-1 rounded">VITE_GOOGLE_CLIENT_ID</code></p>
              </div>

              <div className="flex items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowConfigModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black shadow-md shadow-blue-500/20"
                >
                  Save & Open Google
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
