import React, { useState } from 'react';
import { motion } from 'motion/react';
import { UserPlus, ArrowLeft, Mail, Key, Eye, EyeOff } from 'lucide-react';
import Logo from './Logo';

interface RegisterViewProps {
  onBack: () => void;
  onRegisterSuccess: (username: string) => void;
}

export default function RegisterView({ onBack, onRegisterSuccess }: RegisterViewProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  const [step, setStep] = useState<1 | 2>(1);
  const [verificationCode, setVerificationCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleInitialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await response.json();
      
      if (data.success) {
        setStep(2);
      } else {
        setError(data.message || 'Erreur lors de la création du compte.');
      }
    } catch (err) {
      setError('Erreur de connexion au serveur.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerificationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, code: verificationCode })
      });
      const data = await response.json();
      
      if (data.success) {
        onRegisterSuccess(username);
      } else {
        setError(data.message || 'Code de vérification invalide.');
      }
    } catch (err) {
      setError('Erreur de connexion au serveur.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white p-10 rounded-[2.5rem] shadow-sm border border-slate-100"
      >
        <button 
          onClick={onBack}
          className="text-slate-400 hover:text-slate-600 mb-8 flex items-center gap-2 transition-colors text-sm"
        >
          <ArrowLeft size={16} /> Retour
        </button>

        <div className="text-center mb-8">
          <Logo className="items-center mb-8" />
          <h2 className="text-2xl font-light text-slate-900 mb-2">Créer un compte</h2>
          {step === 1 ? (
            <p className="text-sm text-slate-500">Renseignez vos informations ci-dessous</p>
          ) : (
            <p className="text-sm text-slate-500 max-w-[280px] mx-auto leading-relaxed">
              Un code de confirmation a été envoyé à l'administrateur par e-mail. Demandez-lui ce code pour finaliser.
            </p>
          )}
        </div>

        {error && (
          <div className="mb-6 p-4 bg-rose-50 text-rose-600 text-sm rounded-xl text-center font-medium border border-rose-100">
            {error}
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleInitialSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Nom d'utilisateur</label>
              <input 
                type="text" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#00A3E0]/20 focus:border-[#00A3E0] transition-all"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Mot de passe</label>
              <div className="relative">
                <input 
                  type={showPassword ? "text" : "password"} 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#00A3E0]/20 focus:border-[#00A3E0] transition-all pr-12"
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
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Confirmer le mot de passe</label>
              <div className="relative">
                <input 
                  type={showConfirmPassword ? "text" : "password"} 
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#00A3E0]/20 focus:border-[#00A3E0] transition-all pr-12"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>
            <button 
              type="submit"
              disabled={isLoading}
              className="w-full py-4 px-4 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-2xl transition-colors mt-6 disabled:opacity-50"
            >
              {isLoading ? 'Envoi...' : "S'inscrire"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerificationSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2 text-center">Code de vérification</label>
              <input 
                type="text" 
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
                className="w-full px-4 py-4 text-center text-2xl tracking-[0.5em] bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#E2007A]/20 focus:border-[#E2007A] transition-all"
                placeholder="000000"
                maxLength={6}
                required
              />
            </div>
            <button 
              type="submit"
              disabled={isLoading}
              className="w-full py-4 px-4 bg-[#E2007A] hover:bg-[#c20068] text-white font-medium rounded-2xl transition-colors mt-4 shadow-sm shadow-[#E2007A]/20 disabled:opacity-50"
            >
              {isLoading ? 'Vérification...' : 'Valider mon compte'}
            </button>
          </form>
        )}
      </motion.div>
    </div>
  );
}
