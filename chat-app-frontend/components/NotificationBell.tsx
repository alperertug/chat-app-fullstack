"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiBell } from "react-icons/fi";
import { AiOutlineCheck, AiOutlineClose } from "react-icons/ai";
import {
  getFriendNotifications,
  handleAccept,
  handleReject,
} from "../utils/api";
import { Notification } from "../types/notification";
import { Friendship } from "../types/friendship";
import socket from "../utils/socket";
import Button3D from "./Button3D";

const NotificationBell = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [status, setStatus] = useState<{
    [key: string]: "accepted" | "rejected" | "pending";
  }>({});
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const notifications = await getFriendNotifications();
        setNotifications(notifications);

        const initialStatus: {
          [key: string]: "accepted" | "rejected" | "pending";
        } = {};
        notifications.forEach((notification) => {
          initialStatus[notification.friendshipId] = "pending";
        });
        setStatus(initialStatus);
      } catch (error) {
        console.error("Error fetching notifications:", error);
      }
    };

    fetchNotifications();

    const handleRequestNotification = (model: Friendship) => {
      if (model.receiver) {
        fetchNotifications();
      }
    };

    const handleCancelRequestNotification = (model: Friendship) => {
      if (model.receiver) {
        fetchNotifications();
      }
    };

    socket.on("receiveRequestNotification", handleRequestNotification);
    socket.on("receiveCancelRequestNotification", handleCancelRequestNotification);

    return () => {
      socket.off("receiveRequestNotification", handleRequestNotification);
      socket.off("receiveCancelRequestNotification", handleCancelRequestNotification);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
        setNotifications((prev) =>
          prev.filter((n) => status[n.friendshipId] === "pending")
        );
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isDropdownOpen, status]);

  const toggleDropdown = () => {
    if (isDropdownOpen) {
      setNotifications((prev) =>
        prev.filter((n) => status[n.friendshipId] === "pending")
      );
    }
    setIsDropdownOpen(!isDropdownOpen);
  };

  const handleAcceptClick = async (friendshipId: string) => {
    try {
      await handleAccept(friendshipId);
      setStatus((prev) => ({ ...prev, [friendshipId]: "accepted" }));
    } catch (error) {
      console.error("Error accepting friend request:", error);
    }
  };

  const handleRejectClick = async (friendshipId: string) => {
    try {
      await handleReject(friendshipId);
      setStatus((prev) => ({ ...prev, [friendshipId]: "rejected" }));
    } catch (error) {
      console.error("Error rejecting friend request:", error);
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={toggleDropdown}
        className="relative p-3 bg-gradient-to-br from-orange-500 to-orange-600 text-white rounded-xl shadow-lg shadow-orange-500/50 hover:shadow-orange-500/70 transition-all"
      >
        <FiBell className="w-5 h-5" />
        {notifications.length > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute -top-1 -right-1 w-6 h-6 text-xs font-bold text-white bg-red-500 rounded-full flex items-center justify-center border-2 border-gray-900 shadow-lg"
          >
            {notifications.length}
          </motion.span>
        )}
      </motion.button>

      <AnimatePresence>
        {isDropdownOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            className="absolute right-0 mt-2 bg-gradient-to-br from-gray-800 to-gray-900 border-2 border-orange-500/30 rounded-xl shadow-2xl overflow-hidden z-50 w-96 max-h-96 overflow-y-auto backdrop-blur-sm"
          >
            <div className="p-2">
              {notifications.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <p className="text-gray-400 text-sm">Hiç yeni bildirim yok.</p>
                </div>
              ) : (
                notifications.map((notification, idx) => (
                  <motion.div
                    key={notification.friendshipId}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="p-4 hover:bg-gray-700/50 rounded-lg transition-colors mb-2 border border-gray-700/50"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center font-bold text-white shadow-lg">
                        {notification.username[0].toUpperCase()}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-white">
                          {notification.username}
                        </p>
                        <p className="text-xs text-gray-400">
                          Arkadaşlık isteği gönderdi.
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {status[notification.friendshipId] === "pending" ? (
                          <>
                            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                              <Button3D
                                onClick={() => handleAcceptClick(notification.friendshipId)}
                                variant="primary"
                                className="px-3 py-2 text-sm"
                              >
                                <AiOutlineCheck className="w-4 h-4" />
                              </Button3D>
                            </motion.div>
                            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                              <Button3D
                                onClick={() => handleRejectClick(notification.friendshipId)}
                                variant="danger"
                                className="px-3 py-2 text-sm"
                              >
                                <AiOutlineClose className="w-4 h-4" />
                              </Button3D>
                            </motion.div>
                          </>
                        ) : status[notification.friendshipId] === "accepted" ? (
                          <div className="text-green-400 flex items-center gap-2 px-3 py-2 bg-green-500/20 rounded-lg border border-green-500/30">
                            <AiOutlineCheck className="w-5 h-5" />
                            <span className="text-sm">Onaylandı</span>
                          </div>
                        ) : (
                          <div className="text-red-400 flex items-center gap-2 px-3 py-2 bg-red-500/20 rounded-lg border border-red-500/30">
                            <AiOutlineClose className="w-5 h-5" />
                            <span className="text-sm">Reddedildi</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default NotificationBell;
