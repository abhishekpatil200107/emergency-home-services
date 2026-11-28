import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate, useLocation, Outlet } from "react-router-dom";
import { io } from "socket.io-client";
import api from "../api/axios";
import {
  ShieldAlert,
  LayoutDashboard,
  Zap,
  History,
  User,
  LogOut,
  Menu,
  X,
  Compass,
  Radio,
  Wrench,
  ShieldCheck,
  Shield,
  RefreshCw,
  Bell,
  Clock,
  MapPin,
  ChevronRight,
} from "lucide-react";

export default function DashboardLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const SOCKET_URL = (
    import.meta.env.VITE_API_URL || "http://localhost:5000/api"
  ).replace(/\/api\/?$/, "");

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await api.get("/notifications");
      if (res.data?.success && Array.isArray(res.data.data)) {
        setNotifications(res.data.data);
      }
    } catch {
      // Keep state if not authenticated or error
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications, location.pathname]);

  // Real-time socket listener for notifications
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ["websocket", "polling"],
    });

    socket.on("notification:new", (newNotif) => {
      setNotifications((prev) => [
        {
          id: newNotif._id || newNotif.id,
          _id: newNotif._id || newNotif.id,
          title: newNotif.title,
          desc: newNotif.desc,
          type: newNotif.type,
          link: newNotif.link,
          read: false,
          time: "Just now",
        },
        ...prev,
      ]);
    });

    return () => socket.disconnect();
  }, [SOCKET_URL]);

  const handleMarkAllRead = async () => {
    try {
      await api.patch("/notifications/read-all");
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (err) {
      console.error("Mark all read failed:", err);
    }
  };

  const handleClearAll = async () => {
    try {
      await api.delete("/notifications/clear-all");
      setNotifications([]);
    } catch (err) {
      console.error("Clear all notifications failed:", err);
    }
  };

  const handleDismiss = async (id) => {
    try {
      await api.delete(`/notifications/${id}`);
      setNotifications((prev) => prev.filter((item) => item.id !== id && item._id !== id));
    } catch (err) {
      console.error("Dismiss notification failed:", err);
    }
  };

  const handleMarkSingleRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((item) =>
          item.id === id || item._id === id ? { ...item, read: true } : item
        )
      );
    } catch (err) {
      console.error("Mark read failed:", err);
    }
  };

  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem("user");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      const stored = localStorage.getItem("user");
      if (stored) setUser(JSON.parse(stored));
    } catch {
      setUser(null);
    }
    setSidebarOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  };

  const role = user?.role || "customer";

  // Role-specific nav links
  const customerNav = [
    {
      to: "/customer/dashboard",
      label: "Dashboard",
      icon: LayoutDashboard,
      desc: "Overview & requests",
    },
    {
      to: "/request",
      label: "Request Service",
      icon: Zap,
      desc: "Book a technician",
      accent: true,
    },
    {
      to: "/history",
      label: "Service History",
      icon: History,
      desc: "Past bookings",
    },
    {
      to: "/profile",
      label: "My Profile",
      icon: User,
      desc: "Account details",
    },
    {
      to: "/",
      label: "Home Page",
      icon: Compass,
      desc: "Main website",
    },
  ];

  const technicianNav = [
    {
      to: "/technician/dashboard",
      label: "Dashboard",
      icon: Wrench,
      desc: "Jobs & status",
    },
    {
      to: "/profile",
      label: "My Profile",
      icon: User,
      desc: "Skills & settings",
    },
    {
      to: "/",
      label: "Home Page",
      icon: Compass,
      desc: "Main website",
    },
  ];

  const adminNav = [
    {
      to: "/admin/dashboard",
      label: "Dashboard",
      icon: ShieldCheck,
      desc: "Requests & technicians",
    },
    {
      to: "/profile",
      label: "Admin Profile",
      icon: Shield,
      desc: "Account settings",
    },
    {
      to: "/",
      label: "Home Page",
      icon: Compass,
      desc: "Main website",
    },
  ];

  const currentNav =
    role === "admin"
      ? adminNav
      : role === "technician"
        ? technicianNav
        : customerNav;

  const roleMeta = {
    customer: {
      badge: "Customer",
      badgeColor: "bg-blue-100 text-blue-900 border-blue-300",
      accentGradient: "from-blue-600 via-indigo-600 to-violet-600",
      tagline: "Verified Customer",
    },
    technician: {
      badge: "Technician",
      badgeColor: "bg-blue-100 text-blue-900 border-blue-300",
      accentGradient: "from-blue-600 via-indigo-600 to-sky-600",
      tagline: "Service Specialist",
    },
    admin: {
      badge: "Admin",
      badgeColor: "bg-blue-100 text-blue-900 border-blue-300",
      accentGradient: "from-blue-600 via-indigo-600 to-violet-600",
      tagline: "System Administrator",
    },
  };

  const meta = roleMeta[role] || roleMeta.customer;

  return (
    <div className="min-h-screen bg-mesh flex font-sans antialiased text-slate-900">
      {/* ========================================================= */}
      {/* UNIVERSAL EXECUTIVE LEFT SIDEBAR (STICKY ON LG)           */}
      {/* ========================================================= */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-white/95 backdrop-blur-2xl border-r border-slate-200/90 flex flex-col justify-between p-5 shadow-[4px_0_30px_-5px_rgba(15,23,42,0.06)] transition-transform duration-300 ease-in-out lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
      >
        {/* Top: Logo & Network Indicator */}
        <div className="space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="h-10 w-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-black text-xl shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform duration-200">
                R
              </div>
              <div>
                <span className="font-black text-lg text-slate-950 tracking-tight flex items-center gap-1 font-display">
                  ResQ Dispatch
                </span>
                <span className="block text-[8px] uppercase font-bold tracking-widest text-slate-400 font-mono -mt-0.5">
                  Fast Emergency Home Services
                </span>
              </div>
            </Link>

            {/* Mobile close button */}
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 lg:hidden"
            >
              <X size={18} />
            </button>
          </div>

          {/* System Status Pill */}
          <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-200/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <div>
                <p className="text-[9px] font-black uppercase text-slate-400 tracking-wider">System Status</p>
                <p className="text-xs font-black text-slate-900 font-display">Online & Ready</p>
              </div>
            </div>
            <span className="font-mono text-[10px] font-black text-blue-700 bg-white px-2 py-0.5 rounded-full border border-blue-200 shadow-2xs">
              Live
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5">
            <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 px-3 pb-1 font-mono">
              MENU
            </p>
            {currentNav.map((item, idx) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.to;
              return (
                <Link
                  key={idx}
                  to={item.to}
                  className={`flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-extrabold transition-all duration-200 ${isActive
                    ? "bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/25"
                    : item.accent
                      ? "text-blue-700 bg-blue-50/70 hover:bg-blue-100 border border-blue-200/80"
                      : "text-slate-600 hover:text-slate-950 hover:bg-slate-100/80"
                    }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon size={17} className={isActive ? "text-white" : "text-slate-400"} />
                    <div>
                      <p className="leading-tight font-display text-xs font-black">{item.label}</p>
                      <p
                        className={`text-[10px] font-medium leading-tight mt-0.5 font-sans ${isActive ? "text-white/80" : "text-slate-400"
                          }`}
                      >
                        {item.desc}
                      </p>
                    </div>
                  </div>
                  <ChevronRight size={14} className={isActive ? "text-white/80" : "text-slate-400"} />
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom: User Identity & Navigation Actions */}
        <div className="space-y-4 pt-4 border-t border-slate-100">
          {/* User Profile Pill & Logout */}
          <div className="p-2.5 rounded-2xl bg-white/90 border border-slate-200/90 shadow-xs flex items-center justify-between">
            <Link
              to="/profile"
              className="flex items-center gap-2.5 min-w-0 flex-1 hover:opacity-85 transition group"
              title="View Profile & Credentials"
            >
              <div
                className="h-10 w-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 text-white font-black text-sm flex items-center justify-center shrink-0 shadow-md shadow-indigo-500/20 group-hover:scale-105 transition duration-200 font-display"
              >
                {user?.name ? user.name[0].toUpperCase() : "A"}
              </div>
              <div className="min-w-0">
                <p className="font-black text-xs text-slate-950 truncate font-display group-hover:text-blue-600 transition tracking-tight">
                  {user?.name || "Abhishek Patil"}
                </p>
                <div className="flex items-center gap-1 mt-0.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider truncate font-mono">
                    {meta.badge}
                  </p>
                </div>
              </div>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
              title="Sign Out"
            >
              <LogOut size={16} />
            </button>
          </div>

          {/* 24/7 Emergency Support Quick Card */}
          <div className="p-3 rounded-2xl bg-gradient-to-br from-blue-50/70 via-indigo-50/50 to-purple-50/60 border border-blue-100/80">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase text-blue-900 tracking-wider font-display">Emergency Hotline</span>
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            </div>
            <p className="text-[11px] font-bold text-slate-700 mt-1">24/7 Priority Support</p>
            <p className="text-[10px] text-slate-500 font-medium">Instant technician dispatch support</p>
          </div>
        </div>
      </aside>

      {/* Mobile Backdrop Overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs z-40 lg:hidden"
        />
      )}

      {/* ========================================================= */}
      {/* 2. MAIN EXECUTIVE WORKSPACE AREA (OFFSET LG:PL-72)        */}
      {/* ========================================================= */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-72 transition-all duration-300">
        {/* Workspace Top Header Bar */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-2xl border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-3">
            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 lg:hidden"
              title="Open Navigation"
            >
              <Menu size={20} />
            </button>

            {/* Breadcrumb Title */}
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">
                  ResQ Dispatch
                </span>
                <span className="text-slate-300 font-bold">·</span>
                <span className="text-[10px] font-black uppercase text-blue-600 font-mono">
                  Emergency Support
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-black text-slate-950 font-display tracking-tight">
                {location.pathname === "/customer/dashboard"
                  ? "Customer Dashboard"
                  : location.pathname === "/request"
                  ? "Request Emergency Service"
                  : location.pathname === "/history"
                  ? "Service History"
                  : location.pathname === "/admin/dashboard"
                  ? "Admin Dashboard"
                  : location.pathname === "/technician/dashboard"
                  ? "Technician Dashboard"
                  : location.pathname === "/profile"
                  ? "My Profile"
                  : location.pathname.replace(/^\//, "").replace(/\//g, " › ") || "Dashboard"}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3 relative">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-white text-slate-800 border border-slate-200 shadow-2xs font-display">
              {meta.badge}
            </span>

            {/* Notification Bell Button & Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="p-2.5 rounded-full border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 transition shadow-2xs hover:scale-105 active:scale-95 cursor-pointer relative"
                title="Notifications & Telemetry Alerts"
              >
                <Bell size={17} className={notifications.some((n) => n.title === "Service Request Accepted" && !n.read) ? "text-blue-600" : "text-slate-600"} />
                {notifications.some((n) => n.title === "Service Request Accepted" && !n.read) && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
                    <span className="relative inline-flex items-center justify-center rounded-full h-4 w-4 bg-blue-600 text-white font-mono text-[9px] font-black ring-2 ring-white">
                      {notifications.filter((n) => n.title === "Service Request Accepted" && !n.read).length}
                    </span>
                  </span>
                )}
              </button>

              {/* Notification Center Floating Panel */}
              {notificationsOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setNotificationsOpen(false)}
                  />
                  <div className="absolute right-0 top-12 z-50 w-80 sm:w-96 rounded-3xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                      <div>
                        <h4 className="font-black text-sm text-slate-950 font-display flex items-center gap-1.5">
                          <Radio size={13} className="text-blue-600 animate-pulse" />
                          Service Acceptance Alerts
                        </h4>
                        <p className="text-[10px] text-slate-400 font-medium">Verified notifications for accepted emergency requests</p>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] font-bold">
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                        >
                          Mark all read
                        </button>
                        <span className="text-slate-300">·</span>
                        <button
                          type="button"
                          onClick={handleClearAll}
                          className="text-slate-400 hover:text-slate-600 hover:underline cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>
                    </div>

                    <div className="max-h-72 overflow-y-auto space-y-2.5 pr-1">
                      {notifications.filter((n) => n.title === "Service Request Accepted").length === 0 ? (
                        <div className="py-8 text-center text-slate-400 text-xs font-medium">
                          No service acceptance alerts yet. Notifications appear when a specialist accepts your SOS call.
                        </div>
                      ) : (
                        notifications
                          .filter((n) => n.title === "Service Request Accepted")
                          .map((n) => (
                          <div
                            key={n.id || n._id}
                            onClick={() => {
                              if (!n.read) handleMarkSingleRead(n.id || n._id);
                              if (n.link) {
                                setNotificationsOpen(false);
                                navigate(n.link);
                              }
                            }}
                            className={`p-3.5 rounded-2xl border text-xs transition relative group cursor-pointer ${
                              n.read
                                ? "bg-slate-50/60 border-slate-100 text-slate-600"
                                : "bg-blue-50/50 border-blue-100 text-slate-900 shadow-2xs hover:bg-blue-50"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-extrabold text-xs font-display flex items-center gap-1.5">
                                {!n.read && <span className="h-1.5 w-1.5 rounded-full bg-blue-600 shrink-0" />}
                                {n.title}
                              </p>
                              <span className="text-[10px] font-mono text-slate-400 shrink-0">{n.time}</span>
                            </div>
                            <p className="text-xs text-slate-500 mt-1 leading-relaxed">{n.desc}</p>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDismiss(n.id || n._id);
                              }}
                              className="absolute top-2 right-2 text-slate-300 hover:text-slate-600 opacity-0 group-hover:opacity-100 transition cursor-pointer"
                              title="Dismiss"
                            >
                              <X size={13} />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {role === "customer" && (
              <Link
                to="/request"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:via-indigo-500 hover:to-violet-500 text-white font-black text-xs uppercase tracking-wider shadow-md shadow-indigo-500/25 hover:shadow-lg hover:shadow-indigo-500/35 transition-all duration-200 hover:scale-[1.03] active:scale-95 cursor-pointer font-display"
              >
                <Zap size={14} className="text-amber-300 fill-amber-300 stroke-[2.5]" />
                <span>Book Service</span>
              </Link>
            )}

            {role === "admin" && (
              <Link
                to="/admin/dashboard"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white font-black text-xs uppercase tracking-wider shadow-md shadow-indigo-500/25 transition-all duration-200 hover:scale-[1.02] active:scale-95 font-display"
              >
                <ShieldCheck size={14} />
                <span>Admin Console</span>
              </Link>
            )}
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          {children || <Outlet />}
        </main>
      </div>
    </div>
  );
}
