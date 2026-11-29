import React from "react";
import { AlertCircle, RefreshCw, Home } from "lucide-react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = "/";
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-6 font-sans">
          <div className="max-w-md w-full bg-slate-800/90 border border-slate-700/80 rounded-2xl p-7 shadow-2xl backdrop-blur-xl text-center space-y-5">
            <div className="h-16 w-16 mx-auto rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center shadow-md">
              <AlertCircle size={32} />
            </div>

            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest px-2.5 py-1 rounded-full bg-rose-950/60 text-rose-300 border border-rose-800">
                APPLICATION RUNTIME RECOVERY
              </span>
              <h2 className="text-xl font-black text-white mt-2 font-display">
                Interface Encountered a Problem
              </h2>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                An unexpected interface issue occurred. You can reload the operations platform or return to the main dashboard.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="flex-1 py-3 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs uppercase tracking-wider shadow-md shadow-blue-500/25 flex items-center justify-center gap-2 transition hover:scale-105 active:scale-95"
              >
                <RefreshCw size={14} />
                <span>Reload Page</span>
              </button>
              <button
                type="button"
                onClick={this.handleGoHome}
                className="px-5 py-3 rounded-full bg-slate-700 hover:bg-slate-600 text-slate-200 font-extrabold text-xs uppercase tracking-wider border border-slate-600 flex items-center justify-center gap-2 transition hover:scale-105 active:scale-95"
              >
                <Home size={14} />
                <span>Home</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
