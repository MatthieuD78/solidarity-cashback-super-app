
import React, { useState } from 'react';
import { supabase } from '../services/supabase';
import { UserRole } from '../types';

const AuthView: React.FC = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState<UserRole>(UserRole.MEMBER);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            if (isLogin) {
                const { error } = await supabase.auth.signInWithPassword({ email, password });
                if (error) throw error;
            } else {
                const { data, error } = await supabase.auth.signUp({
                    email,
                    password,
                    options: {
                        data: {
                            full_name: email.split('@')[0],
                        }
                    }
                });
                if (error) throw error;

                // Create profile
                if (data.user) {
                    const { error: profileError } = await supabase
                        .from('profiles')
                        .insert({
                            id: data.user.id,
                            role: role,
                            full_name: email.split('@')[0]
                        });
                    if (profileError) console.error('Error creating profile:', profileError);
                }
            }
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
            <div className="max-w-md w-full bg-white rounded-[3rem] shadow-2xl overflow-hidden border border-slate-100">
                <div className="bg-slate-900 p-10 text-white text-center">
                    <div className="w-16 h-16 bg-indigo-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-indigo-500/20">
                        <span className="text-3xl font-black">S</span>
                    </div>
                    <h2 className="text-2xl font-black mb-2">
                        {isLogin ? 'Bon retour !' : 'Rejoindre le mouvement'}
                    </h2>
                    <p className="text-slate-400 text-xs font-medium uppercase tracking-widest">
                        {isLogin ? 'Connectez-vous à votre Super-App' : 'Créez votre compte solidaire'}
                    </p>
                </div>

                <form onSubmit={handleAuth} className="p-10 space-y-6">
                    {error && (
                        <div className="bg-red-50 text-red-600 p-4 rounded-2xl text-[10px] font-bold border border-red-100 animate-pulse">
                            {error}
                        </div>
                    )}

                    <div className="space-y-4">
                        <div className="relative">
                            <i className="fas fa-envelope absolute left-4 top-1/2 -translate-y-1/2 text-slate-300"></i>
                            <input
                                type="email"
                                placeholder="Email"
                                required
                                className="w-full bg-slate-50 border-none rounded-2xl p-4 pl-12 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>
                        <div className="relative">
                            <i className="fas fa-lock absolute left-4 top-1/2 -translate-y-1/2 text-slate-300"></i>
                            <input
                                type="password"
                                placeholder="Mot de passe"
                                required
                                className="w-full bg-slate-50 border-none rounded-2xl p-4 pl-12 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </div>

                        {!isLogin && (
                            <div className="pt-2">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 ml-1">Je souhaite m'inscrire en tant que :</p>
                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setRole(UserRole.MEMBER)}
                                        className={`py-3 rounded-xl text-[10px] font-black uppercase border transition ${role === UserRole.MEMBER ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-white border-slate-100 text-slate-400'}`}
                                    >
                                        Adhérent
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setRole(UserRole.ASSOCIATION)}
                                        className={`py-3 rounded-xl text-[10px] font-black uppercase border transition ${role === UserRole.ASSOCIATION ? 'bg-emerald-50 border-emerald-200 text-emerald-600' : 'bg-white border-slate-100 text-slate-400'}`}
                                    >
                                        Club / Asso
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-5 bg-slate-900 text-white rounded-[1.5rem] font-black uppercase tracking-widest text-xs hover:bg-slate-800 transition shadow-xl active:scale-95 disabled:opacity-50"
                    >
                        {loading ? 'Chargement...' : (isLogin ? 'Se connecter' : 'Créer mon compte')}
                    </button>

                    <p className="text-center text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                        {isLogin ? "Pas encore membre ?" : "Déjà inscrit ?"}
                        <button
                            type="button"
                            onClick={() => setIsLogin(!isLogin)}
                            className="ml-2 text-indigo-600 hover:underline"
                        >
                            {isLogin ? "S'inscrire" : "Se connecter"}
                        </button>
                    </p>
                </form>
            </div>
        </div>
    );
};

export default AuthView;
