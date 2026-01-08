"use client";

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiMessageSquare, FiX } from "react-icons/fi";

interface NotificationToastProps {
  notification: {
    id: string;
    senderUsername: string;
    content: string;
    timestamp: Date;
  } | null;
  onClose: () => void;
}

const NotificationToast: React.FC<NotificationToastProps> = ({
  notification,
  onClose,
}) => {
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        onClose();
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [notification, onClose]);

  if (!notification) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -50, x: 100 }}
        animate={{ opacity: 1, y: 0, x: 0 }}
        exit={{ opacity: 0, y: -50, x: 100 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="fixed top-4 right-4 z-50 max-w-sm w-full"
      >
        <div className="bg-gradient-to-r from-gray-800 via-gray-800 to-gray-900 border-2 border-orange-500/50 rounded-xl shadow-2xl p-4 backdrop-blur-sm">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center shadow-lg">
                <FiMessageSquare className="w-5 h-5 text-white" />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1">
                  <p className="text-sm font-semibold text-orange-400 mb-1">
                    {notification.senderUsername}
                  </p>
                  <p className="text-sm text-gray-300 line-clamp-2">
                    {notification.content}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {new Date(notification.timestamp).toLocaleTimeString("tr-TR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="flex-shrink-0 p-1 hover:bg-gray-700 rounded-lg transition-colors"
                >
                  <FiX className="w-4 h-4 text-gray-400" />
                </button>
              </div>
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-orange-500 via-orange-400 to-transparent rounded-b-xl animate-pulse" />
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default NotificationToast;

