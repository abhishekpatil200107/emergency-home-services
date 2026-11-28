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
      <div className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-7 shadow-sm hover:shadow-md transition-all duration-300 relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500" />

        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black tracking-wider uppercase bg-blue-50 text-blue-700 border border-blue-200/60 shadow-xs font-mono">
              <History size={13} className="text-blue-600" />
              Service Records Archive
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs">
              {requests.length} Total Requests Logged
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-950 tracking-tight font-display leading-[1.08]">
            Emergency Service History & Invoices
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-xl font-medium">
            A clear chronological record of dispatches, specialist dossiers, and verified ratings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {requests.some((r) => ["completed", "cancelled"].includes(r.status)) && (
            <button
              type="button"
              onClick={() => setClearAllModalOpen(true)}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-rose-500/25 hover:shadow-xl hover:shadow-rose-500/35 transition-all duration-200 hover:scale-[1.02] active:scale-95 cursor-pointer"
            >
              <Trash2 size={14} className="stroke-[2.5]" />
              <span>Clear Service History</span>
            </button>
          )}

          <Link
            to="/request"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 hover:from-blue-700 hover:via-indigo-700 hover:to-cyan-600 text-white font-black text-xs uppercase tracking-wider shadow-xl shadow-blue-500/25 hover:shadow-2xl hover:shadow-blue-500/40 hover:scale-[1.02] active:scale-95 transition-all duration-200 shrink-0 cursor-pointer"
          >
            <Zap size={14} className="text-amber-300 fill-amber-300" />
            <span>RAISE NEW SOS</span>
          </Link>
        </div>
      </div>

      {notice && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs sm:text-sm font-bold flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
            <span>{notice}</span>
          </div>
          <button onClick={() => setNotice("")} className="text-emerald-700 hover:text-emerald-900 cursor-pointer">
            <X size={16} />
          </button>
        </div>
      )}

      {/* 2. Three Metric Quick-Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="p-6 sm:p-7 rounded-3xl bg-white border border-slate-200/90 shadow-sm hover:shadow-md transition-all duration-300 relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 to-cyan-500" />
          <p className="text-[10px] font-mono font-black uppercase tracking-wider text-slate-400">TOTAL LIFETIME CALLS</p>
          <p className="text-3xl sm:text-4xl font-black text-slate-950 font-display mt-1.5 tracking-tight">{requests.length}</p>
        </div>

        <div className="p-6 sm:p-7 rounded-3xl bg-white border border-slate-200/90 shadow-sm hover:shadow-md transition-all duration-300 relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
          <p className="text-[10px] font-mono font-black uppercase tracking-wider text-slate-400">RESOLVED REPAIRS</p>
          <p className="text-3xl sm:text-4xl font-black text-emerald-600 font-display mt-1.5 tracking-tight">{completedCount}</p>
        </div>

        <div className="p-6 sm:p-7 rounded-3xl bg-white border border-slate-200/90 shadow-sm hover:shadow-md transition-all duration-300 relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-600 to-purple-600" />
          <p className="text-[10px] font-mono font-black uppercase tracking-wider text-slate-400">ACTIVE RADAR DISPATCHES</p>
          <p className="text-3xl sm:text-4xl font-black text-indigo-600 font-display mt-1.5 tracking-tight">{activeCount}</p>
        </div>
      </div>

      {/* 3. Filters & Search Control Desk */}
      <div className="rounded-3xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            placeholder="Search address, specialist, trade..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50/70 border border-slate-300 text-xs font-semibold focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          {/* Status Filter Tabs */}
          <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-bold border border-slate-200/70">
            {["all", "active", "completed", "cancelled"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg transition capitalize text-xs ${
                  statusFilter === st
                    ? "bg-white text-slate-900 shadow-2xs font-black"
                    : "text-slate-600 hover:text-slate-950 font-semibold"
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
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white text-slate-700 focus:outline-none focus:border-blue-600 shadow-2xs"
          >
            <option value="all">All Emergency Trades</option>
            <option value="plumbing">Plumbing</option>
            <option value="electrical">Electrical</option>
            <option value="ac_repair">AC Repair</option>
            <option value="appliance_repair">Appliance Repair</option>
          </select>
        </div>
      </div>

      {/* 4. Requests Ledger Cards */}
      {loading ? (
        <div className="p-16 text-center text-slate-400 text-xs font-bold">
          Loading historical service records...
        </div>
      ) : error ? (
        <div className="p-4 bg-red-50 border border-red-200 text-red-800 rounded-2xl text-xs font-bold">
          {error}
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="rounded-3xl bg-white border border-slate-200 p-12 text-center shadow-sm space-y-3">
          <History size={40} className="mx-auto text-slate-300" />
          <h3 className="text-base font-black text-slate-900 font-display">No matching service records</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try adjusting your search terms or filter selections.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRequests.map((req) => {
            const statusClass =
              STATUS_BADGES[req.status] || "bg-slate-100 text-slate-800 border-slate-300";
            const SrvIcon = SERVICE_ICONS[req.serviceType] || Wrench;

            return (
              <div
                key={req._id}
                className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-7 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between group space-y-4 relative overflow-hidden"
              >
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 opacity-60 group-hover:opacity-100 transition-opacity" />

                {/* Top Row: Category, Status, Urgency & Date */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-black uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200/60 shadow-2xs">
                      <SrvIcon size={12} className="stroke-[2.5]" />
                      {SERVICE_LABELS[req.serviceType] || req.serviceType}
                    </span>
                    <span className="text-[10px] font-mono font-black uppercase px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/60 shadow-2xs">
                      {req.status === "assigned" || req.status === "accepted" ? "ACCEPTED" : req.status?.replaceAll("_", " ").toUpperCase()}
                    </span>
                    <span className="text-[10px] font-mono font-black uppercase px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200/60 shadow-2xs">
                      {req.urgency?.toUpperCase()}
                    </span>
                  </div>

                  <span className="text-xs text-slate-400 font-mono font-medium flex items-center gap-1.5">
                    <Calendar size={13} className="text-slate-400" />
                    {new Date(req.createdAt).toLocaleDateString([], {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>

                {/* Middle Row: Title & View Dossier Button */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h3 className="text-base sm:text-lg font-black text-slate-950 font-display tracking-tight group-hover:text-blue-600 transition-colors">
                    {req.description}
                  </h3>

                  <div className="flex items-center gap-2.5 shrink-0">
                    {req.status === "completed" && !req.rating && (
                      <button
                        type="button"
                        onClick={() => openFeedbackModal(req)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-black tracking-wider uppercase transition shadow-2xs hover:scale-105 active:scale-95 cursor-pointer"
                      >
                        <Star size={13} className="text-amber-500 fill-amber-400" />
                        <span>Rate Specialist</span>
                      </button>
                    )}

                    {!["in_progress", "on_the_way"].includes(req.status) && (
                      <button
                        type="button"
                        onClick={() => openDeleteModal(req)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 hover:border-rose-600 font-black text-xs tracking-wider uppercase shadow-xs hover:shadow-md hover:shadow-rose-500/25 transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer group"
                        title="Permanently delete service record"
                      >
                        <Trash2 size={13} className="text-rose-600 group-hover:text-white transition-colors" />
                        <span>Delete Record</span>
                      </button>
                    )}

                    <Link
                      to={`/request/${req._id}`}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 font-extrabold text-xs tracking-wider uppercase shadow-xs hover:shadow-md hover:scale-105 active:scale-95 transition-all duration-200"
                    >
                      <span>View Dossier</span>
                      <ArrowRight size={13} className="stroke-[2.5]" />
                    </Link>
                  </div>
                </div>

                {/* Bottom Row: Destination & Specialist Info */}
                <div className="flex flex-wrap items-center gap-y-1 gap-x-5 text-xs text-slate-500 pt-1 border-t border-slate-100">
                  <span className="flex items-center gap-1.5 font-medium truncate max-w-sm">
                    <MapPin size={13} className="text-slate-400 shrink-0" />
                    {req.address}
                  </span>

                  {req.assignedTechnician?.user ? (
                    <span className="flex items-center gap-1.5 font-bold text-slate-800">
                      <Wrench size={13} className="text-blue-600 shrink-0" />
                      {(() => {
                        const raw = req.assignedTechnician.user.name || "";
                        const clean = raw.replace(/(\s*\([^)]*\))+$/gi, "").trim();
                        const trade = SERVICE_LABELS[req.serviceType] || "Specialist";
                        return `${clean} (${trade} Specialist)`;
                      })()}
                    </span>
                  ) : (
                    <span className="text-slate-400 italic">Matching GPS...</span>
                  )}

                  {req.rating && (
                    <span className="flex items-center gap-1 text-amber-500 font-bold ml-auto">
                      <Star size={13} className="fill-amber-400" />
                      {req.rating} / 5
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 5. Rating & Feedback Modal */}
      {feedbackModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-2xl max-w-md w-full space-y-5 animate-scaleIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-950 font-display">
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
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-semibold">
                {feedbackModal.error}
              </div>
            )}

            <form onSubmit={handleFeedbackSubmit} className="space-y-4">
              {/* Star Rating Selector */}
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-500 mb-2">
                  Quality & SLA Rating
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
                <label className="block text-[11px] font-black uppercase text-slate-500 mb-1.5">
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
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-indigo-500/25 transition disabled:opacity-50"
              >
                {feedbackModal.submitting ? "Submitting Rating..." : "Submit Verified Review"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 6. Delete Service History Record Modal */}
      {deleteModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[28px] border border-slate-200 shadow-2xl max-w-md w-full p-6 sm:p-7 space-y-5 relative overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center shrink-0">
                  <Trash2 size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-950 font-display">
                    Delete Service History?
                  </h3>
                  <p className="text-xs text-slate-400 font-medium">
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
              <strong className="text-slate-900 font-extrabold capitalize">
                {SERVICE_LABELS[deleteModal.serviceType] || deleteModal.serviceType}
              </strong>{" "}
              record ({deleteModal.date})? This action cannot be undone.
            </p>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={deleteModal.submitting}
                className="px-6 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black uppercase tracking-wider transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteSubmit}
                disabled={deleteModal.submitting}
                className="px-6 py-2.5 rounded-full bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-700 hover:to-red-700 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-rose-500/30 hover:scale-105 active:scale-95 transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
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
          <div className="bg-white rounded-[28px] border border-slate-200 shadow-2xl max-w-md w-full p-6 sm:p-7 space-y-5 relative overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center shrink-0">
                  <Trash2 size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-950 font-display">
                    Clear Entire Service History?
                  </h3>
                  <p className="text-xs text-slate-400 font-medium">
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

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setClearAllModalOpen(false)}
                disabled={clearingLoading}
                className="px-6 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black uppercase tracking-wider transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleClearAllHistory}
                disabled={clearingLoading}
                className="px-6 py-2.5 rounded-full bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-700 hover:to-red-700 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-rose-500/30 hover:scale-105 active:scale-95 transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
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
