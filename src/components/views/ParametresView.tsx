import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Settings, Save, Lock, Eye, EyeOff, Users, Key, Download, Upload, X } from 'lucide-react';

interface ParametresViewProps {
  user: any;
}

export default function ParametresView({ user }: ParametresViewProps) {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Admin users management
  const [usersList, setUsersList] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState('');
  const [adminNewPassword, setAdminNewPassword] = useState('');
  const [adminMessage, setAdminMessage] = useState('');

  // Backup management
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [dbFile, setDbFile] = useState<File | null>(null);
  const [dbUploadPassword, setDbUploadPassword] = useState('');
  const [dbUploadMessage, setDbUploadMessage] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (user?.role === 'admin') {
      fetch('/api/users')
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setUsersList(data.users);
          }
        })
        .catch(console.error);
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword !== confirmPassword) {
      setError('Les nouveaux mots de passe ne correspondent pas.');
      return;
    }

    if (newPassword.length < 6) {
      setError('Le nouveau mot de passe doit contenir au moins 6 caractères.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          username: user.username,
          oldPassword, 
          newPassword 
        })
      });
      const data = await response.json();
      
      if (data.success) {
        setSuccess('Mot de passe modifié avec succès.');
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setError(data.message || 'Erreur lors de la modification du mot de passe.');
      }
    } catch (err) {
      setError('Erreur de connexion au serveur.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAdminPasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminMessage('');
    if (!selectedUser || !adminNewPassword) return;

    if (adminNewPassword.length < 6) {
      setAdminMessage('Le nouveau mot de passe doit contenir au moins 6 caractères.');
      return;
    }

    try {
      const response = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          targetUsername: selectedUser,
          newPassword: adminNewPassword 
        })
      });
      const data = await response.json();
      if (data.success) {
        setAdminMessage('Mot de passe mis à jour avec succès.');
        setAdminNewPassword('');
        setSelectedUser('');
      } else {
        setAdminMessage(data.message || 'Erreur');
      }
    } catch (err) {
      setAdminMessage('Erreur de connexion.');
    }
  };

  const handleExportDB = () => {
    window.open('/api/backup/download', '_blank');
  };

  const handleImportDB = async (e: React.FormEvent) => {
    e.preventDefault();
    setDbUploadMessage('');
    if (!dbFile) {
      setDbUploadMessage('Veuillez sélectionner un fichier.');
      return;
    }
    if (!dbUploadPassword) {
      setDbUploadMessage('Le mot de passe est requis.');
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('database', dbFile);
      formData.append('username', user.username);
      formData.append('password', dbUploadPassword);

      const response = await fetch('/api/backup/upload', {
        method: 'POST',
        body: formData
      });
      const data = await response.json();
      
      if (data.success) {
        setDbUploadMessage('Base de données restaurée avec succès ! La page va se recharger...');
        setTimeout(() => {
          window.location.reload();
        }, 2000);
      } else {
        setDbUploadMessage(data.message || 'Erreur lors de la restauration.');
      }
    } catch (err) {
      setDbUploadMessage('Erreur de connexion.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="p-8 pb-32">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-display font-bold text-slate-900 tracking-tight uppercase">Paramètres</h2>
          <p className="text-slate-500 mt-2">Gérez vos informations et votre sécurité.</p>
        </div>
        <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-600">
          <Settings size={24} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* User Info Card */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100"
        >
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-2xl font-bold text-slate-600 uppercase border border-slate-200">
              {user.username.substring(0, 2)}
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900">{user.username}</h3>
              <p className="text-slate-500 capitalize">{user.role === 'admin' ? 'Administrateur' : 'Utilisateur régulier'}</p>
            </div>
          </div>
          
          <div className="pt-6 border-t border-slate-100">
            <h4 className="text-sm font-medium text-slate-900 mb-4 uppercase tracking-wider">Informations du compte</h4>
            <div className="space-y-4">
              <div className="flex justify-between items-center py-3 border-b border-slate-50">
                <span className="text-slate-500">Statut du compte</span>
                <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full uppercase tracking-wide">Actif</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-slate-50">
                <span className="text-slate-500">Rôle d'accès</span>
                <span className="text-slate-900 font-medium capitalize">{user.role}</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Change Password Form */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Lock size={20} />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Modifier le mot de passe</h3>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-rose-50 text-rose-600 text-sm rounded-xl font-medium border border-rose-100">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-6 p-4 bg-green-50 text-green-600 text-sm rounded-xl font-medium border border-green-100">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Ancien mot de passe</label>
              <div className="relative">
                <input 
                  type={showOldPassword ? "text" : "password"} 
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#00A3E0]/20 focus:border-[#00A3E0] transition-all pr-12"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowOldPassword(!showOldPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showOldPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Nouveau mot de passe</label>
              <div className="relative">
                <input 
                  type={showNewPassword ? "text" : "password"} 
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#00A3E0]/20 focus:border-[#00A3E0] transition-all pr-12"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showNewPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Confirmer le nouveau mot de passe</label>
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
              disabled={isLoading || !oldPassword || !newPassword || !confirmPassword}
              className="w-full flex items-center justify-center gap-2 py-4 px-4 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-2xl transition-colors mt-6 disabled:opacity-50"
            >
              <Save size={18} />
              {isLoading ? 'Enregistrement...' : 'Enregistrer le mot de passe'}
            </button>
          </form>
        </motion.div>

        {/* ADMIN SECTION: Reset Other Users Passwords */}
        {user?.role === 'admin' && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Users size={20} />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Administration: Réinitialiser un compte</h3>
            </div>

            {adminMessage && (
              <div className={`mb-6 p-4 text-sm rounded-xl font-medium border ${adminMessage.includes('succès') ? 'bg-green-50 text-green-600 border-green-100' : 'bg-rose-50 text-rose-600 border-rose-100'}`}>
                {adminMessage}
              </div>
            )}

            <form onSubmit={handleAdminPasswordUpdate} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Sélectionner un utilisateur</label>
                <select 
                  value={selectedUser}
                  onChange={(e) => setSelectedUser(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all"
                  required
                >
                  <option value="">-- Choisir un utilisateur --</option>
                  {usersList.filter(u => u.username !== user.username).map(u => (
                    <option key={u.id} value={u.username}>{u.username} ({u.role})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Nouveau mot de passe pour cet utilisateur</label>
                <div className="relative">
                  <input 
                    type="text" 
                    value={adminNewPassword}
                    onChange={(e) => setAdminNewPassword(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all pr-12"
                    required
                  />
                  <Key size={20} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-2xl shadow-sm transition-all flex items-center justify-center gap-2"
              >
                <Save size={20} />
                Forcer le nouveau mot de passe
              </button>
            </form>
          </motion.div>
        )}

        {/* ADMIN SECTION: Permissions Management */}
        {user?.role === 'admin' && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Users size={20} />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Administration: Droits d'accès</h3>
            </div>

            <div className="space-y-4">
              {usersList.filter(u => u.username !== user.username).map(u => {
                let parsedPerms: any = {};
                if (u.permissions) {
                  try { parsedPerms = JSON.parse(u.permissions); } catch(e){}
                }
                
                const updatePerm = async (key: string, value: boolean) => {
                  const newPerms = { ...parsedPerms, [key]: value };
                  try {
                    await fetch(`/api/users/${u.id}/permissions`, {
                      method: 'PUT',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ permissions: newPerms })
                    });
                    setUsersList(prev => prev.map(p => p.id === u.id ? { ...p, permissions: JSON.stringify(newPerms) } : p));
                  } catch (e) {
                    console.error(e);
                  }
                };

                return (
                  <div key={u.id} className="p-4 border border-slate-100 rounded-xl bg-slate-50">
                    <p className="font-bold text-slate-800 mb-3">{u.username} ({u.role})</p>
                    <div className="space-y-2">
                      <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                        <input type="checkbox" checked={!!parsedPerms.can_delete_invoice} onChange={(e) => updatePerm('can_delete_invoice', e.target.checked)} className="rounded text-blue-600 focus:ring-blue-500" />
                        Peut supprimer des factures
                      </label>
                      <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                        <input type="checkbox" checked={!!parsedPerms.can_access_depenses} onChange={(e) => updatePerm('can_access_depenses', e.target.checked)} className="rounded text-blue-600 focus:ring-blue-500" />
                        Accès au module Dépenses
                      </label>
                      <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                        <input type="checkbox" checked={!!parsedPerms.can_modify_livraison} onChange={(e) => updatePerm('can_modify_livraison', e.target.checked)} className="rounded text-blue-600 focus:ring-blue-500" />
                        Peut modifier les lignes de livraison
                      </label>
                      <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                        <input type="checkbox" checked={!!parsedPerms.can_add_livreur} onChange={(e) => updatePerm('can_add_livreur', e.target.checked)} className="rounded text-blue-600 focus:ring-blue-500" />
                        Peut ajouter un livreur
                      </label>
                      <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                        <input type="checkbox" checked={!!parsedPerms.can_view_stats_livreur} onChange={(e) => updatePerm('can_view_stats_livreur', e.target.checked)} className="rounded text-blue-600 focus:ring-blue-500" />
                        Peut voir les statistiques livreur
                      </label>
                    </div>
                  </div>
                );
              })}
              {usersList.filter(u => u.username !== user.username).length === 0 && (
                <p className="text-sm text-slate-500">Aucun autre utilisateur trouvé.</p>
              )}
            </div>
          </motion.div>
        )}

        {/* ADMIN SECTION: Database Management */}
        {user?.role === 'admin' && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 lg:col-span-2"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                <Save size={20} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Base de données</h3>
                <p className="text-sm text-slate-500">Exporter ou restaurer l'intégralité des données (factures, devis, utilisateurs).</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-4">
              <button 
                onClick={handleExportDB}
                className="flex items-center gap-2 px-6 py-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl transition-colors"
              >
                <Download size={18} />
                Exporter la base de données
              </button>
              
              <button 
                onClick={() => setShowUploadModal(true)}
                className="flex items-center gap-2 px-6 py-3 bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 font-bold rounded-xl transition-colors"
              >
                <Upload size={18} />
                Restaurer une sauvegarde
              </button>
            </div>
          </motion.div>
        )}
      </div>

      {/* Upload Database Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => !isUploading && setShowUploadModal(false)}
          />
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="relative bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-100 z-10"
          >
            {!isUploading && (
              <button 
                onClick={() => setShowUploadModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-2 rounded-full hover:bg-slate-50 transition-colors"
              >
                <X size={20} />
              </button>
            )}

            <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mb-6 mx-auto">
              <Upload size={32} />
            </div>
            
            <h3 className="text-2xl font-bold text-center text-slate-900 mb-2">Restaurer la base</h3>
            <p className="text-slate-500 text-center mb-6 text-sm">
              <strong className="text-rose-600">Attention :</strong> Cette action remplacera toutes les données actuelles (factures, utilisateurs). Cette action est irréversible.
            </p>

            {dbUploadMessage && (
              <div className={`mb-6 p-4 text-sm rounded-xl font-medium border ${dbUploadMessage.includes('succès') ? 'bg-green-50 text-green-600 border-green-100' : 'bg-rose-50 text-rose-600 border-rose-100'}`}>
                {dbUploadMessage}
              </div>
            )}

            <form onSubmit={handleImportDB} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Fichier .sqlite</label>
                <input 
                  type="file" 
                  accept=".sqlite,.db,application/x-sqlite3"
                  onChange={(e) => setDbFile(e.target.files ? e.target.files[0] : null)}
                  className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-rose-50 file:text-rose-700 hover:file:bg-rose-100"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Votre mot de passe administrateur</label>
                <input 
                  type="password" 
                  value={dbUploadPassword}
                  onChange={(e) => setDbUploadPassword(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                  required
                />
              </div>

              <div className="pt-4">
                <button
                  type="submit"
                  disabled={isUploading}
                  className="w-full py-3.5 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-xl transition-colors disabled:opacity-50"
                >
                  {isUploading ? 'Restauration en cours...' : 'Confirmer la restauration'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
