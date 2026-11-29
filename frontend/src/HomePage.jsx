import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  Zap,
  Clock,
  MapPin,
  Wrench,
  Plug,
  Snowflake,
  Settings,
  ArrowRight,
  CheckCircle2,
  Menu,
  X,
  LogOut,
  LayoutDashboard,
  ShieldAlert,
  Flame,
  Radio,
  Star,
  Users,
  TrendingUp,
  Activity,
  Compass,
  PhoneCall,
  ChevronRight,
  Sparkles,
  Check,
  Timer,
  Navigation,
} from "lucide-react";

const services = [
  {
    id: "plumbing",
    title: "Emergency Plumbing",
    badge: "24/7 PRIORITY",
    badgeColor: "bg-blue-50 text-blue-700 border-blue-200",
    topAccent: "bg-blue-500",
    iconBg: "bg-blue-50 text-blue-600",
    btnColor: "bg-blue-600 hover:bg-blue-700",
    description: "Main pipe bursts, ceiling leaks, severe bathroom flooding, and high-pressure drain blockages.",
    icon: Flame,
    features: ["Hydrostatic leak isolation", "Main shutoff valve replacement", "High-flow drain unblocking"],
    eta: "~8–10 min",
  },
  {
    id: "electrical",
    title: "Electrical Emergencies",
    badge: "HIGH DANGER",
    badgeColor: "bg-amber-50 text-amber-800 border-amber-200",
    topAccent: "bg-amber-500",
    iconBg: "bg-amber-50 text-amber-600",
    btnColor: "bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-600 hover:to-rose-700",
    description: "Short circuits, smoking breaker panels, sparking wall outlets, and total blackout restoration.",
    icon: Zap,
    features: ["Main breaker diagnostics", "Wiring isolation & bypass", "Surge & fire containment"],
    eta: "~6–8 min",
  },
  {
    id: "ac_repair",
    title: "AC & HVAC Breakdown",
    badge: "SAME-DAY FIX",
    badgeColor: "bg-emerald-50 text-emerald-800 border-emerald-200",
    topAccent: "bg-emerald-500",
    iconBg: "bg-emerald-50 text-emerald-600",
    btnColor: "bg-blue-600 hover:bg-blue-700",
    description: "Refrigerant gas leaks, compressor shutdown during extreme heat, and indoor unit flooding.",
    icon: Snowflake,
    features: ["Eco refrigerant recharge", "Capacitor & fan motor swap", "Coil freeze diagnostics"],
    eta: "~10–12 min",
  },
  {
    id: "appliance_repair",
    title: "Critical Appliance Failure",
    badge: "OEM HARDWARE",
    badgeColor: "bg-purple-50 text-purple-800 border-purple-200",
    topAccent: "bg-purple-500",
    iconBg: "bg-purple-50 text-purple-600",
    btnColor: "bg-blue-600 hover:bg-blue-700",
    description: "Domestic and commercial refrigerators, washing machines, and mission-critical kitchen appliances.",
    icon: Settings,
    features: ["Inverter compressor checks", "Drainage pump realignment", "Thermostat & sensor swap"],
    eta: "~12–14 min",
  },
];

const roleDestinations = {
  customer: "/customer/dashboard",
  technician: "/technician/dashboard",
  admin: "/admin/dashboard",
};

function getSavedUser() {
  try {
    const savedUser = localStorage.getItem("user");
    return savedUser ? JSON.parse(savedUser) : null;
  } catch {
    return null;
  }
}

export default function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState(() => getSavedUser());
  const navigate = useNavigate();

  const token = localStorage.getItem("token");
  const isLoggedIn = Boolean(token && user?.role);
  const dashboardPath = roleDestinations[user?.role] || "/login";

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setMenuOpen(false);
    navigate("/login", { replace: true });
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="min-h-screen bg-mesh text-slate-900 font-sans antialiased selection:bg-blue-600 selection:text-white">
      {/* Top Navbar */}
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 py-3.5 lg:px-8">
          {/* Logo */}
          <Link to="/" onClick={closeMenu} className="flex items-center gap-2.5 group">
            <div className="h-10 w-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-black text-xl shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform duration-200">
              R
            </div>
            <div>
              <span className="font-black text-lg text-slate-950 tracking-tight flex items-center gap-1 font-display">
                ResQ Dispatch
              </span>
              <span className="block text-[8px] uppercase font-bold tracking-widest text-slate-400">
                AUTONOMOUS EMERGENCY HOME SERVICES
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <div className="hidden items-center gap-6 md:flex">
            <a
              href="#services"
              className="text-xs font-bold px-4 py-2 rounded-full bg-blue-50 text-blue-700 border border-blue-200/60 shadow-2xs hover:bg-blue-100 transition"
            >
              Emergency Trades
            </a>
            <a href="#how-it-works" className="text-xs font-semibold text-slate-600 hover:text-blue-600 transition">
              How Dispatch Works
            </a>
            <a href="#comparison" className="text-xs font-semibold text-slate-600 hover:text-blue-600 transition">
              Comparison Matrix
            </a>

            {isLoggedIn ? (
              <div className="flex items-center gap-3 pl-2">
                <Link
                  to={dashboardPath}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-blue-600 text-white text-xs font-bold shadow-md shadow-blue-500/25 hover:bg-blue-700 transition"
                >
                  <LayoutDashboard size={14} />
                  <span>Dashboard</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/20 uppercase font-black">
                    {user?.role === "admin" ? "ADMIN" : user?.role}
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                  title="Sign Out"
                >
                  <LogOut size={16} />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link
                  to="/login"
                  className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-blue-600 text-white text-xs font-bold shadow-md shadow-blue-500/25 hover:bg-blue-700 transition"
                >
                  <LayoutDashboard size={14} />
                  <span>Dashboard</span>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 md:hidden"
            aria-label="Toggle navigation"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </nav>

        {/* Mobile Dropdown */}
        {menuOpen && (
          <div className="border-t border-slate-200 bg-white p-5 md:hidden space-y-4 shadow-xl">
            <a href="#services" onClick={closeMenu} className="block font-bold text-slate-700 hover:text-blue-600">
              Emergency Trades
            </a>
            <a href="#how-it-works" onClick={closeMenu} className="block font-bold text-slate-700 hover:text-blue-600">
              How Dispatch Works
            </a>
            <a href="#comparison" onClick={closeMenu} className="block font-bold text-slate-700 hover:text-blue-600">
              Comparison Matrix
            </a>

            {isLoggedIn ? (
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-slate-900">{user?.name || user?.email}</p>
                    <p className="text-[10px] text-blue-600 capitalize font-bold">{user?.role} Portal</p>
                  </div>
                  <Link
                    to={dashboardPath}
                    onClick={closeMenu}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold"
                  >
                    Open Console
                  </Link>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 font-bold text-xs hover:bg-slate-100 transition"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-2">
                <Link
                  to="/login"
                  onClick={closeMenu}
                  className="py-2.5 text-center rounded-xl border border-slate-200 bg-slate-100 text-slate-700 font-bold text-xs"
                >
                  Sign In
                </Link>
                <Link
                  to="/request"
                  onClick={closeMenu}
                  className="py-2.5 text-center rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold text-xs shadow-md shadow-blue-500/20"
                >
                  Raise SOS
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative pt-12 pb-20 sm:pt-20 sm:pb-28 overflow-hidden">
        {/* Subtle decorative background gradient circles */}
        <div className="absolute top-10 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-gradient-to-r from-blue-100/60 via-indigo-100/40 to-cyan-100/60 rounded-full blur-3xl -z-10 pointer-events-none" />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center text-center max-w-4xl mx-auto">
            {/* Live Operational Beacon Pill */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/95 border border-blue-200/80 text-xs text-slate-700 shadow-xs mb-8">
              <span className="font-extrabold text-blue-900 uppercase tracking-wide">24/7 Emergency Support</span>
              <span className="text-slate-400 font-bold">·</span>
              <span className="text-slate-800 font-medium">Fast Technician Dispatch</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black text-slate-950 tracking-tight leading-[1.08] mb-6 font-display">
              Fast Emergency Home<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500">
                Repairs. Dispatched<br />
                in Under 45 Seconds.
              </span>
            </h1>

            {/* Sub-headline */}
            <p className="text-sm sm:text-base text-slate-600 max-w-3xl leading-relaxed mb-10 font-normal">
              No waiting on hold. When you face burst pipes, power cuts, or AC breakdowns, our smart dispatch system finds and sends the nearest qualified technician straight to your home.
            </p>

            {/* Primary Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto font-sans">
              <Link
                to="/request"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs sm:text-sm shadow-sm hover:shadow-md transition-all active:scale-95 cursor-pointer font-sans"
              >
                <Zap size={15} className="fill-white text-white" />
                <span>Book Emergency Service</span>
                <ArrowRight size={15} />
              </Link>

              <Link
                to="/login"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 font-semibold text-xs sm:text-sm shadow-2xs transition active:scale-95 cursor-pointer font-sans"
              >
                <Sparkles size={15} className="text-slate-600" />
                <span>Sign In / Demo</span>
              </Link>
            </div>

            {/* Executive Platform Benchmarks Ribbon */}
            <div className="mt-14 w-full max-w-4xl rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-5 font-sans">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 divide-y md:divide-y-0 md:divide-x divide-slate-100">
                <div className="text-center px-3">
                  <p className="text-2xl sm:text-3xl font-bold text-emerald-600 font-sans">82%</p>
                  <p className="text-xs font-semibold text-slate-800 mt-1 font-sans">
                    Faster Response
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5 font-medium font-sans">vs Traditional Call Centers</p>
                </div>
                <div className="text-center pt-3 md:pt-0 px-3">
                  <p className="text-2xl sm:text-3xl font-bold text-blue-600 font-sans">&lt; 45s</p>
                  <p className="text-xs font-semibold text-slate-800 mt-1 font-sans">
                    Auto-Dispatch
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5 font-medium font-sans">Instant Proximity Match</p>
                </div>
                <div className="text-center pt-3 md:pt-0 px-3">
                  <p className="text-2xl sm:text-3xl font-bold text-purple-600 font-sans">99.2%</p>
                  <p className="text-xs font-semibold text-slate-800 mt-1 font-sans">
                    First-Visit Fix
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5 font-medium font-sans">Verified OEM Specialists</p>
                </div>
                <div className="text-center pt-3 md:pt-0 px-3">
                  <p className="text-2xl sm:text-3xl font-bold text-amber-500 font-sans flex items-center justify-center gap-1">
                    <Star size={20} className="fill-amber-400 text-amber-400" /> 4.9
                  </p>
                  <p className="text-xs font-semibold text-slate-800 mt-1 font-sans">
                    Customer CSAT
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5 font-medium font-sans">Verified Customer Reviews</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Emergency Trades Cards Section */}
      <section id="services" className="py-20 bg-white border-y border-slate-200/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <span className="text-xs font-black uppercase tracking-wider text-indigo-600 flex items-center gap-1.5 mb-2">
                <Sparkles size={14} className="text-indigo-600" /> CERTIFIED FIELD SPECIALISTS
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-slate-950 tracking-tight font-display">
                Emergency Trades Ready on Standby
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md font-medium">
              Verified specialists equipped with mobile diagnostics, OEM replacement hardware, and rapid emergency shutoff gear.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {services.map((item) => {
              const Icon = item.icon;
              return (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs hover:shadow-md transition-all duration-200 flex flex-col justify-between overflow-hidden relative font-sans"
                  >
                    {/* Top Color Accent Line */}
                    <div className={`h-1 w-full ${item.topAccent}`} />

                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <div className={`h-10 w-10 rounded-xl ${item.iconBg} flex items-center justify-center shadow-2xs`}>
                            <Icon size={20} />
                          </div>
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border font-sans ${item.badgeColor}`}>
                            {item.badge}
                          </span>
                        </div>

                        <h3 className="text-base font-bold text-slate-900 mb-1 font-sans">
                          {item.title}
                        </h3>
                        <p className="text-xs text-slate-500 leading-relaxed mb-5 font-normal font-sans">
                          {item.description}
                        </p>

                        <div className="space-y-2 mb-5 pt-3 border-t border-slate-100">
                          {item.features.map((feat, idx) => (
                            <div key={idx} className="flex items-center gap-2 text-xs text-slate-700 font-medium font-sans">
                              <Check size={13} className="text-emerald-600 shrink-0" />
                              <span>{feat}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100">
                        <div className="flex items-center justify-between text-xs text-slate-500 mb-3 px-0.5 font-sans">
                          <span className="font-normal">Avg arrival SLA</span>
                          <strong className="text-slate-900 font-semibold">{item.eta}</strong>
                        </div>

                        <Link
                          to={`/request?service=${item.id}`}
                          className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-2xs transition active:scale-95 font-sans"
                        >
                          <span>Book Service</span>
                          <ArrowRight size={13} />
                        </Link>
                      </div>
                    </div>
                  </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works: Comparison Matrix */}
      <section id="comparison" className="py-20 bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-xs font-black uppercase tracking-widest text-blue-600 flex items-center justify-center gap-1.5 mb-2">
              <Compass size={16} /> Operational Advantage
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-950 tracking-tight font-display">
              Why ResQ Dispatch is Faster Than Traditional Call Centers
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-2 font-medium">
              Compare slow phone helplines with our fast online dispatch system.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Legacy Phone Process */}
            <div className="rounded-3xl bg-white border border-slate-200 p-8 shadow-sm relative overflow-hidden">
              <div className="inline-block px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs font-black text-slate-700 mb-4 uppercase">
                Traditional Helplines (Slow & Uncertain)
              </div>
              <h3 className="text-xl font-black text-slate-950 mb-6 flex items-center gap-2 font-display">
                <Clock size={20} className="text-slate-400" />
                Slow Phone Calling
              </h3>

              <div className="space-y-4 text-xs text-slate-600 font-medium">
                <div className="flex gap-3 items-start">
                  <span className="h-6 w-6 rounded-full bg-slate-100 text-slate-700 font-black flex items-center justify-center shrink-0">1</span>
                  <p>Call helpline, wait on hold for 10-15 minutes while water leaks or power stays out.</p>
                </div>
                <div className="flex gap-3 items-start">
                  <span className="h-6 w-6 rounded-full bg-slate-100 text-slate-700 font-black flex items-center justify-center shrink-0">2</span>
                  <p>Operators manually phone technicians one by one to find who is available.</p>
                </div>
                <div className="flex gap-3 items-start">
                  <span className="h-6 w-6 rounded-full bg-slate-100 text-slate-700 font-black flex items-center justify-center shrink-0">3</span>
                  <p>No map tracking. Customers have to keep calling back to check when anyone is arriving.</p>
                </div>
              </div>
            </div>

            {/* ResQDispatch Process */}
            <div className="rounded-3xl bg-white border-2 border-blue-500/30 p-8 shadow-xl shadow-blue-500/5 relative overflow-hidden">
              <div className="inline-block px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-xs font-black text-blue-700 mb-4 uppercase">
                ResQ Dispatch (Under 45s Match)
              </div>
              <h3 className="text-xl font-black text-slate-950 mb-6 flex items-center gap-2 font-display">
                <Zap size={20} className="text-blue-600" />
                Fast Online Dispatch
              </h3>

              <div className="space-y-4 text-xs text-slate-600 font-medium">
                <div className="flex gap-3 items-start">
                  <span className="h-6 w-6 rounded-full bg-blue-600 text-white font-black flex items-center justify-center shrink-0">1</span>
                  <p><strong className="text-slate-950 font-bold">1-Click Booking:</strong> Select your service, enter your home address, and submit in seconds.</p>
                </div>
                <div className="flex gap-3 items-start">
                  <span className="h-6 w-6 rounded-full bg-blue-600 text-white font-black flex items-center justify-center shrink-0">2</span>
                  <p><strong className="text-slate-950 font-bold">Automatic Matching:</strong> Our system immediately assigns the nearest qualified technician.</p>
                </div>
                <div className="flex gap-3 items-start">
                  <span className="h-6 w-6 rounded-full bg-blue-600 text-white font-black flex items-center justify-center shrink-0">3</span>
                  <p><strong className="text-slate-950 font-bold">Live Map Tracking:</strong> Watch the technician approach your home live with arrival countdown.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-12 text-xs text-slate-500">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <ShieldAlert size={18} className="text-blue-600" />
            <span className="font-bold text-slate-800">ResQDispatch Platform</span>
            <span>— Autonomous Emergency Home Services Auto-Dispatch System</span>
          </div>

          <div className="flex items-center gap-6 font-semibold">
            <Link to="/login" className="hover:text-blue-600 transition">Demo Login</Link>
            <Link to="/request" className="hover:text-blue-600 transition">Emergency SOS</Link>
            <a href="#services" className="hover:text-blue-600 transition">Services</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
