"use client";

import { motion, AnimatePresence } from "framer-motion";
import { FiAlertTriangle } from "react-icons/fi";
import Button3D from "./Button3D";

interface ConfirmationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    variant?: "danger" | "warning" | "info";
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
    isOpen,
    onClose,
    onConfirm,
    title,
    message,
    confirmText = "Evet",
    cancelText = "İptal",
    variant = "danger",
}) => {
    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                    />
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="relative bg-gradient-to-br from-gray-800 to-gray-900 border-2 border-orange-500/30 rounded-2xl p-6 w-full max-w-md shadow-2xl overflow-hidden"
                    >
                        {/* Background decoration */}
                        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-32 h-32 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />
                        <div className="absolute bottom-0 left-0 -mb-10 -ml-10 w-32 h-32 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />

                        <div className="relative flex flex-col items-center text-center">
                            <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${variant === "danger" ? "bg-red-500/20 text-red-500" : "bg-orange-500/20 text-orange-500"
                                }`}>
                                <FiAlertTriangle className="w-8 h-8" />
                            </div>

                            <h3 className="text-xl font-bold text-white mb-2">{title}</h3>
                            <p className="text-gray-400 mb-6">{message}</p>

                            <div className="flex gap-4 w-full justify-center">
                                <Button3D
                                    onClick={onClose}
                                    className="bg-gray-700 hover:bg-gray-600 min-w-[100px]"
                                >
                                    {cancelText}
                                </Button3D>
                                <Button3D
                                    onClick={() => {
                                        onConfirm();
                                        onClose();
                                    }}
                                    variant={variant === "danger" ? "danger" : "primary"}
                                    className="min-w-[100px]"
                                >
                                    {confirmText}
                                </Button3D>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

export default ConfirmationModal;
