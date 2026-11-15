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
} from "lucide-react";
import Navbar from "../components/Navbar";
import api from "../api/axios";

const STATUS_BADGES = {
  pending: "bg-amber-100 text-amber-800 border-amber-200",
  assigned: "bg-blue-100 text-blue-800 border-blue-200",
  accepted: "bg-indigo-100 text-indigo-800 border-indigo-200",
  on_the_way: "bg-purple-100 text-purple-800 border-purple-200",
  in_progress: "bg-violet-100 text-violet-800 border-violet-200",
  completed: "bg-emerald-100 text-emerald-800 border-emerald-200",
  cancelled: "bg-slate-100 text-slate-700 border-slate-200",
  unassigned: "bg-orange-100 text-orange-800 border-orange-200",
};

const SERVICE_LABELS = {
  plumbing: "Plumbing Service",
  electrical: "Electrical Repair",
  ac_repair: "AC & HVAC Repair",
  appliance_repair: "Appliance Repair",
};

export default function ServiceHistoryPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
      const matchesService =
        serviceFilter === "all" || req.serviceType === serviceFilter;

      return matchesSearch && matchesStatus && matchesService;
    });
  }, [requests, searchQuery, statusFilter, serviceFilter]);

  const handleOpenFeedback = (req) => {
    setFeedbackModal({
      isOpen: true,
      requestId: req._id,
      rating: req.rating || 5,
      feedback: req.feedback || "",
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

      setFeedbackModal({
        isOpen: false,
        requestId: null,
        rating: 5,
        feedback: "",
        submitting: false,
        error: "",
      });
    } catch (err) {
      setFeedbackModal((prev) => ({
        ...prev,
        submitting: false,
        error: err.response?.data?.message || "Failed to submit rating.",
      }));
    }
  };

  return (
    <div className="min-h-screen bg-mesh flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 sm:px-6">
        {/* Executive Header Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 border border-slate-800 text-white p-7 sm:p-8 mb-8 shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">
                Service Records Archive
              </span>
              <span className="text-xs text-slate-400 font-semibold">• {requests.length} Requests Logged</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2.5">
              <History size={26} className="text-blue-400" />
              Service History & Records
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
              Complete chronological audit trail of emergency dispatches, specialist routing, and customer ratings.
            </p>
          </div>

          <Link
            to="/request"
            className="relative z-10 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-500 hover:to-indigo-600 text-white font-extrabold text-xs uppercase tracking-wider shadow-xl shadow-blue-500/30 transition shrink-0 flex items-center gap-2"
          >
            <Zap size={14} className="text-amber-300 fill-amber-300" />
            <span>Raise Emergency Call</span>
          </Link>
        </div>

        {/* Filters Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-6 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
          {/* Search Input */}
          <div className="relative w-full md:w-80">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              placeholder="Search description, address, tech..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            {/* Status Tabs */}
            <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setStatusFilter("all")}
                className={`px-3 py-1.5 rounded-lg transition ${
                  statusFilter === "all"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                All ({requests.length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("active")}
                className={`px-3 py-1.5 rounded-lg transition ${
                  statusFilter === "active"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Active
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("completed")}
                className={`px-3 py-1.5 rounded-lg transition ${
                  statusFilter === "completed"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Completed
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("cancelled")}
                className={`px-3 py-1.5 rounded-lg transition ${
                  statusFilter === "cancelled"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Cancelled
              </button>
            </div>

            {/* Service Category Dropdown */}
            <select
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white text-slate-700"
            >
              <option value="all">All Services</option>
              <option value="plumbing">Plumbing</option>
              <option value="electrical">Electrical</option>
              <option value="ac_repair">AC Repair</option>
              <option value="appliance_repair">Appliance Repair</option>
            </select>
          </div>
        </div>

        {/* List of Requests */}
        {loading ? (
          <div className="text-center py-16">
            <p className="text-slate-500 font-semibold animate-pulse">
              Loading your service history...
            </p>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-2xl text-center">
            {error}
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
            <History size={40} className="mx-auto text-slate-300 mb-3" />
            <h3 className="text-base font-bold text-slate-800">
              No matching service records found
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              You do not have any requests matching the selected filters.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredRequests.map((req) => {
              const statusClass =
                STATUS_BADGES[req.status] ||
                "bg-slate-100 text-slate-800 border-slate-200";

              return (
                <div
                  key={req._id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition flex flex-col md:flex-row gap-5 items-start justify-between"
                >
                  <div className="flex-1 space-y-2.5">
                    {/* Header Chips */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-blue-600 text-white tracking-wide shadow-2xs">
                        {SERVICE_LABELS[req.serviceType] || req.serviceType}
                      </span>
                      <span
                        className={`text-xs font-bold uppercase px-2.5 py-0.5 rounded-full border ${statusClass}`}
                      >
                        {req.status?.replaceAll("_", " ")}
                      </span>
                      <span
                        className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded ${
                          req.urgency === "emergency"
                            ? "bg-amber-100 text-amber-800 border border-amber-200"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {req.urgency}
                      </span>
                      <span className="text-xs text-slate-400 flex items-center gap-1 ml-auto">
                        <Calendar size={13} />
                        {new Date(req.createdAt).toLocaleDateString()} at{" "}
                        {new Date(req.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>

                    {/* Description */}
                    <p className="text-sm font-semibold text-slate-900 leading-snug">
                      {req.description}
                    </p>

                    {/* Address & Technician info */}
                    <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-slate-600">
                      <span className="flex items-center gap-1 text-slate-500">
                        <MapPin size={14} className="shrink-0 text-slate-400" />
                        {req.address}
                      </span>

                      {req.assignedTechnician?.user && (
                        <span className="flex items-center gap-1 font-medium text-slate-800">
                          <Wrench size={14} className="shrink-0 text-blue-600" />
                          Tech: {req.assignedTechnician.user.name}
                          {req.assignedTechnician.user.phone && (
                            <span className="text-slate-400 ml-1">
                              ({req.assignedTechnician.user.phone})
                            </span>
                          )}
                        </span>
                      )}
                    </div>

                    {/* Duration / Metrics pills if completed */}
                    {req.status === "completed" && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {req.responseDurationSeconds && (
                          <span className="text-[11px] bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-md font-medium">
                            Dispatched in {req.responseDurationSeconds}s
                          </span>
                        )}
                        {req.completionDurationMinutes && (
                          <span className="text-[11px] bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-md font-medium">
                            Resolved in ~{req.completionDurationMinutes} mins
                          </span>
                        )}
                        {req.rating && (
                          <span className="text-[11px] bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-0.5 rounded-md font-bold flex items-center gap-1">
                            <Star size={12} className="fill-amber-500 text-amber-500" />
                            {req.rating} Stars
                            {req.feedback && ` — "${req.feedback}"`}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex sm:flex-col gap-2 shrink-0 w-full sm:w-auto justify-end border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
                    <Link
                      to={`/request/${req._id}`}
                      className="flex-1 sm:flex-initial px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition flex items-center justify-center gap-1.5"
                    >
                      <Eye size={14} /> View Live Tracking
                    </Link>

                    {req.status === "completed" && !req.rating && (
                      <button
                        type="button"
                        onClick={() => handleOpenFeedback(req)}
                        className="flex-1 sm:flex-initial px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-sm transition flex items-center justify-center gap-1.5"
                      >
                        <Star size={14} /> Rate Service
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Feedback / Rating Modal */}
        {feedbackModal.isOpen && (
          <div className="fixed inset-0 z-[99999] bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
            <div className="relative z-[100000] bg-white rounded-3xl border border-slate-200/90 max-w-md w-full p-6 sm:p-8 shadow-2xl my-auto max-h-[92vh] overflow-y-auto">
              <button
                type="button"
                onClick={() =>
                  setFeedbackModal({ ...feedbackModal, isOpen: false })
                }
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
              >
                <X size={20} />
              </button>

              <h3 className="text-lg font-bold text-slate-900 mb-1 flex items-center gap-2">
                <Star size={20} className="text-amber-500 fill-amber-500" />
                Rate Your Emergency Service
              </h3>
              <p className="text-xs text-slate-500 mb-5">
                Your rating helps maintain high service standards and rewards prompt technicians.
              </p>

              {feedbackModal.error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl">
                  {feedbackModal.error}
                </div>
              )}

              <form onSubmit={handleFeedbackSubmit} className="space-y-4">
                {/* 5 Star Selection */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2 uppercase">
                    Service Experience Rating
                  </label>
                  <div className="flex items-center gap-3">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() =>
                          setFeedbackModal({ ...feedbackModal, rating: star })
                        }
                        className="p-1 transition transform hover:scale-110"
                      >
                        <Star
                          size={32}
                          className={
                            star <= feedbackModal.rating
                              ? "text-amber-500 fill-amber-500"
                              : "text-slate-300"
                          }
                        />
                      </button>
                    ))}
                    <span className="text-sm font-bold text-slate-800 ml-2">
                      {feedbackModal.rating} of 5 Stars
                    </span>
                  </div>
                </div>

                {/* Feedback Comment */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 uppercase">
                    Comments / Feedback (Optional)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="How quickly did the technician arrive? Was the issue resolved?"
                    value={feedbackModal.feedback}
                    onChange={(e) =>
                      setFeedbackModal({
                        ...feedbackModal,
                        feedback: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      setFeedbackModal({ ...feedbackModal, isOpen: false })
                    }
                    className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={feedbackModal.submitting}
                    className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-md shadow-amber-500/20 disabled:opacity-50"
                  >
                    {feedbackModal.submitting ? "Submitting..." : "Submit Review"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
