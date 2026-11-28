import mongoose from "mongoose";
import Notification from "../models/Notification.js";

// Helper to create & broadcast a notification via Socket.IO
export const createNotification = async ({
  recipient,
  title,
  desc,
  type = "dispatch",
  link = null,
  io = null,
}) => {
  try {
    if (!recipient) return null;
    const notif = await Notification.create({
      recipient,
      title,
      desc,
      type,
      link,
    });

    if (io) {
      io.to(`user:${recipient.toString()}`).emit("notification:new", notif);
    }
    return notif;
  } catch (err) {
    console.error("Failed to create notification:", err.message);
    return null;
  }
};

// GET /api/notifications - Get all notifications for logged-in user (ONLY service accepted notifications)
export const getNotifications = async (req, res) => {
  try {
    const userId = req.user._id;

    // Purge any legacy non-service-accepted notifications
    await Notification.deleteMany({
      recipient: userId,
      title: { $ne: "Service Request Accepted" },
    });

    const list = await Notification.find({
      recipient: userId,
      title: "Service Request Accepted",
    })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    // Format for frontend
    const formatted = list.map((n) => ({
      id: n._id.toString(),
      _id: n._id.toString(),
      title: n.title,
      desc: n.desc,
      type: n.type,
      link: n.link,
      read: n.read,
      createdAt: n.createdAt,
      time: formatRelativeTime(n.createdAt),
    }));

    return res.status(200).json({
      success: true,
      data: formatted,
    });
  } catch (err) {
    console.error("Get notifications error:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve notifications.",
    });
  }
};

// PATCH /api/notifications/:id/read - Mark single notification as read
export const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid notification ID." });
    }

    const notif = await Notification.findOneAndUpdate(
      { _id: id, recipient: req.user._id },
      { $set: { read: true } },
      { new: true }
    );

    if (!notif) {
      return res.status(404).json({ success: false, message: "Notification not found." });
    }

    return res.status(200).json({
      success: true,
      message: "Notification marked as read.",
      data: notif,
    });
  } catch (err) {
    console.error("Mark notification read error:", err);
    return res.status(500).json({ success: false, message: "Unable to update notification." });
  }
};

// PATCH /api/notifications/read-all - Mark all notifications as read
export const markAllAsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, read: false },
      { $set: { read: true } }
    );

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read.",
    });
  } catch (err) {
    console.error("Mark all read error:", err);
    return res.status(500).json({ success: false, message: "Unable to update notifications." });
  }
};

// DELETE /api/notifications/:id - Delete single notification
export const deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid notification ID." });
    }

    const result = await Notification.deleteOne({ _id: id, recipient: req.user._id });
    if (result.deletedCount === 0) {
      return res.status(404).json({ success: false, message: "Notification not found." });
    }

    return res.status(200).json({
      success: true,
      message: "Notification removed.",
      deletedId: id,
    });
  } catch (err) {
    console.error("Delete notification error:", err);
    return res.status(500).json({ success: false, message: "Unable to delete notification." });
  }
};

// DELETE /api/notifications/clear-all - Clear all notifications
export const clearAllNotifications = async (req, res) => {
  try {
    await Notification.deleteMany({ recipient: req.user._id });
    return res.status(200).json({
      success: true,
      message: "All notifications cleared.",
    });
  } catch (err) {
    console.error("Clear notifications error:", err);
    return res.status(500).json({ success: false, message: "Unable to clear notifications." });
  }
};

// Helper relative time formatter
function formatRelativeTime(date) {
  const diffSec = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}
