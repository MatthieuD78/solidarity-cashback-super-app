import React, { useState, useEffect } from 'react';
import { getTechnicalAnalysis } from '../services/geminiService';
import { supabase } from '../services/supabase';
import { Product, Shop } from '../types';

const AdminView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'federations' | 'shops'>('dashboard');
  const [analysis, setAnalysis] = useState<string>('Chargement de l\'analyse stratégique...');
  const [catalog, setCatalog] = useState<Product[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [stats, setStats] = useState({ totalCashback: 0, structureRevenue: 0, associationPayout: 0 });
  const [loading, setLoading] = useState(true);

  // Shop Management State
  const [isEditingShop, setIsEditingShop] = useState(false);
  const [currentShop, setCurrentShop] = useState<Partial<Shop>>({});
  const [importMode, setImportMode] = useState(false);
  const [jsonImport, setJsonImport] = useState('');

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      // Fetch Global Catalog
      const { data: productsData } = await supabase
        .from('products')
        .select('*')
        .is('association_id', null);

      if (productsData) setCatalog(productsData);

      // Fetch Shops
      const { data: shopsData } = await supabase
        .from('shops')
        .select('*')
        .order('name');

      if (shopsData) {
        setShops(shopsData.map(s => ({
          ...s,
          cashbackRate: s.cashback_rate,
          marginRate: s.margin_rate
        })));
      }

      // Fetch Associations for Stats
      const { data: assocData } = await supabase
        .from('associations')
        .select('total_donations');

      if (assocData) {
        const total = assocData.reduce((acc, curr) => acc + (curr.total_donations || 0), 0);
        setStats({
          totalCashback: total,
          structureRevenue: total * 0.15,
          associationPayout: total * 0.85
        });
      }

      // AI Analysis
      const result = await getTechnicalAnalysis(
        "Sur la base du projet de Super-App solidaire, comment optimiser techniquement le système de 'Dynamic Product Injection' par tags pour que les clubs n'aient que les produits pertinents ? Parle de l'élasticité de l'offre et du filtrage en temps réel."
      );
      setAnalysis(result);
    } catch (err) {
      console.error('Error fetching admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  // --- Shop Management Functions ---

  const handleSaveShop = async () => {
    if (!currentShop.name || !currentShop.cashbackRate) return;
    setLoading(true);

    const shopData = {
      name: currentShop.name,
      cashback_rate: currentShop.cashbackRate,
      margin_rate: currentShop.marginRate || 0,
      logo: currentShop.logo || 'https://via.placeholder.com/150',
      category: currentShop.category || 'Divers',
      status: currentShop.status || 'Active'
    };

    try {
      if (currentShop.id) {
        // Update
        const { error } = await supabase
          .from('shops')
          .update(shopData)
          .eq('id', currentShop.id);
        if (error) throw error;
      } else {
        // Create
        const { error } = await supabase
          .from('shops')
          .insert([shopData]);
        if (error) throw error;
      }
      await fetchAdminData();
      setIsEditingShop(false);
      setCurrentShop({});
    } catch (err) {
      console.error('Error saving shop:', err);
      alert('Erreur lors de la sauvegarde du partenaire.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteShop = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce partenaire ?')) return;
    setLoading(true);
    try {
      const { error } = await supabase.from('shops').delete().eq('id', id);
      if (error) throw error;
      await fetchAdminData();
    } catch (err) {
      console.error('Error deleting shop:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleImportShops = async () => {
    try {
      const parsed = JSON.parse(jsonImport);
      if (!Array.isArray(parsed)) throw new Error('Le format doit être un tableau JSON.');

      setLoading(true);
      const formatted = parsed.map((s: any) => ({
        name: s.name,
        cashback_rate: s.cashback_rate || s.cashbackRate,
        margin_rate: s.margin_rate || s.marginRate,
        logo: s.logo,
        category: s.category,
        status: s.status || 'Active'
      }));

      const { error } = await supabase.from('shops').insert(formatted);
      if (error) throw error;

      await fetchAdminData();
      setImportMode(false);
      setJsonImport('');
      alert(`${formatted.length} partenaires importés avec succès.`);
    } catch (err: any) {
      alert('Erreur Import: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const getNetRevenue = (shop: Partial<Shop>) => {
    const margin = shop.marginRate || 0;
    const cashback = shop.cashbackRate || 0;
    return (margin - cashback).toFixed(2);
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-8 pb-20 relative">
      {loading && (
        <div className="fixed inset-0 bg-white/50 backdrop-blur-sm z-[100] flex items-center justify-center">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      )}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Console d'Administration Hub</h1>
          <p className="text-slate-500 font-medium">Contrôle global du Solidarity Framework</p>
        </div>

        <div className="flex bg-white p-1.5 rounded-2xl shadow-sm border border-slate-100">
          {[
            { id: 'dashboard', label: 'Monitor', icon: 'fa-chart-pie' },
            { id: 'federations', label: 'Fédérations', icon: 'fa-network-wired' },
            { id: 'shops', label: 'Enseignes & Marges', icon: 'fa-store' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-[10px] font-black uppercase transition-all ${activeTab === tab.id ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <i className={`fas ${tab.icon}`}></i>
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'dashboard' && (
        <>
          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { label: 'Volume Cashback Global', value: `${stats.totalCashback.toLocaleString()} €`, icon: 'fa-chart-line', color: 'indigo' },
              { label: 'Revenus Structure (15%)', value: `${stats.structureRevenue.toLocaleString()} €`, icon: 'fa-percentage', color: 'emerald' },
              { label: 'Reversé aux Assos (85%)', value: `${stats.associationPayout.toLocaleString()} €`, icon: 'fa-hand-holding-heart', color: 'rose' }
            ].map((stat, i) => (
              <div key={i} className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 relative overflow-hidden group">
                <div className={`w-12 h-12 bg-slate-100 text-slate-900 rounded-2xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110`}>
                  <i className={`fas ${stat.icon} text-xl`}></i>
                </div>
                <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">{stat.label}</p>
                <p className="text-3xl font-black mt-1">{stat.value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Product Catalog Management */}
            <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 flex flex-col h-[600px]">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-black flex items-center gap-3">
                  <i className="fas fa-boxes text-indigo-600"></i>
                  Catalogue Global Produits
                </h2>
                <button className="bg-indigo-600 text-white p-2 w-10 h-10 rounded-full flex items-center justify-center shadow-md active:scale-95 transition">
                  <i className="fas fa-plus"></i>
                </button>
              </div>

              <div className="overflow-y-auto flex-1 space-y-4 pr-2">
                {catalog.map((product) => (
                  <div key={product.id} className="flex gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100 hover:border-indigo-200 transition group">
                    <div className="w-16 h-16 bg-white rounded-xl overflow-hidden shadow-sm shrink-0">
                      <img src={product.image} className="w-full h-full object-cover" alt={product.name} />
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-start">
                        <p className="text-sm font-bold text-slate-800">{product.name}</p>
                        <p className="text-sm font-black text-indigo-600">{product.price.toFixed(2)} €</p>
                      </div>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {product.tags.map(tag => (
                          <span key={tag} className="text-[9px] font-black uppercase tracking-tighter bg-indigo-100 text-indigo-600 px-2 py-0.5 rounded-md">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* AI Strategy & Analysis */}
            <div className="bg-slate-900 p-8 rounded-[2.5rem] shadow-xl text-white flex flex-col h-[600px]">
              <h2 className="text-xl font-black mb-6 flex items-center gap-3 text-indigo-400">
                <i className="fas fa-brain"></i>
                Strategy Insights
              </h2>
              <div className="flex-1 overflow-y-auto prose prose-invert prose-sm max-w-none scrollbar-hide">
                <div className="bg-white/5 p-8 rounded-[2rem] border border-white/10">
                  {analysis.split('\n').map((line, i) => (
                    <p key={i} className="mb-2 last:mb-0 leading-relaxed text-slate-300 font-medium">{line}</p>
                  ))}
                </div>
              </div>
              <button className="mt-8 w-full py-5 bg-indigo-600 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-indigo-500 transition shadow-lg shadow-indigo-900/40">
                Rafraîchir les prévisions
              </button>
            </div>
          </div>
        </>
      )}

      {activeTab === 'federations' && (
        <div className="space-y-8 animate-in fade-in duration-500">
          <div className="bg-indigo-900 rounded-[3rem] p-10 text-white shadow-xl flex flex-col md:flex-row justify-between items-center gap-8">
            <div className="max-w-md">
              <h2 className="text-2xl font-black mb-2">Hub de Synchronisation</h2>
              <p className="text-indigo-200 text-xs font-medium leading-relaxed">
                Connectez les APIs des fédérations sportives pour valider automatiquement les numéros d'affiliation des clubs et synchroniser les calendriers de matchs.
              </p>
            </div>
            <button className="bg-white text-indigo-900 px-8 py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl">Ajouter une Fédération</button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { name: 'FF Volley', endpoint: 'api.ffvb.org/v2', status: 'Online', clubs: 1240 },
              { name: 'FF Football', endpoint: 'api.fff.fr/v1', status: 'Maintenance', clubs: 18450 },
              { name: 'FF Basketball', endpoint: 'api.ffbb.com/v4', status: 'Online', clubs: 4520 }
            ].map((fed, i) => (
              <div key={i} className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 flex flex-col">
                <div className="flex justify-between items-start mb-6">
                  <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 border border-slate-100"><i className="fas fa-trophy text-2xl"></i></div>
                  <span className={`px-3 py-1 rounded-full text-[8px] font-black uppercase ${fed.status === 'Online' ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>{fed.status}</span>
                </div>
                <h3 className="text-xl font-black text-slate-900 mb-1">{fed.name}</h3>
                <p className="text-xs font-mono text-slate-400 mb-6">{fed.endpoint}</p>
                <div className="mt-auto pt-6 border-t border-slate-100 flex justify-between items-center">
                  <span className="text-[10px] font-black text-slate-400 uppercase">{fed.clubs} Clubs reliés</span>
                  <button className="text-indigo-600 font-black text-[10px] uppercase">Configurer</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'shops' && (
        <div className="space-y-8 animate-in fade-in duration-500">
          <div className="bg-white p-10 rounded-[3rem] shadow-sm border border-slate-100 min-h-[500px]">
            <div className="flex justify-between items-center mb-10">
              <h2 className="text-2xl font-black flex items-center gap-4">
                <i className="fas fa-store text-emerald-500"></i>
                Partenariats Enseignes & Marges
              </h2>
              <div className="flex gap-2">
                <button onClick={() => setImportMode(!importMode)} className="bg-slate-100 text-slate-600 px-6 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest hover:bg-slate-200 transition">
                  Import JSON
                </button>
                <button onClick={() => { setCurrentShop({}); setIsEditingShop(true); }} className="bg-slate-900 text-white px-6 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest hover:bg-slate-800 transition shadow-lg">
                  Ajouter un Partenaire
                </button>
              </div>
            </div>

            {/* Import JSON Area */}
            {importMode && (
              <div className="mb-10 p-6 bg-slate-50 rounded-[2rem] border border-slate-200 animate-in slide-in-from-top">
                <h3 className="text-xs font-black uppercase mb-2">Import JSON en masse</h3>
                <textarea
                  className="w-full h-32 p-4 rounded-xl border border-slate-200 text-xs font-mono"
                  placeholder='[{"name": "Boulanger", "cashback_rate": 3, "margin_rate": 8, "category": "High-Tech"}]'
                  value={jsonImport}
                  onChange={e => setJsonImport(e.target.value)}
                />
                <div className="flex justify-end mt-2">
                  <button onClick={handleImportShops} className="bg-emerald-600 text-white px-4 py-2 rounded-lg font-bold text-xs">Lancer l'import</button>
                </div>
              </div>
            )}

            {/* Shops List */}
            <div className="space-y-4">
              {shops.length === 0 && (
                <div className="text-center py-20 text-slate-400">
                  <i className="fas fa-store-slash text-5xl mb-4 opacity-30"></i>
                  <p className="text-sm font-bold">Aucun partenaire configuré.</p>
                  <p className="text-xs opacity-70">Ajoutez-en un ou importez une liste.</p>
                </div>
              )}
              {shops.map((shop) => (
                <div key={shop.id} className="flex flex-col md:flex-row items-center gap-6 p-6 bg-slate-50 rounded-[2rem] border border-slate-100 group hover:border-indigo-200 transition">
                  <div className="w-16 h-16 bg-white rounded-2xl border border-slate-200 flex items-center justify-center p-2">
                    {shop.logo && shop.logo.startsWith('http') ? <img src={shop.logo} className="w-full h-full object-contain" /> : <i className="fas fa-shopping-bag text-slate-200"></i>}
                  </div>
                  <div className="flex-1 text-center md:text-left">
                    <p className="text-sm font-black text-slate-800">{shop.name}</p>
                    <div className="flex gap-4 mt-1">
                      <p className="text-[10px] text-slate-500 font-bold uppercase">
                        Marge: <span className="text-emerald-600">{shop.marginRate || 0}%</span>
                      </p>
                      <p className="text-[10px] text-slate-500 font-bold uppercase">
                        Cashback: <span className="text-indigo-600">{shop.cashbackRate}%</span>
                      </p>
                      <p className="text-[10px] font-bold uppercase text-slate-400">
                        Net: <span className={`${(shop.marginRate || 0) < shop.cashbackRate ? 'text-red-500' : 'text-slate-600'}`}>{((shop.marginRate || 0) - shop.cashbackRate).toFixed(2)}%</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase ${shop.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                      {shop.status || 'Active'}
                    </span>
                    <button onClick={() => { setCurrentShop(shop); setIsEditingShop(true); }} className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-400 flex items-center justify-center hover:text-indigo-600 transition shadow-sm"><i className="fas fa-edit"></i></button>
                    <button onClick={() => handleDeleteShop(shop.id)} className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-400 flex items-center justify-center hover:text-red-600 transition shadow-sm"><i className="fas fa-trash-alt"></i></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal Edit/Add Shop */}
      {isEditingShop && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] p-8 w-full max-w-lg shadow-2xl animate-in zoom-in-95 duration-200">
            <h3 className="text-2xl font-black text-slate-900 mb-6">{currentShop.id ? 'Modifier le partenaire' : 'Nouveau Partenaire'}</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Nom de l'enseigne</label>
                <input type="text" className="w-full bg-slate-50 border-none rounded-2xl p-4 text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-600" value={currentShop.name || ''} onChange={e => setCurrentShop({ ...currentShop, name: e.target.value })} placeholder="Ex: Fnac" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Marge Négociée (%)</label>
                  <input type="number" step="0.1" className="w-full bg-slate-50 border-none rounded-2xl p-4 text-sm font-bold outline-none focus:ring-2 focus:ring-emerald-600 text-emerald-700" value={currentShop.marginRate || ''} onChange={e => setCurrentShop({ ...currentShop, marginRate: parseFloat(e.target.value) })} placeholder="10.0" />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Cashback Membre (%)</label>
                  <input type="number" step="0.1" className="w-full bg-slate-50 border-none rounded-2xl p-4 text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-600 text-indigo-700" value={currentShop.cashbackRate || ''} onChange={e => setCurrentShop({ ...currentShop, cashbackRate: parseFloat(e.target.value) })} placeholder="5.0" />
                </div>
              </div>

              {/* Calibration Alert */}
              <div className={`p-4 rounded-2xl border flex items-center gap-3 ${parseFloat(getNetRevenue(currentShop)) < 0 ? 'bg-red-50 border-red-100 text-red-700' : 'bg-slate-50 border-slate-100 text-slate-600'}`}>
                <i className={`fas ${parseFloat(getNetRevenue(currentShop)) < 0 ? 'fa-exclamation-triangle' : 'fa-coins'}`}></i>
                <div>
                  <p className="text-[10px] font-black uppercase opacity-70">Revenu Net Structure</p>
                  <p className="text-lg font-black">{getNetRevenue(currentShop)} %</p>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Statut</label>
                <div className="flex gap-2">
                  {['Active', 'Paused', 'Maintenance'].map(s => (
                    <button key={s} onClick={() => setCurrentShop({ ...currentShop, status: s as any })} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase transition ${currentShop.status === s ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-400'}`}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-8">
              <button onClick={() => setIsEditingShop(false)} className="flex-1 py-4 rounded-xl text-slate-500 font-black uppercase text-[10px] tracking-widest hover:bg-slate-50">Annuler</button>
              <button onClick={handleSaveShop} className="flex-1 py-4 bg-indigo-600 text-white rounded-xl font-black uppercase text-[10px] tracking-widest shadow-xl hover:bg-indigo-500">Enregistrer</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminView;
