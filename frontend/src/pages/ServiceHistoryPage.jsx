import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  History,
  Search,
  Filter,
  Star,
  Clock,
  MapPin,
  Wrench,
  CheckCircle,
  AlertCircle,
  Phone,
  Eye,
  Calendar,
  MessageSquare,
  X,
  Zap,
  Radio,
  CheckCircle2,
  Flame,
  Wind,
  Tv,
  ArrowRight,
  ShieldCheck,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import api from "../api/axios";

const STATUS_BADGES = {
  pending: "bg-amber-100 text-amber-900 border-amber-300",
  assigned: "bg-blue-100 text-blue-900 border-blue-300",
  accepted: "bg-indigo-100 text-indigo-900 border-indigo-300",
  on_the_way: "bg-purple-100 text-purple-900 border-purple-300",
  in_progress: "bg-cyan-100 text-cyan-900 border-cyan-300",
  completed: "bg-emerald-100 text-emerald-900 border-emerald-300",
  cancelled: "bg-slate-100 text-slate-700 border-slate-300",
  unassigned: "bg-orange-100 text-orange-900 border-orange-300",
};

const SERVICE_LABELS = {
  plumbing: "Plumbing Service",
  electrical: "Electrical Repair",
  ac_repair: "AC & HVAC Repair",
  appliance_repair: "Appliance Repair",
};

const SERVICE_ICONS = {
  plumbing: Flame,
  electrical: Zap,
  ac_repair: Wind,
  appliance_repair: Tv,
};

export default function ServiceHistoryPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [serviceFilter, setServiceFilter] = useState("all");

  // Feedback Modal State
  const [feedbackModal, setFeedbackModal] = useState({
    isOpen: false,
    requestId: null,
    rating: 5,
    feedback: "",
    submitting: false,
    error: "",
  });

  // Delete Record Modal State
  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    requestId: null,
    serviceType: "",
    date: "",
    submitting: false,
    error: "",
  });

  const openDeleteModal = (req) => {
    setDeleteModal({
      isOpen: true,
      requestId: req._id,
      serviceType: req.serviceType || "service",
      date: new Date(req.createdAt).toLocaleDateString(),
      submitting: false,
      error: "",
    });
  };

  const closeDeleteModal = () => {
    setDeleteModal({
      isOpen: false,
      requestId: null,
      serviceType: "",
      date: "",
      submitting: false,
      error: "",
    });
  };

  const handleDeleteSubmit = async () => {
    if (!deleteModal.requestId) return;
    setDeleteModal((prev) => ({ ...prev, submitting: true, error: "" }));
    try {
      await api.delete(`/service-requests/my/${deleteModal.requestId}`);
      setRequests((prev) => prev.filter((r) => r._id !== deleteModal.requestId));
      setNotice("Service record permanently removed from history archive.");
      closeDeleteModal();
    } catch (err) {
      setDeleteModal((prev) => ({
        ...prev,
        submitting: false,
        error: err.response?.data?.message || "Failed to delete record.",
      }));
    }
  };

  const [clearAllModalOpen, setClearAllModalOpen] = useState(false);
  const [clearingLoading, setClearingLoading] = useState(false);

  const handleClearAllHistory = async () => {
    setClearingLoading(true);
    setError("");
    setNotice("");
    try {
      const res = await api.delete("/service-requests/my/clear-history");
      setRequests((prev) => prev.filter((r) => !["completed", "cancelled", "unassigned"].includes(r.status)));
      setNotice(res.data?.message || "Service history archive cleared successfully.");
      setClearAllModalOpen(false);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to clear service history.");
    } finally {
      setClearingLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await api.get("/service-requests/my");
      const list = Array.isArray(res.data.data) ? res.data.data : [];
      setRequests(list);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load service history.");
    } finally {
      setLoading(false);
    }
  };

  const filteredRequests = useMemo(() => {
    return requests.filter((req) => {
      // Search filter
      const matchesSearch =
        !searchQuery ||
        req.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        req.address?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        req.assignedTechnician?.user?.name
          ?.toLowerCase()
          .includes(searchQuery.toLowerCase());

      // Status filter
      let matchesStatus = true;
      if (statusFilter === "completed") {
        matchesStatus = req.status === "completed";
      } else if (statusFilter === "cancelled") {
        matchesStatus = req.status === "cancelled";
      } else if (statusFilter === "active") {
        matchesStatus = ![
          "completed",
          "cancelled",
          "unassigned",
        ].includes(req.status);
      }

      // Service filter
      let matchesService = true;
      if (serviceFilter !== "all") {
        matchesService = req.serviceType === serviceFilter;
      }

      return matchesSearch && matchesStatus && matchesService;
    });
  }, [requests, searchQuery, statusFilter, serviceFilter]);

  const openFeedbackModal = (request) => {
    setFeedbackModal({
      isOpen: true,
      requestId: request._id,
      rating: request.rating || 5,
      feedback: request.feedback || "",
      submitting: false,
      error: "",
    });
  };

  const closeFeedbackModal = () => {
    setFeedbackModal({
      isOpen: false,
      requestId: null,
      rating: 5,
      feedback: "",
      submitting: false,
      error: "",
    });
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    setFeedbackModal((prev) => ({ ...prev, submitting: true, error: "" }));

    try {
      await api.post(`/service-requests/${feedbackModal.requestId}/feedback`, {
        rating: feedbackModal.rating,
        feedback: feedbackModal.feedback,
      });

      // Update state locally
      setRequests((prev) =>
        prev.map((r) =>
          r._id === feedbackModal.requestId
            ? {
                ...r,
                rating: feedbackModal.rating,
                feedback: feedbackModal.feedback,
              }
            : r
        )
      );

      closeFeedbackModal();
    } catch (err) {
      setFeedbackModal((prev) => ({
        ...prev,
        submitting: false,
        error: err.response?.data?.message || "Failed to submit rating.",
      }));
    }
  };

  const completedCount = requests.filter((r) => r.status === "completed").length;
  const activeCount = requests.filter((r) => !["completed", "cancelled"].includes(r.status)).length;

  return (
    <div className="space-y-6">
      {/* 1. Luminous Executive Archive Header */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-sm hover:shadow-md transition-all duration-300 relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500" />

        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2 font-sans">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200/60 shadow-xs font-sans">
              <History size={13} className="text-blue-600" />
              Service Records Archive
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs font-sans">
              {requests.length} Total Requests Logged
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-950 tracking-tight font-sans leading-[1.08]">
            Service History & Invoices
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-xl font-normal font-sans">
            A clear record of your past requests, technician details, and ratings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {requests.some((r) => ["completed", "cancelled"].includes(r.status)) && (
            <button
              type="button"
              onClick={() => setClearAllModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200 hover:border-rose-200 font-semibold text-xs shadow-2xs hover:shadow-xs transition-all duration-200 active:scale-95 cursor-pointer font-sans"
            >
              <Trash2 size={13.5} className="text-slate-400 group-hover:text-rose-600 transition-colors" />
              <span>Clear History</span>
            </button>
          )}

          <Link
            to="/request"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white font-bold text-xs shadow-md shadow-indigo-500/20 hover:shadow-lg transition-all active:scale-95 font-sans cursor-pointer"
          >
            <Zap size={13.5} className="text-amber-300 fill-amber-300" />
            <span>Book Emergency Service</span>
          </Link>
        </div>
      </div>

      {notice && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs sm:text-sm font-semibold flex items-center justify-between shadow-xs font-sans">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
            <span>{notice}</span>
          </div>
          <button onClick={() => setNotice("")} className="text-emerald-700 hover:text-emerald-900 cursor-pointer">
            <X size={16} />
          </button>
        </div>
      )}

      {/* 2. Unified Clickable Metric Ribbon */}
      <div className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs divide-y sm:divide-y-0 sm:divide-x divide-slate-100 grid grid-cols-1 sm:grid-cols-3 overflow-hidden font-sans">
        <button
          type="button"
          onClick={() => setStatusFilter("all")}
          className={`p-4 sm:p-5 flex items-center justify-between text-left transition-all duration-200 cursor-pointer ${
            statusFilter === "all"
              ? "bg-blue-50/60 ring-2 ring-blue-500/20"
              : "hover:bg-slate-50/70"
          }`}
          title="Click to view all records"
        >
          <div>
            <div className="flex items-center gap-1.5">
              <p className="text-xs font-semibold text-slate-500 font-sans">Total Lifetime Calls</p>
              {statusFilter === "all" && (
                <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-md bg-blue-600 text-white font-sans">
                  Filtered
                </span>
              )}
            </div>
            <p className="text-2xl sm:text-3xl font-bold text-slate-900 font-sans mt-0.5 tracking-tight">{requests.length}</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <History size={18} />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("completed")}
          className={`p-4 sm:p-5 flex items-center justify-between text-left transition-all duration-200 cursor-pointer ${
            statusFilter === "completed"
              ? "bg-emerald-50/60 ring-2 ring-emerald-500/20"
              : "hover:bg-slate-50/70"
          }`}
          title="Click to filter completed records"
        >
          <div>
            <div className="flex items-center gap-1.5">
              <p className="text-xs font-semibold text-slate-500 font-sans">Resolved Repairs</p>
              {statusFilter === "completed" && (
                <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-md bg-emerald-600 text-white font-sans">
                  Filtered
                </span>
              )}
            </div>
            <p className="text-2xl sm:text-3xl font-bold text-emerald-600 font-sans mt-0.5 tracking-tight">{completedCount}</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 size={18} />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("active")}
          className={`p-4 sm:p-5 flex items-center justify-between text-left transition-all duration-200 cursor-pointer ${
            statusFilter === "active"
              ? "bg-indigo-50/60 ring-2 ring-indigo-500/20"
              : "hover:bg-slate-50/70"
          }`}
          title="Click to filter active dispatches"
        >
          <div>
            <div className="flex items-center gap-1.5">
              <p className="text-xs font-semibold text-slate-500 font-sans">Active Dispatches</p>
              {statusFilter === "active" && (
                <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-md bg-indigo-600 text-white font-sans">
                  Filtered
                </span>
              )}
            </div>
            <p className="text-2xl sm:text-3xl font-bold text-indigo-600 font-sans mt-0.5 tracking-tight">{activeCount}</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Clock size={18} />
          </div>
        </button>
      </div>

      {/* 3. Master Service History Ledger (Unified Table & List Structure) */}
      <div className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs overflow-hidden">
        {/* Ledger Control Bar: Search & Filters */}
        <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/50 flex flex-col md:flex-row gap-3.5 items-center justify-between">
          {/* Search Input */}
          <div className="relative w-full md:w-80">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              placeholder="Search address, specialist, trade..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium focus:outline-none focus:border-blue-600 focus:ring-3 focus:ring-blue-500/10 transition font-sans placeholder:text-slate-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            {/* Status Filter Tabs */}
            <div className="flex rounded-xl bg-slate-200/70 p-1 text-xs font-medium font-sans">
              {["all", "active", "completed", "cancelled"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg transition capitalize text-xs font-sans ${
                    statusFilter === st
                      ? "bg-white text-slate-900 shadow-2xs font-semibold"
                      : "text-slate-600 hover:text-slate-900 font-medium"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            {/* Trade Filter */}
            <select
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium bg-white text-slate-700 focus:outline-none focus:border-blue-600 shadow-2xs font-sans cursor-pointer"
            >
              <option value="all">All Emergency Trades</option>
              <option value="plumbing">Plumbing</option>
              <option value="electrical">Electrical</option>
              <option value="ac_repair">AC Repair</option>
              <option value="appliance_repair">Appliance Repair</option>
            </select>
          </div>
        </div>

        {/* Ledger Content: Desktop Data Table & Mobile List Rows */}
        {loading ? (
          <div className="p-16 text-center text-slate-400 text-xs font-medium">
            Loading service history records...
          </div>
        ) : error ? (
          <div className="p-4 m-4 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs font-semibold">
            {error}
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="p-12 text-center space-y-2.5">
            <History size={36} className="mx-auto text-slate-300" />
            <h3 className="text-sm font-bold text-slate-900 font-sans">No matching service records found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto font-sans">
              Try adjusting your search terms or filter selections.
            </p>
          </div>
        ) : (
          <div>
            {/* Desktop Table View */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/75 text-[11px] font-semibold text-slate-500 font-sans">
                    <th className="py-3 px-5">Service & Issue</th>
                    <th className="py-3 px-5">Assigned Specialist</th>
                    <th className="py-3 px-5">Status & Priority</th>
                    <th className="py-3 px-5">Date</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-sans">
                  {filteredRequests.map((req) => {
                    const SrvIcon = SERVICE_ICONS[req.serviceType] || Wrench;
                    const isCompleted = req.status === "completed";
                    const canDelete = !["in_progress", "on_the_way"].includes(req.status);

                    return (
                      <tr key={req._id} className="hover:bg-slate-50/60 transition-colors group">
                        {/* 1. Service & Issue */}
                        <td className="py-4 px-5">
                          <div className="flex items-start gap-3">
                            <span className="p-2 rounded-xl bg-blue-50 text-blue-700 shrink-0 mt-0.5">
                              <SrvIcon size={16} />
                            </span>
                            <div className="space-y-0.5">
                              <p className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1 max-w-md">
                                {req.description}
                              </p>
                              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                                <MapPin size={11} className="shrink-0" />
                                <span className="truncate max-w-xs">{req.address}</span>
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* 2. Assigned Specialist */}
                        <td className="py-4 px-5">
                          {req.assignedTechnician?.user ? (
                            <div className="space-y-0.5">
                              <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                                <Wrench size={12} className="text-blue-600 shrink-0" />
                                <span>{req.assignedTechnician.user.name?.replace(/(\s*\([^)]*\))+$/gi, "").trim()}</span>
                              </div>
                              <p className="text-[11px] text-slate-500">
                                {SERVICE_LABELS[req.serviceType] || "Field Specialist"}
                              </p>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 italic font-sans">
                              <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
                              Auto-matching GPS...
                            </span>
                          )}
                        </td>

                        {/* 3. Status & Urgency */}
                        <td className="py-4 px-5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold capitalize ${
                              isCompleted
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200/60"
                                : req.status === "cancelled"
                                ? "bg-rose-50 text-rose-700 border border-rose-200/60"
                                : "bg-blue-50 text-blue-700 border border-blue-200/60"
                            }`}>
                              {req.status === "assigned" || req.status === "accepted" ? "Accepted" : req.status?.replaceAll("_", " ")}
                            </span>
                            <span className="px-2 py-0.5 rounded-lg text-[11px] font-medium capitalize bg-slate-100 text-slate-600 border border-slate-200/60">
                              {req.urgency}
                            </span>
                          </div>
                        </td>

                        {/* 4. Date & Rating */}
                        <td className="py-4 px-5 text-slate-500 whitespace-nowrap">
                          <div className="space-y-0.5">
                            <p className="font-medium text-slate-700">
                              {new Date(req.createdAt).toLocaleDateString([], {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })}
                            </p>
                            {req.rating && (
                              <p className="flex items-center gap-1 text-[11px] text-amber-600 font-semibold">
                                <Star size={11} className="fill-amber-400" />
                                <span>{req.rating} / 5</span>
                              </p>
                            )}
                          </div>
                        </td>

                        {/* 5. Actions */}
                        <td className="py-4 px-5 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {isCompleted && !req.rating && (
                              <button
                                type="button"
                                onClick={() => openFeedbackModal(req)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold transition cursor-pointer font-sans"
                                title="Rate Specialist"
                              >
                                <Star size={12} className="text-amber-500 fill-amber-400" />
                                <span>Rate</span>
                              </button>
                            )}

                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => openDeleteModal(req)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-rose-200 bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-700 text-xs font-semibold transition cursor-pointer font-sans"
                                title="Delete record"
                              >
                                <Trash2 size={12} />
                                <span>Delete</span>
                              </button>
                            )}

                            <Link
                              to={`/request/${req._id}`}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition font-sans"
                            >
                              <span>Details</span>
                              <ArrowRight size={12} />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile / Tablet Connected Row View (Inside the same container, not separate cards) */}
            <div className="lg:hidden divide-y divide-slate-100">
              {filteredRequests.map((req) => {
                const SrvIcon = SERVICE_ICONS[req.serviceType] || Wrench;
                const isCompleted = req.status === "completed";
                const canDelete = !["in_progress", "on_the_way"].includes(req.status);

                return (
                  <div key={req._id} className="p-4 space-y-3 hover:bg-slate-50/50 transition-colors">
                    {/* Header: Service, Status, Urgency, Date */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="p-1.5 rounded-lg bg-blue-50 text-blue-700">
                          <SrvIcon size={14} />
                        </span>
                        <span className="text-xs font-semibold text-slate-900">
                          {SERVICE_LABELS[req.serviceType] || req.serviceType}
                        </span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold capitalize ${
                          isCompleted
                            ? "bg-emerald-50 text-emerald-700"
                            : req.status === "cancelled"
                            ? "bg-rose-50 text-rose-700"
                            : "bg-blue-50 text-blue-700"
                        }`}>
                          {req.status === "assigned" || req.status === "accepted" ? "Accepted" : req.status?.replaceAll("_", " ")}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400 font-sans">
                        {new Date(req.createdAt).toLocaleDateString([], { month: "short", day: "numeric" })}
                      </span>
                    </div>

                    {/* Description */}
                    <p className="text-xs font-medium text-slate-800 line-clamp-2">
                      {req.description}
                    </p>

                    {/* Details row: Address & Specialist */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1">
                      <span className="flex items-center gap-1 truncate max-w-xs">
                        <MapPin size={11} className="text-slate-400 shrink-0" />
                        {req.address}
                      </span>
                      {req.assignedTechnician?.user && (
                        <span className="font-semibold text-slate-700 flex items-center gap-1">
                          <Wrench size={11} className="text-blue-600" />
                          {req.assignedTechnician.user.name?.replace(/(\s*\([^)]*\))+$/gi, "").trim()}
                        </span>
                      )}
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                      {isCompleted && !req.rating && (
                        <button
                          type="button"
                          onClick={() => openFeedbackModal(req)}
                          className="px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 text-xs font-semibold"
                        >
                          Rate
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => openDeleteModal(req)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 text-xs font-semibold"
                        >
                          Delete
                        </button>
                      )}
                      <Link
                        to={`/request/${req._id}`}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <span>Details</span>
                        <ArrowRight size={12} />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 5. Rating & Feedback Modal */}
      {feedbackModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 shadow-2xl max-w-md w-full space-y-5 animate-scaleIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 font-sans">
              <h3 className="text-base font-bold text-slate-900 font-sans">
                Rate Field Specialist & Service
              </h3>
              <button
                type="button"
                onClick={closeFeedbackModal}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            {feedbackModal.error && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-semibold font-sans">
                {feedbackModal.error}
              </div>
            )}

            <form onSubmit={handleFeedbackSubmit} className="space-y-4 font-sans">
              {/* Star Rating Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2 font-sans">
                  Quality & Service Rating
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() =>
                        setFeedbackModal((prev) => ({ ...prev, rating: star }))
                      }
                      className="p-1 hover:scale-110 transition-transform"
                    >
                      <Star
                        size={28}
                        className={
                          star <= feedbackModal.rating
                            ? "text-amber-400 fill-amber-400"
                            : "text-slate-200"
                        }
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Review Text */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 font-sans">
                  Resolution Feedback
                </label>
                <textarea
                  rows={3}
                  value={feedbackModal.feedback}
                  onChange={(e) =>
                    setFeedbackModal((prev) => ({
                      ...prev,
                      feedback: e.target.value,
                    }))
                  }
                  placeholder="Share details regarding timeliness, workmanship, and technician professionalism..."
                  className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-300 text-xs font-semibold focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition resize-none"
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={feedbackModal.submitting}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold text-xs shadow-md shadow-indigo-500/20 transition disabled:opacity-50 font-sans cursor-pointer"
              >
                {feedbackModal.submitting ? "Submitting Rating..." : "Submit Review"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 6. Delete Service History Record Modal */}
      {deleteModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[28px] border border-slate-200 shadow-2xl max-w-md w-full p-6 sm:p-7 space-y-5 relative overflow-hidden animate-in fade-in zoom-in-95 duration-200 font-sans">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center shrink-0">
                  <Trash2 size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 font-sans">
                    Delete Service Record?
                  </h3>
                  <p className="text-xs text-slate-400 font-medium font-sans">
                    Permanent removal from your archive
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={deleteModal.submitting}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {deleteModal.error && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-semibold">
                {deleteModal.error}
              </div>
            )}

            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              Are you sure you want to permanently delete this{" "}
              <strong className="text-slate-900 font-semibold capitalize">
                {SERVICE_LABELS[deleteModal.serviceType] || deleteModal.serviceType}
              </strong>{" "}
              record ({deleteModal.date})? This action cannot be undone.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={deleteModal.submitting}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer font-sans"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteSubmit}
                disabled={deleteModal.submitting}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-md shadow-red-500/20 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 font-sans"
              >
                <Trash2 size={13} />
                <span>{deleteModal.submitting ? "Deleting..." : "Delete Record"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. Clear All Service History Confirmation Modal */}
      {clearAllModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[28px] border border-slate-200 shadow-2xl max-w-md w-full p-6 sm:p-7 space-y-5 relative overflow-hidden animate-in fade-in zoom-in-95 duration-200 font-sans">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center shrink-0">
                  <Trash2 size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 font-sans">
                    Clear Entire Service History?
                  </h3>
                  <p className="text-xs text-slate-400 font-medium font-sans">
                    Permanent batch deletion of all past records
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setClearAllModalOpen(false)}
                disabled={clearingLoading}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              Are you sure you want to permanently delete all completed and cancelled service records from your history archive? This action cannot be undone.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setClearAllModalOpen(false)}
                disabled={clearingLoading}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer font-sans"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleClearAllHistory}
                disabled={clearingLoading}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-md shadow-red-500/20 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 font-sans"
              >
                <Trash2 size={13} />
                <span>{clearingLoading ? "Clearing..." : "Yes, Clear History"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
