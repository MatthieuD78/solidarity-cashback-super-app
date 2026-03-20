import React, { useState, useEffect } from 'react';
import { UserRole, Association } from './types';
import { MOCK_ASSOCIATIONS } from './constants';
import AdminView from './views/AdminView';
import AssociationView from './views/AssociationView';
import MemberView from './views/MemberView';
import AuthView from './views/AuthView';
import { useAuth } from './hooks/useAuth';
import { supabase } from './services/supabase';

const App: React.FC = () => {
  const { session, role: authRole, loading: authLoading, signOut } = useAuth();
  const [role, setRole] = useState<UserRole>(UserRole.MEMBER);
  const [currentAssoc, setCurrentAssoc] = useState<Association | null>(null);
  const [trackingParams, setTrackingParams] = useState<{ clubId?: string, memberId?: string }>({});
  const [loadingAssoc, setLoadingAssoc] = useState(false);

  useEffect(() => {
    // Sync local role with auth role when it changes
    if (authRole) {
      setRole(authRole);
    }
  }, [authRole]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const clubId = params.get('clubId');
    const memberId = params.get('memberId');

    if (clubId) {
      fetchAssociation(clubId);
    } else {
      // Fallback to first mock if no clubId (for demo)
      setCurrentAssoc(MOCK_ASSOCIATIONS[0]);
    }

    if (clubId || memberId) {
      setTrackingParams({ clubId: clubId || undefined, memberId: memberId || undefined });
    }
  }, []);

  const fetchAssociation = async (id: string) => {
    setLoadingAssoc(true);
    try {
      const { data, error } = await supabase
        .from('associations')
        .select('*')
        .eq('id', id)
        .single();

      if (data) {
        // Map snake_case to camelCase if necessary (or update interface)
        setCurrentAssoc({
          ...data,
          totalDonations: data.total_donations,
          pendingCerfas: data.pending_cerfas,
          brandingColor: data.branding_color,
          affiliationNumber: data.affiliation_number,
          consentRequired: data.consent_required
        });
      }
      if (error) console.error('Error fetching association:', error);
    } finally {
      setLoadingAssoc(false);
    }
  };

  if (authLoading || loadingAssoc) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white p-10">
        <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-6"></div>
        <p className="font-black uppercase tracking-widest text-[10px] animate-pulse">Initialisation du Framework...</p>
      </div>
    );
  }

  if (!session) {
    return <AuthView />;
  }

  return (
    <div className="flex flex-col h-full bg-slate-50">
      {/* Role Switcher Bar (Demo Purposes) */}
      <nav className="bg-slate-900 text-white p-3 flex justify-between items-center z-50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center font-bold">S</div>
          <span className="font-bold hidden sm:inline">Solidarity</span>
          {trackingParams.clubId && (
            <span className="bg-indigo-900/50 text-indigo-400 text-[8px] px-2 py-0.5 rounded border border-indigo-800 ml-2 uppercase font-black">
              Club: {currentAssoc.name}
            </span>
          )}
        </div>

        <div className="flex items-center gap-4">
          <div className="flex bg-slate-800 rounded-full p-1 gap-1">
            <button
              onClick={() => setRole(UserRole.ADMIN)}
              className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase transition ${role === UserRole.ADMIN ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
            >
              Admin
            </button>
            <button
              onClick={() => setRole(UserRole.ASSOCIATION)}
              className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase transition ${role === UserRole.ASSOCIATION ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
            >
              Asso
            </button>
            <button
              onClick={() => setRole(UserRole.MEMBER)}
              className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase transition ${role === UserRole.MEMBER ? 'bg-amber-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
            >
              App
            </button>
          </div>
          <button
            onClick={signOut}
            className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center text-slate-400 hover:text-white transition"
          >
            <i className="fas fa-sign-out-alt"></i>
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 overflow-auto relative">
        {!currentAssoc && (
          <div className="p-10 text-center">
            <p className="text-slate-400 font-bold uppercase text-[10px]">Aucune association sélectionnée</p>
          </div>
        )}
        {currentAssoc && role === UserRole.ADMIN && <AdminView />}
        {currentAssoc && role === UserRole.ASSOCIATION && <AssociationView association={currentAssoc} />}
        {currentAssoc && role === UserRole.MEMBER && <MemberView association={currentAssoc} />}
      </main>
    </div>
  );
};

export default App;
