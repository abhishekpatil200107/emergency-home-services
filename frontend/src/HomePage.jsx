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
} from "lucide-react";

const services = [
  {
    id: "plumbing",
    title: "Emergency Plumbing",
    badge: "24/7 Priority",
    badgeColor: "bg-blue-100 text-blue-800 border-blue-200",
    description: "Main pipe bursts, ceiling leaks, severe bathroom flooding, and rapid drain blockages.",
    icon: Flame,
    gradient: "from-blue-600 to-cyan-500",
    cardBorder: "hover:border-blue-300 hover:shadow-blue-500/10",
    features: ["Hydrostatic leak detection", "High-pressure valve repair", "Drain unclogging"],
    eta: "~8-12 mins",
  },
  {
    id: "electrical",
    title: "Electrical Emergencies",
    badge: "Certified Pros",
    badgeColor: "bg-amber-100 text-amber-800 border-amber-200",
    description: "Short circuits, smoking electrical panels, sparking breakers, and complete power loss.",
    icon: Zap,
    gradient: "from-amber-500 to-yellow-400",
    cardBorder: "hover:border-amber-300 hover:shadow-amber-500/10",
    features: ["Main breaker diagnostics", "Wiring isolation & bypass", "Surge containment"],
    eta: "~7-10 mins",
  },
  {
    id: "ac_repair",
    title: "AC & HVAC Breakdown",
    badge: "Same-Day Fix",
    badgeColor: "bg-teal-100 text-teal-800 border-teal-200",
    description: "Refrigerant leaks, compressor failure in peak weather, and frozen indoor evaporator units.",
    icon: Snowflake,
    gradient: "from-teal-500 to-emerald-400",
    cardBorder: "hover:border-teal-300 hover:shadow-teal-500/10",
    features: ["Eco gas recharge", "Fan motor swap", "Capacitor replacement"],
    eta: "~12-15 mins",
  },
  {
    id: "appliance_repair",
    title: "Critical Appliance Repair",
    badge: "OEM Hardware",
    badgeColor: "bg-purple-100 text-purple-800 border-purple-200",
    description: "Domestic and commercial refrigerators, washing machines, and critical kitchen appliances.",
    icon: Settings,
    gradient: "from-indigo-600 to-purple-500",
    cardBorder: "hover:border-purple-300 hover:shadow-purple-500/10",
    features: ["Compressor checks", "Drum realignment", "Thermostat repair"],
    eta: "~10-14 mins",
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
            <div className="relative">
              <div className="h-10 w-10 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-blue-700 flex items-center justify-center text-white shadow-md shadow-blue-500/25 group-hover:scale-105 transition-transform duration-200">
                <ShieldAlert size={22} className="text-white" />
              </div>
              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
              </span>
            </div>
            <div>
              <span className="font-black text-xl text-slate-900 tracking-tight flex items-center gap-1">
                ResQ<span className="text-blue-600 font-black">Dispatch</span>
              </span>
              <span className="block text-[9px] uppercase font-bold tracking-widest text-slate-400">
                Emergency Home Services
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <div className="hidden items-center gap-8 md:flex">
            <a href="#services" className="text-sm font-bold text-slate-600 hover:text-blue-600 transition">
              Emergency Trades
            </a>
            <a href="#how-it-works" className="text-sm font-bold text-slate-600 hover:text-blue-600 transition">
              How Dispatch Works
            </a>
            <a href="#comparison" className="text-sm font-bold text-slate-600 hover:text-blue-600 transition">
              Comparison
            </a>

            {isLoggedIn ? (
              <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
                <Link
                  to={dashboardPath}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold shadow-md shadow-blue-500/20 hover:bg-blue-700 transition"
                >
                  <LayoutDashboard size={15} />
                  <span>Dashboard</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/20 uppercase font-black">
                    {user?.role}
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
                  className="px-4 py-2 text-xs font-bold text-slate-700 hover:text-blue-600 transition"
                >
                  Sign In
                </Link>
                <Link
                  to="/request"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-800 text-white font-bold text-xs tracking-wide uppercase shadow-md shadow-blue-500/25 hover:shadow-blue-500/40 transition-all duration-200"
                >
                  <Zap size={14} className="text-amber-300 fill-amber-300" />
                  <span>Emergency Request</span>
                  <ArrowRight size={13} />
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
              Comparison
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
                    Open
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
                  Emergency Call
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
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200/90 text-xs text-slate-700 shadow-sm mb-6">
              <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
              <span className="font-bold text-emerald-700">Real-Time Auto-Dispatch Active</span>
              <span className="text-slate-300">|</span>
              <span className="text-slate-500 font-medium">Urban Company Benchmark</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black text-slate-900 tracking-tight leading-[1.1] mb-6">
              Instant Home Emergency Support.{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-600">
                Dispatched in &lt; 45 Seconds.
              </span>
            </h1>

            {/* Sub-headline */}
            <p className="text-base sm:text-xl text-slate-600 max-w-2xl leading-relaxed mb-10">
              Never get stuck on telephone hold during a burst pipe, power blackout, or AC failure. ResQDispatch identifies the fastest verified specialist via live 2dsphere GPS routing.
            </p>

            {/* Primary Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
              <Link
                to="/request"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-800 text-white font-black text-sm tracking-wide uppercase shadow-xl shadow-blue-500/25 hover:shadow-blue-500/40 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
              >
                <Zap size={18} className="fill-white" />
                <span>Raise Emergency Call Now</span>
                <ArrowRight size={16} />
              </Link>

              <Link
                to="/login"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-800 font-bold text-xs tracking-wide uppercase shadow-sm transition"
              >
                <Sparkles size={16} className="text-amber-500" />
                <span>Try 1-Click Demo Accounts</span>
              </Link>
            </div>

            {/* 4 Trust Metrics Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-16 w-full max-w-4xl">
              <div className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 relative overflow-hidden text-center group">
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
                <p className="text-3xl font-black text-emerald-600">&gt; 82%</p>
                <p className="text-[11px] font-bold text-slate-500 mt-1 uppercase tracking-wider">
                  Response Time Drop
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">vs 40 min manual baseline</p>
              </div>

              <div className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 relative overflow-hidden text-center group">
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-cyan-500" />
                <p className="text-3xl font-black text-blue-600">&lt; 45s</p>
                <p className="text-[11px] font-bold text-slate-500 mt-1 uppercase tracking-wider">
                  Algorithmic Lock
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">Instant GPS assignment</p>
              </div>

              <div className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 relative overflow-hidden text-center group">
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 to-indigo-600" />
                <p className="text-3xl font-black text-purple-600">98.4%</p>
                <p className="text-[11px] font-bold text-slate-500 mt-1 uppercase tracking-wider">
                  Dispatch Accuracy
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">Nearest qualified match</p>
              </div>

              <div className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 relative overflow-hidden text-center group">
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-400 to-yellow-500" />
                <p className="text-3xl font-black text-amber-500 flex items-center justify-center gap-1">
                  <Star size={22} className="fill-amber-500 text-amber-500" /> 4.9
                </p>
                <p className="text-[11px] font-bold text-slate-500 mt-1 uppercase tracking-wider">
                  Verified Reviews
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">5-star customer feedback</p>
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
              <span className="text-xs font-bold uppercase tracking-widest text-blue-600 flex items-center gap-1.5 mb-2">
                <ShieldCheck size={16} /> Certified Field Specialists
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                Emergency Trades Ready on Standby
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md">
              Specialists equipped with mobile repair kits, diagnostic tools, and emergency shutoff hardware.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {services.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  className={`group rounded-3xl bg-white border border-slate-200 p-6 shadow-sm hover:-translate-y-1 hover:shadow-xl transition-all duration-300 flex flex-col justify-between ${item.cardBorder}`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <div className={`h-12 w-12 rounded-2xl bg-gradient-to-tr ${item.gradient} flex items-center justify-center text-white shadow-md shadow-blue-500/10 group-hover:scale-105 transition-transform`}>
                        <Icon size={22} />
                      </div>
                      <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full border ${item.badgeColor}`}>
                        {item.badge}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 mb-1.5 group-hover:text-blue-600 transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed mb-5">
                      {item.description}
                    </p>

                    <div className="space-y-2 mb-6 pt-2 border-t border-slate-100">
                      {item.features.map((feat, idx) => (
                        <div key={idx} className="flex items-center gap-2 text-xs text-slate-700">
                          <CheckCircle2 size={14} className="text-emerald-500 shrink-0" />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-3 px-1">
                      <span>Avg Arrival ETA</span>
                      <strong className="text-slate-900 font-bold">{item.eta}</strong>
                    </div>

                    <Link
                      to={`/request?service=${item.id}`}
                      className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 transition duration-200"
                    >
                      <span>Dispatch Specialist</span>
                      <ChevronRight size={14} />
                    </Link>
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
            <span className="text-xs font-bold uppercase tracking-widest text-blue-600 flex items-center justify-center gap-1.5 mb-2">
              <Compass size={16} /> Operational Advantage
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
              Why Auto-Dispatch Replaces Phone Coordinators
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-2">
              See the difference between calling an operator vs. an automated geospatial dispatch algorithm.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Legacy Phone Process */}
            <div className="rounded-3xl bg-white border border-slate-200 p-8 shadow-sm relative overflow-hidden">
              <div className="inline-block px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs font-black text-slate-700 mb-4">
                Traditional Call Center (~40 mins wait)
              </div>
              <h3 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-2">
                <Clock size={20} className="text-slate-400" />
                Slow Manual Phone Coordination
              </h3>

              <div className="space-y-4 text-xs text-slate-600">
                <div className="flex gap-3 items-start">
                  <span className="h-6 w-6 rounded-full bg-slate-100 text-slate-700 font-bold flex items-center justify-center shrink-0">1</span>
                  <p>Customer dials helpline, gets placed on hold for 10-15 minutes during critical water leaks or sparking outlets.</p>
                </div>
                <div className="flex gap-3 items-start">
                  <span className="h-6 w-6 rounded-full bg-slate-100 text-slate-700 font-bold flex items-center justify-center shrink-0">2</span>
                  <p>Call operator manually dials individual technicians one-by-one asking if they are available.</p>
                </div>
                <div className="flex gap-3 items-start">
                  <span className="h-6 w-6 rounded-full bg-slate-100 text-slate-700 font-bold flex items-center justify-center shrink-0">3</span>
                  <p>Zero real-time tracking. Anxious homeowners repeatedly call back asking "Where is the plumber?".</p>
                </div>
              </div>
            </div>

            {/* ResQDispatch Process */}
            <div className="rounded-3xl bg-white border-2 border-blue-500/30 p-8 shadow-xl shadow-blue-500/5 relative overflow-hidden">
              <div className="inline-block px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-xs font-black text-blue-700 mb-4">
                ResQDispatch Engine (&lt; 45 seconds lock)
              </div>
              <h3 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-2">
                <Zap size={20} className="text-blue-600" />
                Algorithmic 2dsphere Geo-Dispatch
              </h3>

              <div className="space-y-4 text-xs text-slate-600">
                <div className="flex gap-3 items-start">
                  <span className="h-6 w-6 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center shrink-0">1</span>
                  <p><strong className="text-slate-900">1-Click GPS Detection:</strong> Customer requests emergency support via mobile GPS with photo attachment in 10 seconds.</p>
                </div>
                <div className="flex gap-3 items-start">
                  <span className="h-6 w-6 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center shrink-0">2</span>
                  <p><strong className="text-slate-900">Automated Proximity Matching:</strong> MongoDB 2dsphere index locks nearest qualified available technician with urban road tortuosity (~1.25x).</p>
                </div>
                <div className="flex gap-3 items-start">
                  <span className="h-6 w-6 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center shrink-0">3</span>
                  <p><strong className="text-slate-900">Live Radar Tracking:</strong> Customer watches the technician vehicle live on the interactive Leaflet map with dynamic ETA countdown.</p>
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
            <span>— Industrial Collaboration: Unified Mentor</span>
          </div>

          <div className="flex items-center gap-6 font-semibold">
            <Link to="/login" className="hover:text-blue-600 transition">Demo Login</Link>
            <Link to="/request" className="hover:text-blue-600 transition">Emergency Call</Link>
            <a href="#services" className="hover:text-blue-600 transition">Services</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
