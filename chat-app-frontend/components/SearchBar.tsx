"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  searchUsers,
  sendFriendRequest,
  cancelFriendRequest,
} from "../utils/api";
import { SearchUser } from "../types/searchUser";
import { FiSearch, FiUserPlus, FiX, FiCheck, FiClock } from "react-icons/fi";
import Button3D from "./Button3D";

const SearchBar = () => {
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<SearchUser[]>([]);
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (query) {
      const fetchUsers = async () => {
        try {
          const results = await searchUsers(query);
          setUsers(results);
        } catch (error) {
          console.error("Search error:", error);
        }
      };

      const timeoutId = setTimeout(fetchUsers, 300);
      return () => clearTimeout(timeoutId);
    } else {
      setUsers([]);
    }
  }, [query]);

  const handleSendFriendRequest = async (receiverId: string) => {
    try {
      const response = await sendFriendRequest(receiverId);
      if (response.success) {
        setUsers((prevUsers) =>
          prevUsers.map((user) =>
            user._id === receiverId ? { ...user, status: "requested" } : user
          )
        );
      }
    } catch (error) {
      console.error("Error sending friend request:", error);
    }
  };

  const handleCancelFriendRequest = async (receiverId: string) => {
    try {
      const response = await cancelFriendRequest(receiverId);
      if (response.success) {
        setUsers((prevUsers) =>
          prevUsers.map((user) =>
            user._id === receiverId ? { ...user, status: "none" } : user
          )
        );
      }
    } catch (error) {
      console.error("Error canceling friend request:", error);
    }
  };

  return (
    <div className="relative">
      <div className="relative">
        <FiSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setTimeout(() => setIsFocused(false), 200)}
          placeholder="Kullanıcı Ara..."
          className="pl-12 pr-4 py-2.5 w-64 bg-gray-700/50 text-white rounded-xl border-2 border-orange-500/30 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/30 outline-none transition-all placeholder:text-gray-500"
        />
        {query && (
          <button
            onClick={() => setQuery("")}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 p-1 hover:bg-gray-600 rounded-lg transition-colors"
          >
            <FiX className="w-4 h-4 text-gray-400" />
          </button>
        )}
      </div>

      <AnimatePresence>
        {users.length > 0 && (isFocused || query) && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute left-0 right-0 mt-2 bg-gradient-to-br from-gray-800 to-gray-900 border-2 border-orange-500/30 rounded-xl shadow-2xl max-h-80 overflow-y-auto z-50 backdrop-blur-sm"
          >
            {users.map((user, idx) => (
              <motion.div
                key={user._id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="flex items-center justify-between p-4 hover:bg-gray-700/50 transition-colors border-b border-gray-700/50 last:border-b-0"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0 mr-2">
                  <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center font-bold text-white shadow-lg">
                    {user.username[0].toUpperCase()}
                  </div>
                  <span className="text-white font-medium break-all">{user.username}</span>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {user.status === "requested" ? (
                    <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                      <Button3D
                        onClick={() => handleCancelFriendRequest(user._id)}
                        variant="danger"
                        className="px-4 py-2 text-sm"
                      >
                        <FiX className="w-4 h-4 mr-1" />
                        İptal
                      </Button3D>
                    </motion.div>
                  ) : user.status === "pending" ? (
                    <span className="px-4 py-2 bg-yellow-500/20 text-yellow-400 rounded-lg text-sm flex items-center gap-2 border border-yellow-500/30">
                      <FiClock className="w-4 h-4" />
                      Bekliyor
                    </span>
                  ) : user.status === "accepted" ? (
                    <span className="px-4 py-2 bg-green-500/20 text-green-400 rounded-lg text-sm flex items-center gap-2 border border-green-500/30">
                      <FiCheck className="w-4 h-4" />
                      Arkadaş
                    </span>
                  ) : (
                    <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                      <Button3D
                        onClick={() => handleSendFriendRequest(user._id)}
                        variant="primary"
                        className="px-4 py-2 text-sm"
                      >
                        <FiUserPlus className="w-4 h-4 mr-1" />
                        Ekle
                      </Button3D>
                    </motion.div>
                  )}
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SearchBar;
