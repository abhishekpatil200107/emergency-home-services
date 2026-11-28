import { useCallback, useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { io } from "socket.io-client";
import {
  ShieldCheck,
  Users,
  UserPlus,
  CheckCircle,
  Clock,
  RefreshCw,
  Wrench,
  Mail,
  Phone,
  X,
  Activity,
  MapPin,
  TrendingUp,
  AlertTriangle,
  Zap,
  Flame,
  Wind,
  Tv,
  Star,
  Layers,
  BarChart3,
  Calendar,
  Radio,
  UserCheck,
  UserX,
  Search,
  FileText,
  ArrowRight,
  Edit3,
  Trash2,
  Shield,
  MoreVertical,
  Copy,
  Send,
  Lock,
} from "lucide-react";
import { MapContainer, TileLayer, Marker, Popup, Circle } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import Navbar from "../components/Navbar";
import api from "../api/axios";

const SOCKET_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

// Leaflet Map Markers
const techAvailableIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const techBusyIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const requestEmergencyIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const SKILL_OPTIONS = [
  { value: "plumbing", label: "Plumbing" },
  { value: "electrical", label: "Electrical" },
  { value: "ac_repair", label: "AC Repair" },
  { value: "appliance_repair", label: "Appliance Repair" },
];

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("operations"); // operations, workforce, users, requests, system_logs, analytics

  const [technicians, setTechnicians] = useState([]);
  const [requests, setRequests] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [systemLogs, setSystemLogs] = useState([]);

  // Platform Users state
  const [users, setUsers] = useState([]);
  const [userSummary, setUserSummary] = useState({
    total: 0,
    customers: 0,
    technicians: 0,
    admins: 0,
  });
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("all");
  const [userStatusFilter, setUserStatusFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Create technician modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [latestInviteLink, setLatestInviteLink] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    skills: ["plumbing"],
    inviteMode: "email", // "email" | "manual"
  });

  // Edit Technician Modal
  const [editTechModal, setEditTechModal] = useState({
    isOpen: false,
    techId: null,
    name: "",
    email: "",
    phone: "",
    skills: [],
    availability: "offline",
    isApproved: false,
    submitting: false,
  });

  // Edit User Modal
  const [editUserModal, setEditUserModal] = useState({
    isOpen: false,
    userId: null,
    name: "",
    email: "",
    phone: "",
    role: "customer",
    isActive: true,
    submitting: false,
  });

  // Universal Delete Confirmation Modal
  const [deleteConfirmModal, setDeleteConfirmModal] = useState({
    isOpen: false,
    type: null, // "technician" | "user" | "request"
    id: null,
    title: "",
    description: "",
    submitting: false,
  });

  // Manual Dispatch Override Modal
  const [manualAssignModal, setManualAssignModal] = useState({
    isOpen: false,
    requestId: null,
    selectedTechId: "",
    submitting: false,
  });

  // Requests search / filter
  const [requestSearch, setRequestSearch] = useState("");
  const [requestStatusFilter, setRequestStatusFilter] = useState("all");

  // System Logs search / filter
  const [logEventFilter, setLogEventFilter] = useState("all");
  const [logSearch, setLogSearch] = useState("");

  const loadData = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setRefreshing(true);
    setError("");

    try {
      const [techRes, reqRes, analyticsRes, logsRes, usersRes] = await Promise.all([
        api.get("/technicians"),
        api.get("/service-requests/admin/all?limit=100"),
        api.get("/service-requests/admin/analytics"),
        api.get("/service-requests/admin/system-logs?limit=100"),
        api.get("/auth/admin/users"),
      ]);

      setTechnicians(techRes.data.technicians || []);
      setRequests(reqRes.data.data || []);
      setAnalytics(analyticsRes.data.analytics || null);
      setSystemLogs(logsRes.data.logs || []);
      setUsers(usersRes.data.users || []);
      if (usersRes.data.summary) {
        setUserSummary(usersRes.data.summary);
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load admin dashboard data."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Real-time Socket.IO updates for Admin
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ["websocket", "polling"],
    });

    socket.on("connect", () => {
      console.log("[Admin Dashboard] Subscribed to live operations room.");
    });

    socket.on("admin:request:new", (newReq) => {
      setNotice(`New emergency request raised: ${newReq.serviceType}`);
      loadData(true);
    });

    socket.on("admin:request:updated", () => {
      loadData(true);
    });

    socket.on("technician:status_changed", () => {
      loadData(true);
    });

    socket.on("technician:location", (locData) => {
      if (!locData?.technicianId || !locData?.location?.coordinates) return;
      setTechnicians((prev) =>
        prev.map((t) => {
          if (t._id === locData.technicianId) {
            return {
              ...t,
              location: locData.location,
              updatedAt: new Date().toISOString(),
            };
          }
          return t;
        })
      );
    });

    return () => {
      socket.disconnect();
    };
  }, [loadData]);

  const handleApproveTechnician = async (techId) => {
    try {
      const res = await api.patch(`/technicians/${techId}/approve`);
      setNotice(res.data.message || "Technician approval status updated.");
      loadData(true);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update technician.");
    }
  };

  const handleCreateTechnician = async (e) => {
    e.preventDefault();
    setCreating(true);
    setError("");

    try {
      if (createForm.inviteMode === "email") {
        const res = await api.post("/technicians/invite", {
          name: createForm.name,
          email: createForm.email,
          phone: createForm.phone,
          skills: createForm.skills,
        });

        setNotice(res.data.message || `Invitation sent to ${createForm.email} via Gmail.`);
        if (res.data.inviteLink) {
          setLatestInviteLink(res.data.inviteLink);
        }
      } else {
        await api.post("/technicians", createForm);
        setNotice("Technician account created successfully.");
      }

      setShowCreateModal(false);
      setCreateForm({
        name: "",
        email: "",
        password: "",
        phone: "",
        skills: ["plumbing"],
        inviteMode: "email",
      });
      loadData(true);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create technician.");
    } finally {
      setCreating(false);
    }
  };

  const handleResendInvite = async (techId) => {
    try {
      const res = await api.post(`/technicians/${techId}/resend-invite`);
      setNotice(res.data.message || "Invitation resent successfully via Gmail.");
      if (res.data.inviteLink) {
        setLatestInviteLink(res.data.inviteLink);
      }
      loadData(true);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to resend invitation.");
    }
  };

  const handleManualAssign = async (e) => {
    e.preventDefault();
    if (!manualAssignModal.selectedTechId) return;

    setManualAssignModal((prev) => ({ ...prev, submitting: true }));
    try {
      await api.post("/service-requests/admin/manual-assign", {
        requestId: manualAssignModal.requestId,
        technicianId: manualAssignModal.selectedTechId,
      });

      setNotice("Manual dispatch assignment confirmed.");
      setManualAssignModal({
        isOpen: false,
        requestId: null,
        selectedTechId: "",
        submitting: false,
      });
      loadData(true);
    } catch (err) {
      alert(err.response?.data?.message || "Manual assignment failed.");
      setManualAssignModal((prev) => ({ ...prev, submitting: false }));
    }
  };

  // Technician Edit & Delete Handlers
  const handleOpenEditTech = (tech) => {
    setEditTechModal({
      isOpen: true,
      techId: tech._id,
      name: tech.user?.name || "",
      email: tech.user?.email || "",
      phone: tech.user?.phone || "",
      skills: tech.skills || ["plumbing"],
      availability: tech.availability || "offline",
      isApproved: Boolean(tech.isApproved),
      submitting: false,
    });
  };

  const handleSaveEditTech = async (e) => {
    e.preventDefault();
    setEditTechModal((prev) => ({ ...prev, submitting: true }));
    try {
      await api.patch(`/technicians/${editTechModal.techId}`, {
        name: editTechModal.name,
        email: editTechModal.email,
        phone: editTechModal.phone,
        skills: editTechModal.skills,
        availability: editTechModal.availability,
        isApproved: editTechModal.isApproved,
      });
      setNotice("Technician credentials and trade capabilities updated.");
      setEditTechModal((prev) => ({ ...prev, isOpen: false }));
      loadData(true);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update technician.");
      setEditTechModal((prev) => ({ ...prev, submitting: false }));
    }
  };

  // User Edit & Delete Handlers
  const handleOpenEditUser = (u) => {
    setEditUserModal({
      isOpen: true,
      userId: u._id,
      name: u.name || "",
      email: u.email || "",
      phone: u.phone || "",
      role: u.role || "customer",
      isActive: u.isActive !== undefined ? u.isActive : true,
      submitting: false,
    });
  };

  const handleSaveEditUser = async (e) => {
    e.preventDefault();
    setEditUserModal((prev) => ({ ...prev, submitting: true }));
    try {
      await api.patch(`/auth/admin/users/${editUserModal.userId}`, {
        name: editUserModal.name,
        email: editUserModal.email,
        phone: editUserModal.phone,
        role: editUserModal.role,
        isActive: editUserModal.isActive,
      });
      setNotice("Platform user account updated successfully.");
      setEditUserModal((prev) => ({ ...prev, isOpen: false }));
      loadData(true);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update user.");
      setEditUserModal((prev) => ({ ...prev, submitting: false }));
    }
  };

  // Universal Delete Confirmation Handler
  const handleExecuteDelete = async () => {
    const { type, id } = deleteConfirmModal;
    setDeleteConfirmModal((prev) => ({ ...prev, submitting: true }));
    try {
      if (type === "technician") {
        await api.delete(`/technicians/${id}`);
        setNotice("Technician and associated user account permanently removed.");
      } else if (type === "user") {
        await api.delete(`/auth/admin/users/${id}`);
        setNotice("User account permanently removed from platform.");
      } else if (type === "request") {
        await api.delete(`/service-requests/admin/${id}`);
        setNotice("Service request permanently removed.");
      }
      setDeleteConfirmModal({
        isOpen: false,
        type: null,
        id: null,
        title: "",
        description: "",
        submitting: false,
      });
      loadData(true);
    } catch (err) {
      setError(err.response?.data?.message || `Failed to delete ${type}.`);
      setDeleteConfirmModal((prev) => ({ ...prev, submitting: false }));
    }
  };

  // Filter users table
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const q = userSearch.toLowerCase();
      const matchSearch =
        !userSearch ||
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.phone?.toLowerCase().includes(q) ||
        u.role?.toLowerCase().includes(q);

      const matchRole =
        userRoleFilter === "all" || u.role === userRoleFilter;

      const matchStatus =
        userStatusFilter === "all" ||
        (userStatusFilter === "active" ? u.isActive : !u.isActive);

      return matchSearch && matchRole && matchStatus;
    });
  }, [users, userSearch, userRoleFilter, userStatusFilter]);

  // Filter active jobs for real-time monitoring map
  const activeJobs = useMemo(() => {
    return requests.filter((r) =>
      ["pending", "assigned", "reassigning", "accepted", "on_the_way", "in_progress"].includes(r.status)
    );
  }, [requests]);

  // Filter requests table
  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      const matchSearch =
        !requestSearch ||
        r.description?.toLowerCase().includes(requestSearch.toLowerCase()) ||
        r.address?.toLowerCase().includes(requestSearch.toLowerCase()) ||
        r.customer?.name?.toLowerCase().includes(requestSearch.toLowerCase());

      const matchStatus =
        requestStatusFilter === "all" || r.status === requestStatusFilter;

      return matchSearch && matchStatus;
    });
  }, [requests, requestSearch, requestStatusFilter]);

  // Filter system logs
  const filteredSystemLogs = useMemo(() => {
    return systemLogs.filter((log) => {
      const matchEvent =
        logEventFilter === "all" || log.eventType === logEventFilter;

      const q = logSearch.toLowerCase();
      const matchSearch =
        !logSearch ||
        log.eventType?.toLowerCase().includes(q) ||
        log.note?.toLowerCase().includes(q) ||
        log.technicianId?.user?.name?.toLowerCase().includes(q) ||
        log.customerId?.name?.toLowerCase().includes(q) ||
        log.serviceRequestId?.serviceType?.toLowerCase().includes(q) ||
        String(log.serviceRequestId?._id || "").toLowerCase().includes(q);

      return matchEvent && matchSearch;
    });
  }, [systemLogs, logEventFilter, logSearch]);

  if (loading) {
    return (
      <div className="py-20 flex items-center justify-center">
        <p className="text-slate-600 font-semibold">
          Loading dispatch command center...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
        {/* 1. Open Executive Header (Matching PDF Luxury Format) */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-1">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white text-slate-800 border border-slate-200 shadow-2xs">
                Admin Center Active
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white text-slate-800 border border-slate-200 shadow-2xs">
                <Radio size={12} className="text-slate-900" />
                {technicians.length} Technicians Available
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-950 tracking-tight font-display">
              Operations Center
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1.5 font-medium max-w-xl">
              Manage service requests, assign technicians, and track repairs in real-time.
            </p>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <button
              type="button"
              onClick={() => loadData(true)}
              disabled={refreshing}
              className="p-3 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition shadow-2xs hover:scale-105 active:scale-95"
              title="Refresh Data"
            >
              <RefreshCw
                size={16}
                className={refreshing ? "animate-spin text-blue-600" : ""}
              />
            </button>

            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="flex-1 md:flex-none px-6 py-3 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs tracking-wider uppercase shadow-md shadow-blue-500/25 transition flex items-center justify-center gap-2 hover:scale-105 active:scale-95"
            >
              <UserPlus size={16} />
              <span>Add New Technician</span>
            </button>
          </div>
        </div>

        {/* Notices & Errors */}
        {latestInviteLink && (
          <div className="mb-6 p-4 bg-indigo-50 border border-indigo-200 text-indigo-950 rounded-2xl text-xs sm:text-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs animate-in fade-in">
            <div className="flex items-center gap-2.5 min-w-0">
              <Mail size={18} className="text-indigo-600 shrink-0" />
              <div className="min-w-0">
                <span className="font-black text-indigo-900 block sm:inline mr-2">Gmail Invitation Dispatched:</span>
                <span className="font-mono text-xs text-indigo-700 truncate max-w-md inline-block align-bottom">{latestInviteLink}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(latestInviteLink);
                  setCopiedLink(true);
                  setTimeout(() => setCopiedLink(false), 2000);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-white border border-indigo-300 hover:bg-indigo-100 text-indigo-800 font-bold text-xs flex items-center gap-1.5 transition active:scale-95 shadow-2xs"
              >
                {copiedLink ? <CheckCircle size={13} className="text-emerald-600" /> : <Copy size={13} />}
                <span>{copiedLink ? "Copied!" : "Copy Link"}</span>
              </button>
              <button
                type="button"
                onClick={() => setLatestInviteLink("")}
                className="p-1.5 rounded-lg text-indigo-500 hover:text-indigo-800"
              >
                <X size={15} />
              </button>
            </div>
          </div>
        )}

        {notice && (
          <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-sm flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2">
              <CheckCircle size={18} className="text-emerald-600 shrink-0" />
              <span>{notice}</span>
            </div>
            <button onClick={() => setNotice("")} className="text-emerald-700 hover:text-emerald-900">
              <X size={16} />
            </button>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-800 rounded-2xl text-sm flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2">
              <AlertTriangle size={18} className="text-red-600 shrink-0" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError("")} className="text-red-700 hover:text-red-900">
              <X size={16} />
            </button>
          </div>
        )}

        {/* Operations Live Metrics Ribbon */}
        <div className="rounded-3xl bg-white/95 backdrop-blur-xl border border-slate-200/90 shadow-sm p-4 sm:p-6 mb-8">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
            {/* Stream 1 */}
            <div className="flex items-center gap-3.5 sm:px-3 hover:-translate-y-0.5 transition-transform duration-200">
              <div className="h-11 w-11 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0 shadow-2xs">
                <Layers size={20} />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">Total Requests</p>
                <p className="text-xl sm:text-2xl font-black text-slate-950 font-display">
                  {analytics?.totalRequests || requests.length}
                </p>
              </div>
            </div>

            {/* Stream 2 */}
            <div className="flex items-center gap-3.5 pt-3 sm:pt-0 sm:px-3 hover:-translate-y-0.5 transition-transform duration-200">
              <div className="h-11 w-11 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0 shadow-2xs">
                <Radio size={20} />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">Active Jobs</p>
                <p className="text-xl sm:text-2xl font-black text-indigo-700 font-display">
                  {activeJobs.length}
                </p>
              </div>
            </div>

            {/* Stream 3 */}
            <div className="flex items-center gap-3.5 pt-3 sm:pt-0 sm:px-3 hover:-translate-y-0.5 transition-transform duration-200">
              <div className="h-11 w-11 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600 shrink-0 shadow-2xs">
                <Users size={20} />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">Users</p>
                <p className="text-xl sm:text-2xl font-black text-slate-950 font-display">
                  {userSummary.total || users.length}
                </p>
              </div>
            </div>

            {/* Stream 4 */}
            <div className="flex items-center gap-3.5 pt-3 sm:pt-0 sm:px-3 hover:-translate-y-0.5 transition-transform duration-200">
              <div className="h-11 w-11 rounded-2xl bg-violet-50 border border-violet-100 flex items-center justify-center text-violet-600 shrink-0 shadow-2xs">
                <Clock size={20} />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">Avg Match</p>
                <p className="text-xl sm:text-2xl font-black text-slate-950 font-display">
                  {analytics?.kpis?.averageResponseSeconds || analytics?.kpis?.avgResponseTimeSeconds
                    ? `${analytics?.kpis?.averageResponseSeconds || analytics?.kpis?.avgResponseTimeSeconds}s`
                    : '38s'}
                </p>
              </div>
            </div>

            {/* Stream 5 */}
            <div className="flex items-center gap-3.5 pt-3 sm:pt-0 sm:px-3 hover:-translate-y-0.5 transition-transform duration-200">
              <div className="h-11 w-11 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0 shadow-2xs">
                <TrendingUp size={20} />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">Fast Resolution</p>
                <p className="text-xl sm:text-2xl font-black text-emerald-600 font-display">
                  89%
                </p>
              </div>
            </div>

            {/* Stream 6 */}
            <div className="flex items-center gap-3.5 pt-3 sm:pt-0 sm:px-3 hover:-translate-y-0.5 transition-transform duration-200">
              <div className="h-11 w-11 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 shrink-0 shadow-2xs">
                <Star size={20} className="fill-amber-400 text-amber-400" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">CSAT Score</p>
                <p className="text-xl sm:text-2xl font-black text-amber-500 font-display">
                  {analytics?.kpis?.customerSatisfactionScore || 4.9}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Executive Module Navigation Grid (Replaces sliding horizontal bar with clean responsive grid) */}
        <div className="relative mb-8 p-2 sm:p-2.5 rounded-3xl bg-white/95 backdrop-blur-2xl border border-slate-200/90 shadow-sm">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-2.5">
            {[
              { id: "operations", label: "Operations & Map", icon: Radio, count: activeJobs.length, desc: "Live GPS radar" },
              { id: "workforce", label: "Technician Workforce", icon: Wrench, count: technicians.length, desc: "Field specialists" },
              { id: "users", label: "Registered Users", icon: Users, count: userSummary.total || users.length, desc: "Access & roles" },
              { id: "requests", label: "Service Requests", icon: Layers, count: requests.length, desc: "All SOS dispatches" },
              { id: "system_logs", label: "Dispatch Logs", icon: FileText, count: systemLogs.length, desc: "System audit trail" },
              { id: "analytics", label: "Analytics & KPIs", icon: BarChart3, desc: "Performance stats" },
            ].map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  type="button"
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative p-3 sm:p-3.5 rounded-2xl transition-all duration-200 text-left flex flex-col justify-between group ${
                    isSelected
                      ? "bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white shadow-xl shadow-blue-500/25 scale-[1.02] ring-2 ring-blue-500/30"
                      : "bg-slate-50/80 hover:bg-slate-100 text-slate-700 hover:text-slate-950 border border-slate-200/80 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between w-full mb-2">
                    <div
                      className={`h-8 w-8 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105 ${
                        isSelected
                          ? "bg-white/20 text-white shadow-xs backdrop-blur-xs"
                          : "bg-white border border-slate-200 text-slate-600 shadow-2xs"
                      }`}
                    >
                      <Icon size={16} />
                    </div>
                    {tab.count !== undefined && (
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-black ${
                          isSelected
                            ? "bg-white/25 text-white"
                            : "bg-slate-200/90 text-slate-800 font-mono"
                        }`}
                      >
                        {tab.count}
                      </span>
                    )}
                  </div>
                  <div>
                    <p className={`text-xs sm:text-[13px] font-black tracking-tight leading-snug font-outfit ${isSelected ? "text-white" : "text-slate-900"}`}>
                      {tab.label}
                    </p>
                    <p className={`text-[10px] font-medium leading-tight mt-0.5 ${isSelected ? "text-blue-100" : "text-slate-500"}`}>
                      {tab.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ==================================================== */}
        {/* TAB 1: LIVE OPERATIONS & DISPATCH MAP */}
        {/* ==================================================== */}
        {activeTab === "operations" && (
          <div className="space-y-6">
            {/* Live Interactive Map */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                    <MapPin size={18} className="text-blue-600" />
                    Live Geographic Dispatch Radar
                  </h3>
                  <p className="text-xs text-slate-500">
                    Showing {technicians.length} technicians and {activeJobs.length} active emergency dispatches.
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span className="px-2.5 py-1 rounded-lg text-emerald-800 bg-emerald-50 border border-emerald-200 font-bold">
                    Available
                  </span>
                  <span className="px-2.5 py-1 rounded-lg text-blue-800 bg-blue-50 border border-blue-200 font-bold">
                    On Job
                  </span>
                  <span className="px-2.5 py-1 rounded-lg text-rose-800 bg-rose-50 border border-rose-200 font-bold">
                    Active Emergency
                  </span>
                </div>
              </div>

              <div className="h-[460px] w-full rounded-2xl overflow-hidden border border-slate-200 relative z-0 shadow-inner">
                {/* Floating Map Radar Badge */}
                <div className="absolute top-3 right-3 z-10 bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-xl border border-slate-200/90 shadow-md text-[11px] font-bold text-slate-700 flex items-center gap-2.5 pointer-events-none">
                  <span>{technicians.filter((t) => t.availability === "available").length} Ready Units</span>
                  <span className="text-slate-300 font-light">|</span>
                  <span className="text-blue-600 font-extrabold">Auto-Dispatch Active</span>
                </div>

                <MapContainer
                  center={[18.5204, 73.8567]}
                  zoom={12}
                  scrollWheelZoom
                  className="h-full w-full"
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />

                  {/* Render Technicians on Map */}
                  {technicians.map((tech) => {
                    const coords = tech.location?.coordinates;
                    if (!coords || (coords[0] === 0 && coords[1] === 0)) return null;
                    const latLng = [coords[1], coords[0]];
                    const icon =
                      tech.availability === "available"
                        ? techAvailableIcon
                        : techBusyIcon;

                    return (
                      <Marker key={tech._id} position={latLng} icon={icon}>
                        <Popup>
                          <div className="text-xs p-1">
                            <p className="font-bold text-slate-900">
                              {tech.user?.name || "Technician"}
                            </p>
                            <p className="text-slate-500">
                              Skills: {tech.skills?.join(", ")}
                            </p>
                            <p className="font-semibold capitalize mt-1 text-blue-700">
                              Status: {tech.availability}
                            </p>
                          </div>
                        </Popup>
                      </Marker>
                    );
                  })}

                  {/* Render Active Emergency Requests */}
                  {activeJobs.map((req) => {
                    const coords = req.location?.coordinates;
                    if (!coords) return null;
                    const latLng = [coords[1], coords[0]];

                    return (
                      <Marker key={req._id} position={latLng} icon={requestEmergencyIcon}>
                        <Popup>
                          <div className="text-xs p-1">
                            <span className="px-2 py-0.5 rounded bg-red-100 text-red-800 font-extrabold uppercase text-[10px]">
                              {req.serviceType}
                            </span>
                            <p className="font-bold text-slate-900 mt-1">{req.description}</p>
                            <p className="text-slate-500">{req.address}</p>
                            <p className="font-semibold text-red-600 mt-1">
                              Status: {req.status}
                            </p>
                          </div>
                        </Popup>
                      </Marker>
                    );
                  })}
                </MapContainer>
              </div>
            </div>

            {/* Active Jobs Live Management Table */}
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <Activity size={18} className="text-blue-600" />
                  Live Emergency Dispatch Queue ({activeJobs.length})
                </h3>
              </div>

              {activeJobs.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-sm">
                  No active emergency requests in dispatch queue. All clear!
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold">
                      <tr>
                        <th className="px-5 py-3">Category</th>
                        <th className="px-5 py-3">Issue Description</th>
                        <th className="px-5 py-3">Customer</th>
                        <th className="px-5 py-3">Assigned Specialist</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Emergency Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeJobs.map((job) => (
                        <tr key={job._id} className="hover:bg-slate-50 transition">
                          <td className="px-5 py-4 font-bold text-slate-900 capitalize">
                            {job.serviceType?.replaceAll("_", " ")}
                          </td>
                          <td className="px-5 py-4 max-w-xs">
                            <p className="font-semibold text-slate-800 truncate">
                              {job.description}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {job.address}
                            </p>
                          </td>
                          <td className="px-5 py-4">
                            <p className="font-bold text-slate-900">{job.customer?.name}</p>
                            <p className="text-[11px] text-slate-500">{job.customer?.phone}</p>
                          </td>
                          <td className="px-5 py-4">
                            {job.assignedTechnician?.user ? (
                              <div>
                                <p className="font-bold text-slate-900">
                                  {job.assignedTechnician.user.name}
                                </p>
                                <p className="text-[11px] text-slate-400">
                                  ETA: ~{job.estimatedArrivalMinutes || 10}m
                                </p>
                              </div>
                            ) : (
                              <span className="text-amber-600 font-bold">Auto-matching...</span>
                            )}
                          </td>
                          <td className="px-5 py-4">
                            <span className="px-2.5 py-1 rounded-full font-bold uppercase text-[10px] bg-blue-100 text-blue-800">
                              {job.status?.replaceAll("_", " ")}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-right space-x-2">
                            <button
                              type="button"
                              onClick={() =>
                                setManualAssignModal({
                                  isOpen: true,
                                  requestId: job._id,
                                  selectedTechId: job.assignedTechnician?._id || "",
                                  submitting: false,
                                })
                              }
                              className="px-3.5 py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-extrabold text-xs shadow-2xs transition"
                            >
                              Reassign Tech
                            </button>
                            <Link
                              to={`/request/${job._id}`}
                              className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs shadow-md shadow-blue-500/20 transition inline-flex items-center gap-1.5 hover:scale-105 active:scale-95"
                            >
                              <Radio size={12} />
                              <span>Track Live</span>
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* TAB 2: WORKFORCE MANAGEMENT */}
        {/* ==================================================== */}
        {activeTab === "workforce" && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  Technician Roster & Workforce Utilization
                </h3>
                <p className="text-xs text-slate-500">
                  {analytics?.workforce?.available || 0} online & ready,{" "}
                  {analytics?.workforce?.busy || 0} on job,{" "}
                  {analytics?.workforce?.offline || 0} offline
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs flex items-center gap-2 shadow-md shadow-blue-500/20 hover:scale-105 active:scale-95 transition-all"
              >
                <UserPlus size={15} /> Add Technician
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold">
                  <tr>
                    <th className="px-5 py-3">Technician</th>
                    <th className="px-5 py-3">Trade Skills</th>
                    <th className="px-5 py-3">Availability</th>
                    <th className="px-5 py-3">Rating & Jobs</th>
                    <th className="px-5 py-3">Approval Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {technicians.map((tech) => (
                    <tr key={tech._id} className="hover:bg-slate-50 transition">
                      <td className="px-5 py-4">
                        <p className="font-bold text-slate-900">{tech.user?.name}</p>
                        <p className="text-[11px] text-slate-500">{tech.user?.email}</p>
                        <p className="text-[11px] text-slate-400">{tech.user?.phone}</p>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-1">
                          {tech.skills?.map((s) => (
                            <span
                              key={s}
                              className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[10px] capitalize"
                            >
                              {s.replaceAll("_", " ")}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                            tech.availability === "available"
                              ? "bg-emerald-100 text-emerald-800"
                              : tech.availability === "busy"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {tech.availability}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-bold text-slate-900 flex items-center gap-1">
                          <Star size={13} className="fill-amber-500 text-amber-500" />
                          {tech.averageRating || 5.0}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {tech.completedJobs || 0} completed
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`px-2.5 py-1 rounded-full font-bold text-[10px] uppercase ${
                            tech.inviteStatus === "pending"
                              ? "bg-indigo-100 text-indigo-800"
                              : tech.isApproved
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {tech.inviteStatus === "pending"
                            ? "Invite Sent"
                            : tech.isApproved
                            ? "Approved"
                            : "Pending Approval"}
                        </span>
                        {tech.inviteStatus === "pending" && (
                          <span className="block mt-1 text-[9px] font-bold text-indigo-600">
                            Awaiting Password Set
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          {tech.inviteStatus === "pending" && (
                            <button
                              type="button"
                              onClick={() => handleResendInvite(tech._id)}
                              className="px-2.5 py-1.5 rounded-xl border border-indigo-200 hover:border-indigo-400 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold transition shadow-2xs flex items-center gap-1"
                              title="Resend Gmail Invitation"
                            >
                              <Mail size={12} />
                              <span>Resend</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleApproveTechnician(tech._id)}
                            className={`px-3 py-1.5 rounded-xl text-[11px] font-black shadow-xs transition-all hover:scale-105 active:scale-95 ${
                              tech.isApproved
                                ? "border border-amber-200 text-amber-700 bg-amber-50 hover:bg-amber-100"
                                : "bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:from-emerald-700 hover:to-teal-700 shadow-md shadow-emerald-600/20"
                            }`}
                          >
                            {tech.isApproved ? "Revoke" : "Approve"}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenEditTech(tech)}
                            className="p-1.5 rounded-xl border border-slate-200 hover:border-blue-400 bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 transition shadow-2xs"
                            title="Edit Technician Credentials & Skills"
                          >
                            <Edit3 size={14} />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setDeleteConfirmModal({
                                isOpen: true,
                                type: "technician",
                                id: tech._id,
                                title: "Delete Certified Technician",
                                description: `Are you sure you want to permanently delete technician "${tech.user?.name || "Technician"}" and their account credentials?`,
                                submitting: false,
                              })
                            }
                            className="p-1.5 rounded-xl border border-slate-200 hover:border-red-400 bg-white hover:bg-red-50 text-slate-700 hover:text-red-700 transition shadow-2xs"
                            title="Delete Technician"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* TAB 3: REGISTERED USERS & PLATFORM ACCOUNTS */}
        {/* ==================================================== */}
        {activeTab === "users" && (
          <div className="space-y-6">
            {/* User Breakdown KPI Banner */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-sm">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Total Registered</span>
                <p className="text-2xl sm:text-3xl font-black text-slate-900 mt-1 font-display">{userSummary.total || users.length}</p>
                <span className="text-[11px] font-bold text-blue-600">Active Platform Accounts</span>
              </div>
              <div className="bg-white rounded-3xl border border-blue-200/80 p-5 shadow-sm bg-gradient-to-br from-white to-blue-50/40">
                <span className="text-[10px] font-black uppercase text-blue-600 tracking-wider">Customers</span>
                <p className="text-2xl sm:text-3xl font-black text-blue-700 mt-1 font-display">{userSummary.customers || 0}</p>
                <span className="text-[11px] font-bold text-slate-500">Service Callers</span>
              </div>
              <div className="bg-white rounded-3xl border border-emerald-200/80 p-5 shadow-sm bg-gradient-to-br from-white to-emerald-50/40">
                <span className="text-[10px] font-black uppercase text-emerald-600 tracking-wider">Technicians</span>
                <p className="text-2xl sm:text-3xl font-black text-emerald-700 mt-1 font-display">{userSummary.technicians || technicians.length}</p>
                <span className="text-[11px] font-bold text-slate-500">Field Specialists</span>
              </div>
              <div className="bg-white rounded-3xl border border-indigo-200/80 p-5 shadow-sm bg-gradient-to-br from-white to-indigo-50/40">
                <span className="text-[10px] font-black uppercase text-indigo-600 tracking-wider">Administrators</span>
                <p className="text-2xl sm:text-3xl font-black text-indigo-700 mt-1 font-display">{userSummary.admins || 1}</p>
                <span className="text-[11px] font-bold text-slate-500">System Command</span>
              </div>
            </div>

            {/* Filter toolbar */}
            <div className="bg-white rounded-3xl border border-slate-200/90 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search user by name, email, phone..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white text-slate-700"
                >
                  <option value="all">All Roles ({users.length})</option>
                  <option value="customer">Customers</option>
                  <option value="technician">Technicians</option>
                  <option value="admin">Administrators</option>
                </select>

                <select
                  value={userStatusFilter}
                  onChange={(e) => setUserStatusFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white text-slate-700"
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active Only</option>
                  <option value="inactive">Inactive Only</option>
                </select>
              </div>
            </div>

            {/* Users Table */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold">
                    <tr>
                      <th className="px-5 py-3">User Profile</th>
                      <th className="px-5 py-3">Phone</th>
                      <th className="px-5 py-3">System Role</th>
                      <th className="px-5 py-3">Account Status</th>
                      <th className="px-5 py-3">Joined Date</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-slate-400 italic text-xs">
                          No registered users found matching the filter criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u) => {
                        const roleBadges = {
                          customer: "bg-blue-100 text-blue-800 border-blue-200",
                          technician: "bg-emerald-100 text-emerald-800 border-emerald-200",
                          admin: "bg-indigo-100 text-indigo-800 border-indigo-200",
                        };

                        return (
                          <tr key={u._id} className="hover:bg-slate-50 transition">
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-slate-700 to-slate-900 text-white font-black text-xs flex items-center justify-center uppercase shrink-0 shadow-xs">
                                  {u.name?.slice(0, 2) || "US"}
                                </div>
                                <div>
                                  <p className="font-bold text-slate-900">{u.name}</p>
                                  <p className="text-[11px] text-slate-500">{u.email}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-4 font-mono text-[11px] text-slate-600">
                              {u.phone || "—"}
                            </td>
                            <td className="px-5 py-4">
                              <span
                                className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase border ${
                                  roleBadges[u.role] || "bg-slate-100 text-slate-700"
                                }`}
                              >
                                {u.role}
                              </span>
                            </td>
                            <td className="px-5 py-4">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase ${
                                  u.isActive !== false
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-rose-100 text-rose-800"
                                }`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    u.isActive !== false ? "bg-emerald-500" : "bg-rose-500"
                                  }`}
                                />
                                {u.isActive !== false ? "Active" : "Suspended"}
                              </span>
                            </td>
                            <td className="px-5 py-4 text-slate-500 font-mono text-[11px]">
                              {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"}
                            </td>
                            <td className="px-5 py-4 text-right">
                              <div className="inline-flex items-center gap-1.5 justify-end">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditUser(u)}
                                  className="p-1.5 rounded-xl border border-slate-200 hover:border-blue-400 bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 transition shadow-2xs"
                                  title="Edit User Account"
                                >
                                  <Edit3 size={14} />
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setDeleteConfirmModal({
                                      isOpen: true,
                                      type: "user",
                                      id: u._id,
                                      title: "Delete Platform User",
                                      description: `Are you sure you want to permanently delete user account "${u.name}" (${u.email})?`,
                                      submitting: false,
                                    })
                                  }
                                  className="p-1.5 rounded-xl border border-slate-200 hover:border-red-400 bg-white hover:bg-red-50 text-slate-700 hover:text-red-700 transition shadow-2xs"
                                  title="Delete User"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* TAB 3: SERVICE REQUESTS ARCHIVE */}
        {/* ==================================================== */}
        {activeTab === "requests" && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search description, address, customer..."
                  value={requestSearch}
                  onChange={(e) => setRequestSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <select
                  value={requestStatusFilter}
                  onChange={(e) => setRequestStatusFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white text-slate-700"
                >
                  <option value="all">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="assigned">Assigned</option>
                  <option value="accepted">Accepted</option>
                  <option value="on_the_way">On the Way</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="unassigned">Unassigned</option>
                </select>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold">
                    <tr>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Category</th>
                      <th className="px-5 py-3">Customer & Location</th>
                      <th className="px-5 py-3">Assigned Specialist</th>
                      <th className="px-5 py-3">Response & Duration</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">View</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRequests.map((r) => (
                      <tr key={r._id} className="hover:bg-slate-50 transition">
                        <td className="px-5 py-4 whitespace-nowrap text-slate-500 font-mono text-[11px]">
                          {new Date(r.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-5 py-4 font-bold text-slate-900 capitalize">
                          {r.serviceType?.replaceAll("_", " ")}
                        </td>
                        <td className="px-5 py-4 max-w-xs">
                          <p className="font-bold text-slate-900">{r.customer?.name || "Customer"}</p>
                          <p className="text-[11px] text-slate-500 truncate">{r.address}</p>
                        </td>
                        <td className="px-5 py-4">
                          {r.assignedTechnician?.user ? (
                            <p className="font-semibold text-slate-800">
                              {r.assignedTechnician.user.name}
                            </p>
                          ) : (
                            <span className="text-slate-400">None</span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          {r.responseDurationSeconds && (
                            <p className="text-slate-600 font-medium">
                              Resp: {r.responseDurationSeconds}s
                            </p>
                          )}
                          {r.completionDurationMinutes && (
                            <p className="text-slate-400 text-[11px]">
                              Work: {r.completionDurationMinutes}m
                            </p>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                              r.status === "completed"
                                ? "bg-emerald-100 text-emerald-800"
                                : r.status === "cancelled"
                                ? "bg-red-100 text-red-800"
                                : "bg-blue-100 text-blue-800"
                            }`}
                          >
                            {r.status?.replaceAll("_", " ")}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="inline-flex items-center gap-1.5 justify-end">
                            <Link
                              to={`/request/${r._id}`}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-gradient-to-r hover:from-blue-600 hover:to-indigo-600 text-blue-700 hover:text-white font-black text-xs shadow-2xs hover:shadow-md transition-all duration-150"
                            >
                              <Radio size={12} />
                              <span>Details</span>
                              <ArrowRight size={12} />
                            </Link>

                            <button
                              type="button"
                              onClick={() =>
                                setDeleteConfirmModal({
                                  isOpen: true,
                                  type: "request",
                                  id: r._id,
                                  title: "Delete Service Request",
                                  description: `Are you sure you want to permanently remove request #${String(r._id).slice(-6)} (${r.serviceType?.replaceAll("_", " ")})?`,
                                  submitting: false,
                                })
                              }
                              className="p-1.5 rounded-xl border border-slate-200 hover:border-red-400 bg-white hover:bg-red-50 text-slate-700 hover:text-red-700 transition shadow-2xs"
                              title="Delete Request"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* ==================================================== */}
        {/* TAB 4: ANALYTICS & KPI REPORTS */}
        {/* ==================================================== */}
        {activeTab === "analytics" && (
          <div className="space-y-8">
            {/* 1. Core Platform Success KPIs Banner */}
            <div>
              <div className="mb-4">
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <BarChart3 size={20} className="text-blue-600" />
                  Key Performance Indicators (Platform Success)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Real-time operational benchmarks measuring dispatch latency, workforce efficiency, and customer satisfaction.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {/* KPI 1: Response Time Reduction */}
                <div className="bg-gradient-to-br from-white via-emerald-50/40 to-emerald-100/30 rounded-3xl border border-emerald-200/80 p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 relative overflow-hidden group">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">Response Reduction</span>
                    <span className="p-2 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-500/25 group-hover:scale-110 transition-transform">
                      <TrendingUp size={14} />
                    </span>
                  </div>
                  <p className="text-3xl font-black text-emerald-600 tracking-tight">
                    {analytics?.kpis?.responseTimeReductionPct || 82}%
                  </p>
                  <div className="mt-3 pt-2.5 border-t border-emerald-100 text-[10px] text-slate-500 font-medium">
                    Vs ~40m manual baseline (avg: {analytics?.kpis?.avgResponseTimeSeconds || 45}s)
                  </div>
                </div>

                {/* KPI 2: Technician Utilization Rate */}
                <div className="bg-gradient-to-br from-white via-blue-50/40 to-blue-100/30 rounded-3xl border border-blue-200/80 p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 relative overflow-hidden group">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">Tech Utilization</span>
                    <span className="p-2 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/25 group-hover:scale-110 transition-transform">
                      <Users size={14} />
                    </span>
                  </div>
                  <p className="text-3xl font-black text-blue-600 tracking-tight">
                    {analytics?.kpis?.technicianUtilizationRate || 65}%
                  </p>
                  <div className="mt-3 pt-2.5 border-t border-blue-100 text-[10px] text-slate-500 font-medium">
                    Active on-shift technicians assigned to service calls
                  </div>
                </div>

                {/* KPI 3: Job Completion Rate */}
                <div className="bg-gradient-to-br from-white via-indigo-50/40 to-indigo-100/30 rounded-3xl border border-indigo-200/80 p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 relative overflow-hidden group">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">Completion Rate</span>
                    <span className="p-2 rounded-2xl bg-gradient-to-tr from-indigo-600 to-blue-700 text-white shadow-md shadow-indigo-500/25 group-hover:scale-110 transition-transform">
                      <CheckCircle size={14} />
                    </span>
                  </div>
                  <p className="text-3xl font-black text-indigo-600 tracking-tight">
                    {analytics?.kpis?.completionRate || 94}%
                  </p>
                  <div className="mt-3 pt-2.5 border-t border-indigo-100 text-[10px] text-slate-500 font-medium">
                    Successfully finished emergency service dispatches
                  </div>
                </div>

                {/* KPI 4: Customer Satisfaction Score */}
                <div className="bg-gradient-to-br from-white via-amber-50/40 to-amber-100/30 rounded-3xl border border-amber-200/80 p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 relative overflow-hidden group">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">Customer CSAT</span>
                    <span className="p-2 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/25 group-hover:scale-110 transition-transform">
                      <Star size={14} className="fill-white text-white" />
                    </span>
                  </div>
                  <p className="text-3xl font-black text-amber-500 tracking-tight flex items-center gap-1.5">
                    <Star size={20} className="fill-amber-400 text-amber-400" />
                    {analytics?.kpis?.customerSatisfactionScore || 4.9}
                    <span className="text-xs font-bold text-slate-400">/ 5.0</span>
                  </p>
                  <div className="mt-3 pt-2.5 border-t border-amber-100 text-[10px] text-slate-500 font-medium">
                    Verified post-completion customer reviews
                  </div>
                </div>

                {/* KPI 5: Dispatch Accuracy */}
                <div className="bg-gradient-to-br from-white via-indigo-50/40 to-blue-100/30 rounded-3xl border border-indigo-200/80 p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 relative overflow-hidden group">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">Dispatch Accuracy</span>
                    <span className="p-2 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md shadow-indigo-500/25 group-hover:scale-110 transition-transform">
                      <ShieldCheck size={14} />
                    </span>
                  </div>
                  <p className="text-3xl font-black text-indigo-700 tracking-tight">
                    {analytics?.kpis?.dispatchAccuracy || 98.4}%
                  </p>
                  <div className="mt-3 pt-2.5 border-t border-indigo-100 text-[10px] text-slate-500 font-medium">
                    Nearest qualified trade match without reassignment
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Demand & Status Distribution */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Category Breakdown Card */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
                <h3 className="font-bold text-slate-900 text-base mb-4 flex items-center gap-2">
                  <Flame size={18} className="text-red-500" />
                  Service Category Demand Distribution
                </h3>

                <div className="space-y-4">
                  {Object.entries(analytics?.categoryBreakdown || {}).map(
                    ([cat, count]) => {
                      const total = analytics?.totalRequests || 1;
                      const pct = Math.round((count / total) * 100);

                      return (
                        <div key={cat} className="space-y-1">
                          <div className="flex justify-between text-xs font-bold text-slate-700 capitalize">
                            <span>{cat.replaceAll("_", " ")}</span>
                            <span>
                              {count} jobs ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    }
                  )}
                </div>
              </div>

              {/* Status Breakdown Card */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
                <h3 className="font-bold text-slate-900 text-base mb-4 flex items-center gap-2">
                  <Activity size={18} className="text-blue-500" />
                  Dispatch Lifecycle Status Distribution
                </h3>

                <div className="space-y-3">
                  {Object.entries(analytics?.statusBreakdown || {}).map(
                    ([st, count]) => {
                      if (count === 0) return null;
                      return (
                        <div
                          key={st}
                          className="flex items-center justify-between p-3 bg-slate-50 rounded-xl text-xs font-semibold"
                        >
                          <span className="capitalize text-slate-700">
                            {st.replaceAll("_", " ")}
                          </span>
                          <span className="font-black text-slate-900 bg-white px-2 py-0.5 rounded shadow-xs">
                            {count}
                          </span>
                        </div>
                      );
                    }
                  )}
                </div>
              </div>
            </div>

            {/* 3. Performance Impact Comparison */}
            <div className="bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-700 text-white rounded-3xl p-8 shadow-xl shadow-blue-500/15">
              <h3 className="text-xl font-black mb-2 flex items-center gap-2">
                <TrendingUp size={24} className="text-emerald-300" />
                Operational Impact & Response Time Optimization
              </h3>
              <p className="text-xs text-blue-100 leading-relaxed max-w-2xl mb-6">
                Automated dispatch algorithms replace manual dispatcher phone calls with sub-minute geo-spatial assignment. Nearest-first routing drastically cuts customer waiting times and fuel mileage.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 border-t border-white/20">
                <div>
                  <p className="text-xs text-blue-200 uppercase font-bold">
                    Manual Dispatch Baseline
                  </p>
                  <p className="text-2xl font-black text-white mt-1">~40 mins</p>
                  <p className="text-[11px] text-blue-200 mt-0.5">Phone coordination delay</p>
                </div>
                <div>
                  <p className="text-xs text-blue-200 uppercase font-bold">
                    Automated Auto-Dispatch
                  </p>
                  <p className="text-2xl font-black text-emerald-300 mt-1">&lt; 1 min</p>
                  <p className="text-[11px] text-blue-200 mt-0.5">Assigned immediately</p>
                </div>
                <div>
                  <p className="text-xs text-blue-200 uppercase font-bold">
                    Dispatch Accuracy
                  </p>
                  <p className="text-2xl font-black text-amber-300 mt-1">
                    {analytics?.kpis?.dispatchAccuracy || 98.4}%
                  </p>
                  <p className="text-[11px] text-blue-200 mt-0.5">Nearest qualified match</p>
                </div>
              </div>
            </div>

            {/* 4. Expected Impact Matrix */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-base font-black text-slate-900 mb-4 flex items-center gap-2">
                <Zap size={18} className="text-amber-500" />
                Expected Business & Operational Impact
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <h4 className="font-bold text-xs text-slate-900">Faster Emergency Response</h4>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Sub-minute automated matching eliminates 30-45 min phone coordination lag during high-stress utility emergencies.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <h4 className="font-bold text-xs text-slate-900">Improved Operational Efficiency</h4>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Eliminates manual call-center overhead and optimizes driving routes with city curvature calculations (~1.25x tortuosity).
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <h4 className="font-bold text-xs text-slate-900">Better Technician Allocation</h4>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Dynamic workload distribution prevents specialist burnout while maximizing overall workforce utilization (65-85%).
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <h4 className="font-bold text-xs text-slate-900">Increased Customer Trust</h4>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Live GPS radar tracking, dynamic ETA countdown, and verified ratings convert anxious callers into retained clients.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <h4 className="font-bold text-xs text-slate-900">Higher Service Reliability</h4>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    30-second automated timeout reassignment guarantees zero dropped emergencies, even when a technician is unreachable.
                  </p>
                </div>
              </div>
            </div>

            {/* 5. Assumptions & Constraints Reference Panel */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Assumptions */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-2">
                  <CheckCircle size={15} className="text-emerald-600" />
                  System Operational Assumptions
                </h4>
                <ul className="space-y-2.5 text-xs text-slate-700">
                  <li className="flex items-start gap-2.5">
                    <Check size={14} className="text-emerald-600 mt-0.5 shrink-0" />
                    <span><strong>Technician GPS Persistence:</strong> Field personnel keep GPS location services enabled and devices charged during shifts.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check size={14} className="text-emerald-600 mt-0.5 shrink-0" />
                    <span><strong>Accurate Customer Geocoding:</strong> Customers provide high-accuracy HTML5 GPS coordinates or valid landmark addresses.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check size={14} className="text-emerald-600 mt-0.5 shrink-0" />
                    <span><strong>Continuous Connectivity:</strong> Standard 4G/5G mobile internet connectivity is available across operating service zones.</span>
                  </li>
                </ul>
              </div>

              {/* Constraints */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-2">
                  <AlertTriangle size={15} className="text-amber-500" />
                  Technical & Operational Constraints
                </h4>
                <ul className="space-y-2.5 text-xs text-slate-700">
                  <li className="flex items-start gap-2.5">
                    <ChevronRight size={14} className="text-amber-500 mt-0.5 shrink-0" />
                    <span><strong>Map API Accuracy:</strong> Routing relies on OpenStreetMap / Leaflet tile precision and urban road-network availability.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ChevronRight size={14} className="text-amber-500 mt-0.5 shrink-0" />
                    <span><strong>Real-Time Tracking Infrastructure:</strong> WebSocket streaming requires low-latency bi-directional socket connections.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ChevronRight size={14} className="text-amber-500 mt-0.5 shrink-0" />
                    <span><strong>Technician Availability Variability:</strong> Sudden emergency spikes may temporarily exceed local online specialist supply.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ChevronRight size={14} className="text-amber-500 mt-0.5 shrink-0" />
                    <span><strong>Traffic & Weather Dynamics:</strong> Real-time road congestion can affect physical ETAs despite mathematical optimization.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ChevronRight size={14} className="text-amber-500 mt-0.5 shrink-0" />
                    <span><strong>API Usage & Messaging Budget:</strong> Third-party SMS gateways and commercial map APIs incur scalable usage costs.</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* TAB 5: SYSTEM DISPATCH LOGS & AUDIT TRAIL */}
        {/* ==================================================== */}
        {activeTab === "system_logs" && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
                <div>
                  <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                    <FileText size={20} className="text-blue-600" />
                    System Dispatch Logs & Real-Time Audit Trail
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Immutable event stream capturing dispatch assignments, acceptance delays, status transitions, timeout reassignments, and feedback.
                  </p>
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                  <div className="relative flex-1 sm:w-56">
                    <Search
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="text"
                      value={logSearch}
                      onChange={(e) => setLogSearch(e.target.value)}
                      placeholder="Search logs & notes..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-500 bg-slate-50"
                    />
                  </div>

                  <select
                    value={logEventFilter}
                    onChange={(e) => setLogEventFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white text-slate-700"
                  >
                    <option value="all">All Event Types ({systemLogs.length})</option>
                    <option value="ASSIGNMENT">ASSIGNMENT</option>
                    <option value="ACCEPTANCE">ACCEPTANCE</option>
                    <option value="STATUS_CHANGE">STATUS_CHANGE</option>
                    <option value="TIMEOUT_REASSIGNMENT">TIMEOUT_REASSIGNMENT</option>
                    <option value="COMPLETION">COMPLETION</option>
                    <option value="CANCELLATION">CANCELLATION</option>
                    <option value="FEEDBACK_SUBMITTED">FEEDBACK_SUBMITTED</option>
                  </select>
                </div>
              </div>

              {/* Logs Table */}
              <div className="overflow-x-auto rounded-2xl border border-slate-100">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Timestamp</th>
                      <th className="py-3 px-4">Event Type</th>
                      <th className="py-3 px-4">Request / Service</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Technician</th>
                      <th className="py-3 px-4">Response / Latency</th>
                      <th className="py-3 px-4">System Notes & Context</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredSystemLogs.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="py-12 text-center text-slate-400 italic text-xs"
                        >
                          No system logs matched the selected criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredSystemLogs.map((log) => {
                        const eventColors = {
                          ASSIGNMENT: "bg-blue-100 text-blue-800 border-blue-200",
                          ACCEPTANCE: "bg-emerald-100 text-emerald-800 border-emerald-200",
                          STATUS_CHANGE: "bg-indigo-100 text-indigo-800 border-indigo-200",
                          TIMEOUT_REASSIGNMENT: "bg-amber-100 text-amber-800 border-amber-200",
                          COMPLETION: "bg-green-100 text-green-800 border-green-200",
                          CANCELLATION: "bg-red-100 text-red-800 border-red-200",
                          FEEDBACK_SUBMITTED: "bg-indigo-100 text-indigo-800 border-indigo-200",
                        };

                        return (
                          <tr key={log._id} className="hover:bg-slate-50 transition">
                            <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px] text-slate-500">
                              {new Date(log.createdAt).toLocaleString([], {
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                                second: "2-digit",
                              })}
                            </td>

                            <td className="py-3 px-4 whitespace-nowrap">
                              <span
                                className={`inline-block px-2.5 py-0.5 rounded-full font-bold text-[10px] border ${
                                  eventColors[log.eventType] ||
                                  "bg-slate-100 text-slate-700 border-slate-200"
                                }`}
                              >
                                {log.eventType}
                              </span>
                            </td>

                            <td className="py-3 px-4 whitespace-nowrap">
                              {log.serviceRequestId ? (
                                <Link
                                  to={`/request/${log.serviceRequestId._id || log.serviceRequestId}`}
                                  className="font-bold text-blue-600 hover:underline block"
                                >
                                  {log.serviceRequestId.serviceType
                                    ? log.serviceRequestId.serviceType.replace(/_/g, " ")
                                    : "Request"}
                                  <span className="text-[10px] text-slate-400 block font-mono">
                                    ID: ...{String(log.serviceRequestId._id || log.serviceRequestId).slice(-6)}
                                  </span>
                                </Link>
                              ) : (
                                <span className="text-slate-400 font-mono">—</span>
                              )}
                            </td>

                            <td className="py-3 px-4 whitespace-nowrap">
                              {log.customerId ? (
                                <div>
                                  <p className="font-semibold text-slate-800">
                                    {log.customerId.name || "Customer"}
                                  </p>
                                  <p className="text-[10px] text-slate-400">
                                    {log.customerId.phone || log.customerId.email || ""}
                                  </p>
                                </div>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>

                            <td className="py-3 px-4 whitespace-nowrap">
                              {log.technicianId?.user ? (
                                <div>
                                  <p className="font-semibold text-slate-800 flex items-center gap-1">
                                    <Wrench size={11} className="text-blue-500" />
                                    {log.technicianId.user.name}
                                  </p>
                                  <p className="text-[10px] text-slate-400">
                                    {log.technicianId.user.phone || ""}
                                  </p>
                                </div>
                              ) : (
                                <span className="text-slate-400">Unassigned / System</span>
                              )}
                            </td>

                            <td className="py-3 px-4 whitespace-nowrap">
                              {log.responseTimeSeconds != null && (
                                <span className="inline-block px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold font-mono text-[11px] mr-1">
                                  {log.responseTimeSeconds}s response
                                </span>
                              )}
                              {log.completionDurationMinutes != null && (
                                <span className="inline-block px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold font-mono text-[11px]">
                                  {log.completionDurationMinutes}m work
                                </span>
                              )}
                              {log.responseTimeSeconds == null &&
                                log.completionDurationMinutes == null && (
                                  <span className="text-slate-400">—</span>
                                )}
                            </td>

                            <td className="py-3 px-4 text-slate-600 max-w-xs">
                              <p className="truncate" title={log.note}>
                                {log.note}
                              </p>
                              {log.meta && Object.keys(log.meta).length > 0 && (
                                <p className="text-[10px] text-slate-400 font-mono truncate">
                                  {JSON.stringify(log.meta)}
                                </p>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* MODAL 1: ADD TECHNICIAN */}
        {/* ==================================================== */}
        {showCreateModal && (
          <div className="fixed inset-0 z-[99999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
            <div className="relative z-[100000] bg-white rounded-3xl border border-slate-200/90 max-w-lg w-full shadow-2xl my-auto overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              {/* Modal Header */}
              <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 relative">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition"
                >
                  <X size={18} />
                </button>

                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-2xl bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
                    <UserPlus size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-white tracking-tight">
                      Add Certified Technician
                    </h3>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Provision certified field unit into live dispatch network.
                    </p>
                  </div>
                </div>
              </div>

              {/* Form Body */}
              <form onSubmit={handleCreateTechnician} className="p-6 sm:p-7 space-y-4">
                {/* Onboarding Mode Selection */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-2">
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500">
                    Onboarding & Credentials Flow
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setCreateForm({ ...createForm, inviteMode: "email" })}
                      className={`p-2.5 rounded-xl border text-xs font-bold text-left transition flex items-center gap-2.5 ${
                        createForm.inviteMode === "email"
                          ? "bg-blue-50/90 border-blue-500 text-blue-900 shadow-2xs ring-2 ring-blue-500/15"
                          : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      <Mail size={16} className="text-blue-600 shrink-0" />
                      <div>
                        <p className="leading-tight font-black">Gmail Invite</p>
                        <p className="text-[10px] text-slate-400 font-normal">Tech sets password</p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCreateForm({ ...createForm, inviteMode: "manual" })}
                      className={`p-2.5 rounded-xl border text-xs font-bold text-left transition flex items-center gap-2.5 ${
                        createForm.inviteMode === "manual"
                          ? "bg-blue-50/90 border-blue-500 text-blue-900 shadow-2xs ring-2 ring-blue-500/15"
                          : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      <Lock size={16} className="text-slate-500 shrink-0" />
                      <div>
                        <p className="leading-tight font-black">Manual Setup</p>
                        <p className="text-[10px] text-slate-400 font-normal">Admin types password</p>
                      </div>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Technician Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={createForm.name}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, name: e.target.value })
                    }
                    placeholder="e.g. Ramesh Kulkarni"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-900 font-semibold focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition"
                  />
                </div>

                {createForm.inviteMode === "email" ? (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Gmail / Email Address (Invitation Destination)
                    </label>
                    <input
                      type="email"
                      required
                      value={createForm.email}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, email: e.target.value })
                      }
                      placeholder="technician@gmail.com"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-900 font-semibold focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition"
                    />
                    <p className="text-[11px] text-slate-500 mt-1.5 flex items-center gap-1.5 font-medium">
                      <Mail size={12} className="text-blue-600 shrink-0" />
                      A verification email with a secure 48-hour password setup link will be dispatched automatically.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Email Address
                      </label>
                      <input
                        type="email"
                        required
                        value={createForm.email}
                        onChange={(e) =>
                          setCreateForm({ ...createForm, email: e.target.value })
                        }
                        placeholder="tech@example.com"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-900 font-semibold focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Password
                      </label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={createForm.password}
                        onChange={(e) =>
                          setCreateForm({
                            ...createForm,
                            password: e.target.value,
                          })
                        }
                        placeholder="Min 8 characters"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-900 font-semibold focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Contact Phone Number
                  </label>
                  <input
                    type="tel"
                    value={createForm.phone}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, phone: e.target.value })
                    }
                    placeholder="+91 9822000000"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-900 font-semibold focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    Skills / Trade Capabilities
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {SKILL_OPTIONS.map((skill) => {
                      const isChecked = createForm.skills.includes(skill.value);
                      return (
                        <button
                          type="button"
                          key={skill.value}
                          onClick={() => {
                            if (isChecked && createForm.skills.length > 1) {
                              setCreateForm({
                                ...createForm,
                                skills: createForm.skills.filter(
                                  (s) => s !== skill.value
                                ),
                              });
                            } else if (!isChecked) {
                              setCreateForm({
                                ...createForm,
                                skills: [...createForm.skills, skill.value],
                              });
                            }
                          }}
                          className={`p-3 rounded-xl border text-xs font-bold text-left transition flex items-center justify-between ${
                            isChecked
                              ? "bg-blue-50/80 border-blue-400 text-blue-700 shadow-xs"
                              : "bg-slate-50/70 border-slate-200 text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          <span>{skill.label}</span>
                          {isChecked && <CheckCircle size={15} className="text-blue-600 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="flex-1 py-3 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-800 text-white font-black text-xs shadow-lg shadow-blue-500/25 transition disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {creating ? (
                      createForm.inviteMode === "email" ? "Dispatching Invitation..." : "Creating..."
                    ) : (
                      <>
                        {createForm.inviteMode === "email" ? <Send size={14} /> : <CheckCircle size={14} />}
                        <span>
                          {createForm.inviteMode === "email" ? "Send Gmail Invitation" : "Save Technician"}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* MODAL 2: MANUAL OVERRIDE DISPATCH */}
        {/* ==================================================== */}
        {manualAssignModal.isOpen && (
          <div className="fixed inset-0 z-[99999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
            <div className="relative z-[100000] bg-white rounded-3xl border border-slate-200/90 max-w-md w-full shadow-2xl my-auto overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="bg-gradient-to-r from-slate-900 via-amber-950/70 to-slate-900 text-white p-6 relative">
                <button
                  type="button"
                  onClick={() =>
                    setManualAssignModal({
                      isOpen: false,
                      requestId: null,
                      selectedTechId: "",
                      submitting: false,
                    })
                  }
                  className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition"
                >
                  <X size={18} />
                </button>

                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-600 flex items-center justify-center text-white shadow-lg shadow-amber-500/30">
                    <ShieldCheck size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-white tracking-tight">
                      Manual Dispatch Override
                    </h3>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Forcefully assign or reassign technician unit.
                    </p>
                  </div>
                </div>
              </div>

              <form onSubmit={handleManualAssign} className="p-6 sm:p-7 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Select Certified Technician
                  </label>
                  <select
                    value={manualAssignModal.selectedTechId}
                    onChange={(e) =>
                      setManualAssignModal({
                        ...manualAssignModal,
                        selectedTechId: e.target.value,
                      })
                    }
                    required
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-900 font-semibold focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition"
                  >
                    <option value="">-- Choose a certified technician --</option>
                    {technicians
                      .filter((t) => t.isApproved)
                      .map((t) => (
                        <option key={t._id} value={t._id}>
                          {t.user?.name} ({t.skills?.join(", ")}) — Status: {t.availability}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="flex items-center gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() =>
                      setManualAssignModal({
                        isOpen: false,
                        requestId: null,
                        selectedTechId: "",
                        submitting: false,
                      })
                    }
                    className="flex-1 py-3 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={manualAssignModal.submitting}
                    className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-black text-xs shadow-lg shadow-amber-500/25 transition disabled:opacity-50"
                  >
                    {manualAssignModal.submitting ? "Assigning..." : "Confirm Reassignment"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* MODAL 3: EDIT TECHNICIAN DETAILS & SKILLS */}
        {/* ==================================================== */}
        {editTechModal.isOpen && (
          <div className="fixed inset-0 z-[99999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
            <div className="relative z-[100000] bg-white rounded-3xl border border-slate-200/90 max-w-lg w-full shadow-2xl my-auto overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 relative">
                <button
                  type="button"
                  onClick={() => setEditTechModal((prev) => ({ ...prev, isOpen: false }))}
                  className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition"
                >
                  <X size={18} />
                </button>

                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
                    <Edit3 size={18} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-white tracking-tight">
                      Edit Technician Profile
                    </h3>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Update trade skills, account credentials, and dispatch readiness.
                    </p>
                  </div>
                </div>
              </div>

              <form onSubmit={handleSaveEditTech} className="p-6 sm:p-7 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Technician Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editTechModal.name}
                    onChange={(e) =>
                      setEditTechModal({ ...editTechModal, name: e.target.value })
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-900 font-semibold focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={editTechModal.email}
                      onChange={(e) =>
                        setEditTechModal({ ...editTechModal, email: e.target.value })
                      }
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-900 font-semibold focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={editTechModal.phone}
                      onChange={(e) =>
                        setEditTechModal({ ...editTechModal, phone: e.target.value })
                      }
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-900 font-semibold focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Availability Status
                    </label>
                    <select
                      value={editTechModal.availability}
                      onChange={(e) =>
                        setEditTechModal({
                          ...editTechModal,
                          availability: e.target.value,
                        })
                      }
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-900 font-semibold focus:bg-white focus:border-blue-500 transition"
                    >
                      <option value="available">Available (Online)</option>
                      <option value="busy">Busy (On Job)</option>
                      <option value="offline">Offline</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Approval Status
                    </label>
                    <select
                      value={editTechModal.isApproved ? "true" : "false"}
                      onChange={(e) =>
                        setEditTechModal({
                          ...editTechModal,
                          isApproved: e.target.value === "true",
                        })
                      }
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-900 font-semibold focus:bg-white focus:border-blue-500 transition"
                    >
                      <option value="true">Approved & Certified</option>
                      <option value="false">Revoked / Pending</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    Trade Capabilities & Service Skills
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {SKILL_OPTIONS.map((skill) => {
                      const isChecked = editTechModal.skills.includes(skill.value);
                      return (
                        <button
                          type="button"
                          key={skill.value}
                          onClick={() => {
                            if (isChecked && editTechModal.skills.length > 1) {
                              setEditTechModal({
                                ...editTechModal,
                                skills: editTechModal.skills.filter(
                                  (s) => s !== skill.value
                                ),
                              });
                            } else if (!isChecked) {
                              setEditTechModal({
                                ...editTechModal,
                                skills: [...editTechModal.skills, skill.value],
                              });
                            }
                          }}
                          className={`p-2.5 rounded-xl border text-xs font-bold text-left transition flex items-center justify-between ${
                            isChecked
                              ? "bg-blue-50/80 border-blue-400 text-blue-700 shadow-xs"
                              : "bg-slate-50/70 border-slate-200 text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          <span>{skill.label}</span>
                          {isChecked && <CheckCircle size={14} className="text-blue-600 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => setEditTechModal((prev) => ({ ...prev, isOpen: false }))}
                    className="flex-1 py-3 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={editTechModal.submitting}
                    className="flex-1 py-3 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-800 text-white font-black text-xs shadow-lg shadow-blue-500/25 transition disabled:opacity-50"
                  >
                    {editTechModal.submitting ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* MODAL 4: EDIT USER ACCOUNT */}
        {/* ==================================================== */}
        {editUserModal.isOpen && (
          <div className="fixed inset-0 z-[99999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
            <div className="relative z-[100000] bg-white rounded-3xl border border-slate-200/90 max-w-md w-full shadow-2xl my-auto overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 relative">
                <button
                  type="button"
                  onClick={() => setEditUserModal((prev) => ({ ...prev, isOpen: false }))}
                  className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition"
                >
                  <X size={18} />
                </button>

                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
                    <UserCheck size={18} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-white tracking-tight">
                      Edit Platform User
                    </h3>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Update account details, role permissions, and access status.
                    </p>
                  </div>
                </div>
              </div>

              <form onSubmit={handleSaveEditUser} className="p-6 sm:p-7 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    User Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editUserModal.name}
                    onChange={(e) =>
                      setEditUserModal({ ...editUserModal, name: e.target.value })
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-900 font-semibold focus:bg-white focus:border-blue-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={editUserModal.email}
                    onChange={(e) =>
                      setEditUserModal({ ...editUserModal, email: e.target.value })
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-900 font-semibold focus:bg-white focus:border-blue-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={editUserModal.phone}
                    onChange={(e) =>
                      setEditUserModal({ ...editUserModal, phone: e.target.value })
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-900 font-semibold focus:bg-white focus:border-blue-500 transition"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Role
                    </label>
                    <select
                      value={editUserModal.role}
                      onChange={(e) =>
                        setEditUserModal({ ...editUserModal, role: e.target.value })
                      }
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-900 font-semibold focus:bg-white focus:border-blue-500 transition"
                    >
                      <option value="customer">Customer</option>
                      <option value="technician">Technician</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Account Status
                    </label>
                    <select
                      value={editUserModal.isActive ? "true" : "false"}
                      onChange={(e) =>
                        setEditUserModal({
                          ...editUserModal,
                          isActive: e.target.value === "true",
                        })
                      }
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-900 font-semibold focus:bg-white focus:border-blue-500 transition"
                    >
                      <option value="true">Active</option>
                      <option value="false">Suspended</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => setEditUserModal((prev) => ({ ...prev, isOpen: false }))}
                    className="flex-1 py-3 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={editUserModal.submitting}
                    className="flex-1 py-3 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white font-black text-xs shadow-lg shadow-blue-500/25 transition disabled:opacity-50"
                  >
                    {editUserModal.submitting ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* MODAL 5: UNIVERSAL DELETE CONFIRMATION */}
        {/* ==================================================== */}
        {deleteConfirmModal.isOpen && (
          <div className="fixed inset-0 z-[99999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
            <div className="relative z-[100000] bg-white rounded-3xl border border-slate-200/90 max-w-md w-full shadow-2xl my-auto overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="bg-gradient-to-r from-slate-950 via-rose-950/80 to-slate-950 text-white p-6 relative">
                <button
                  type="button"
                  onClick={() =>
                    setDeleteConfirmModal({
                      isOpen: false,
                      type: null,
                      id: null,
                      title: "",
                      description: "",
                      submitting: false,
                    })
                  }
                  className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition"
                >
                  <X size={18} />
                </button>

                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-2xl bg-gradient-to-tr from-rose-600 to-red-600 flex items-center justify-center text-white shadow-lg shadow-red-500/30">
                    <AlertTriangle size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-white tracking-tight">
                      {deleteConfirmModal.title || "Confirm Deletion"}
                    </h3>
                    <p className="text-xs text-rose-300 mt-0.5">
                      This operational action is permanent and irreversible.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-6 sm:p-7 space-y-4">
                <p className="text-xs text-slate-700 font-medium leading-relaxed">
                  {deleteConfirmModal.description}
                </p>

                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-[11px] text-rose-800 flex items-center gap-2">
                  <AlertTriangle size={15} className="text-rose-600 shrink-0" />
                  <span>All associated request records and service history will be permanently deleted.</span>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteConfirmModal({
                        isOpen: false,
                        type: null,
                        id: null,
                        title: "",
                        description: "",
                        submitting: false,
                      })
                    }
                    className="flex-1 py-3 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deleteConfirmModal.submitting}
                    onClick={handleExecuteDelete}
                    className="flex-1 py-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-700 hover:to-rose-800 text-white font-black text-xs shadow-lg shadow-red-500/25 transition disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <Trash2 size={14} />
                    <span>{deleteConfirmModal.submitting ? "Deleting..." : "Yes, Delete"}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
    </div>
  );
}
