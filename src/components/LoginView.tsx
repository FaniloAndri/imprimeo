import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Eye, EyeOff } from 'lucide-react';
import Logo from './Logo';

interface LoginViewProps {
  onLogin: (user: any) => void;
  onNavigateRegister: () => void;
}

export default function LoginView({ onLogin, onNavigateRegister }: LoginViewProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (username && password) {
      setIsLoading(true);
      try {
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password })
        });
        const data = await response.json();
        
        if (data.success) {
          onLogin(data.user);
        } else {
          setError(data.message || 'Erreur de connexion');
        }
      } catch (err) {
        setError('Erreur de connexion au serveur');
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white p-10 rounded-[2.5rem] shadow-sm border border-slate-100"
      >
        <div className="text-center mb-10">
          <Logo className="items-center mb-6" />
          <p className="text-sm text-slate-500 font-medium tracking-wide uppercase mt-4">
            Connexion sécurisée
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-rose-50 text-rose-600 text-sm rounded-xl text-center font-medium border border-rose-100">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Nom d'utilisateur</label>
            <input 
              type="text" 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#00A3E0]/20 focus:border-[#00A3E0] transition-all"
              placeholder="Saisissez votre identifiant"
              required
            />
          </div>
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block text-sm font-medium text-slate-700">Mot de passe</label>
              <button type="button" className="text-xs font-medium text-[#00A3E0] hover:text-[#0082b3] transition-colors">
                Mot de passe oublié ?
              </button>
            </div>
            <div className="relative">
              <input 
                type={showPassword ? "text" : "password"} 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#00A3E0]/20 focus:border-[#00A3E0] transition-all pr-12"
                placeholder="Saisissez votre mot de passe"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>
          <button 
            type="submit"
            disabled={isLoading}
            className="w-full py-4 px-4 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-2xl transition-colors mt-4 disabled:opacity-50"
          >
            {isLoading ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>

        <div className="mt-8 text-center">
          <p className="text-sm text-slate-500">
            Nouveau sur l'application ?{' '}
            <button 
              onClick={onNavigateRegister}
              className="font-semibold text-[#00A3E0] hover:text-[#0082b3] transition-colors"
            >
              Créer un compte
            </button>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
