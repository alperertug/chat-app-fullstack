"use client";

import { motion } from "framer-motion";
import { FiMessageCircle, FiLogIn, FiUserPlus } from "react-icons/fi";
import Button3D from "../components/Button3D";
import { useState, useEffect } from "react";

export default function Page() {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col items-center justify-center px-4 py-8 relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        {isMounted && [...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 bg-orange-500/20 rounded-full"
            initial={{
              x: Math.random() * window.innerWidth,
              y: Math.random() * window.innerHeight,
            }}
            animate={{
              y: [null, Math.random() * window.innerHeight],
              opacity: [0.2, 0.5, 0.2],
            }}
            transition={{
              duration: Math.random() * 3 + 2,
              repeat: Infinity,
              delay: Math.random() * 2,
            }}
          />
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: -50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center mb-12 z-10"
      >
        <motion.div
          animate={{ rotate: [0, 10, -10, 0] }}
          transition={{ repeat: Infinity, duration: 3 }}
          className="w-24 h-24 mx-auto mb-6 bg-gradient-to-br from-orange-500 to-orange-600 rounded-full flex items-center justify-center shadow-2xl shadow-orange-500/50"
        >
          <FiMessageCircle className="w-12 h-12 text-white" />
        </motion.div>
        <h1 className="text-5xl sm:text-6xl font-bold bg-gradient-to-r from-orange-400 via-orange-500 to-orange-600 bg-clip-text text-transparent mb-4">
          ChatApp
        </h1>
        <p className="text-gray-300 text-lg sm:text-xl max-w-md mx-auto">
          Hemen giriş yaparak arkadaşlarınızla iletişim kurun.
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="w-full max-w-md space-y-4 z-10"
      >
        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
          <Button3D
            onClick={() => (window.location.href = "/login")}
            variant="primary"
            className="w-full py-4 text-lg flex items-center justify-center gap-3"
          >
            <FiLogIn className="w-6 h-6" />
            Giriş Yap
          </Button3D>
        </motion.div>
        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
          <Button3D
            onClick={() => (window.location.href = "/register")}
            variant="secondary"
            className="w-full py-4 text-lg flex items-center justify-center gap-3"
          >
            <FiUserPlus className="w-6 h-6" />
            Kayıt Ol
          </Button3D>
        </motion.div>
      </motion.div>
    </div>
  );
}
