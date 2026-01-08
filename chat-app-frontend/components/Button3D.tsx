"use client";

import { motion } from "framer-motion";
import { ReactNode } from "react";

interface Button3DProps {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "danger";
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
}

const Button3D: React.FC<Button3DProps> = ({
  children,
  onClick,
  variant = "primary",
  className = "",
  disabled = false,
  type = "button",
}) => {
  const baseClasses = "relative px-6 py-3 font-semibold rounded-lg transition-all duration-200 transform";
  
  const variantClasses = {
    primary: "bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-lg shadow-orange-500/50",
    secondary: "bg-gradient-to-br from-gray-700 to-gray-800 text-gray-100 shadow-lg shadow-gray-700/50",
    danger: "bg-gradient-to-br from-red-500 to-red-600 text-white shadow-lg shadow-red-500/50",
  };

  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${baseClasses} ${variantClasses[variant]} ${className} ${
        disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
      }`}
      whileHover={!disabled ? { scale: 1.05, y: -2 } : {}}
      whileTap={!disabled ? { scale: 0.95, y: 0 } : {}}
      transition={{ type: "spring", stiffness: 400, damping: 17 }}
    >
      <span className="relative z-10 flex items-center justify-center gap-2">{children}</span>
      {!disabled && (
        <motion.div
          className="absolute inset-0 rounded-lg bg-white/20"
          initial={{ opacity: 0 }}
          whileHover={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
        />
      )}
    </motion.button>
  );
};

export default Button3D;

