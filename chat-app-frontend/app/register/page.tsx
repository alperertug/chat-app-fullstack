"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { registerUser } from "../../utils/api";
import { FiUserPlus, FiUser, FiMail, FiLock, FiArrowRight } from "react-icons/fi";
import Button3D from "../../components/Button3D";

const Register = () => {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const router = useRouter();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const response = await registerUser(username, email, password);
      if (response.success) {
        router.push("/login");
      } else {
        setErrorMsg(response.message || "Kayıt başarısız. Lütfen tekrar deneyin.");
      }
    } catch (error: any) {
      console.error("Registration UI Error:", error);
      setErrorMsg(error.message || "Kayıt sırasında bir hata oluştu");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center px-4 py-8">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-md"
      >
        <div className="bg-gradient-to-br from-gray-800 to-gray-900 border-2 border-orange-500/30 rounded-2xl shadow-2xl p-8 space-y-5 backdrop-blur-sm">
          <div className="text-center mb-8">
            <motion.div
              animate={{ rotate: [0, 10, -10, 0] }}
              transition={{ repeat: Infinity, duration: 3 }}
              className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-orange-500 to-orange-600 rounded-full flex items-center justify-center shadow-lg shadow-orange-500/50"
            >
              <FiUserPlus className="w-8 h-8 text-white" />
            </motion.div>
            <h2 className="text-3xl font-bold bg-gradient-to-r from-orange-400 to-orange-600 bg-clip-text text-transparent">
              Kayıt Ol
            </h2>
          </div>

          {errorMsg && (
            <div className="mb-4 bg-red-500/20 border border-red-400 text-red-400 px-4 py-2 rounded-lg text-center text-sm animate-shake">
              {errorMsg}
            </div>
          )}
          <form onSubmit={handleRegister} className="space-y-5">
            <div>
              <label htmlFor="username" className="block text-sm font-semibold text-gray-300 mb-2">
                Kullanıcı Adı
              </label>
              <div className="relative">
                <FiUser className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-gray-700/50 text-white rounded-xl border-2 border-orange-500/30 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/30 outline-none transition-all placeholder:text-gray-500"
                  placeholder="Kullanıcı adınızı girin"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-semibold text-gray-300 mb-2">
                E-posta
              </label>
              <div className="relative">
                <FiMail className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-gray-700/50 text-white rounded-xl border-2 border-orange-500/30 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/30 outline-none transition-all placeholder:text-gray-500"
                  placeholder="E-posta adresinizi girin"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-semibold text-gray-300 mb-2">
                Şifre
              </label>
              <div className="relative">
                <FiLock className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="password"
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-gray-700/50 text-white rounded-xl border-2 border-orange-500/30 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/30 outline-none transition-all placeholder:text-gray-500"
                  placeholder="Şifrenizi girin"
                  required
                />
              </div>
            </div>

            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button3D
                type="submit"
                variant="primary"
                className="w-full py-3 text-lg flex items-center justify-center gap-2"
                disabled={isLoading}
              >
                {isLoading ? (
                  "Kayıt yapılıyor..."
                ) : (
                  <>
                    Kayıt Ol
                    <FiArrowRight className="w-5 h-5" />
                  </>
                )}
              </Button3D>
            </motion.div>
          </form>

          <div className="text-center pt-4 border-t border-gray-700">
            <span className="text-sm text-gray-400">Hesabınız var mı? </span>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => router.push("/login")}
              className="text-orange-400 hover:text-orange-500 font-semibold transition-colors"
            >
              Giriş Yap
            </motion.button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Register;
