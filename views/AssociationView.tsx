import React, { useState, useEffect } from 'react';
import { Association, Product, ProductType, Announcement } from '../types';
import { GLOBAL_CATALOG } from '../constants';
import { supabase } from '../services/supabase';

interface Props {
  association: Association;
}

const AssociationView: React.FC<Props> = ({ association }) => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'settings' | 'shop' | 'app'>('dashboard');
  const [localAssociation, setLocalAssociation] = useState<Association>(association);
  const [newProduct, setNewProduct] = useState({ name: '', price: '', image: '', type: ProductType.REGULAR, stock: '' });
  const [newAnnouncement, setNewAnnouncement] = useState({ title: '', content: '' });
  const [loading, setLoading] = useState(false);

  // Filtrage du catalogue global basé sur la catégorie et les tags
  const adminSuggestedProducts = GLOBAL_CATALOG.filter(p =>
    p.tags.includes(localAssociation.category) || (p.tags.includes('Sport') && localAssociation.category === 'Volley')
  );

  useEffect(() => {
    fetchAssociationData();
  }, [association.id]);

  const fetchAssociationData = async () => {
    setLoading(true);
    try {
      // Fetch Custom Products
      const { data: productsData } = await supabase
        .from('products')
        .select('*')
        .eq('association_id', association.id);

      // Fetch Announcements
      const { data: annData } = await supabase
        .from('announcements')
        .select('*')
        .eq('association_id', association.id)
        .order('created_at', { ascending: false });

      setLocalAssociation(prev => ({
        ...prev,
        customProducts: productsData || [],
        announcements: annData || []
      }));
    } catch (err) {
      console.error('Error fetching association data:', err);
    } finally {
      setLoading(false);
    }
  };

  const toggleProductVisibility = (productId: string) => {
    const hiddenIds = localAssociation.hiddenAdminProductIds || [];
    const newHidden = hiddenIds.includes(productId)
      ? hiddenIds.filter(id => id !== productId)
      : [...hiddenIds, productId];

    setLocalAssociation({ ...localAssociation, hiddenAdminProductIds: newHidden });
  };

  const addCustomProduct = async () => {
    if (!newProduct.name || !newProduct.price) return;
    setLoading(true);

    const prodData = {
      association_id: association.id,
      name: newProduct.name,
      price: parseFloat(newProduct.price),
      image: newProduct.image || 'https://picsum.photos/id/10/400/400',
      type: newProduct.type,
      stock: parseInt(newProduct.stock) || 0,
      tags: [localAssociation.category]
    };

    try {
      const { data, error } = await supabase
        .from('products')
        .insert([prodData])
        .select()
        .single();

      if (error) throw error;
      if (data) {
        setLocalAssociation({
          ...localAssociation,
          customProducts: [...(localAssociation.customProducts || []), data]
        });
        setNewProduct({ name: '', price: '', image: '', type: ProductType.REGULAR, stock: '' });
      }
    } catch (err) {
      console.error('Error adding product:', err);
    } finally {
      setLoading(false);
    }
  };

  const addAnnouncement = async () => {
    if (!newAnnouncement.title || !newAnnouncement.content) return;
    setLoading(true);

    const annData = {
      association_id: association.id,
      title: newAnnouncement.title,
      content: newAnnouncement.content,
      channels: ['APP', 'WHATSAPP']
    };

    try {
      const { data, error } = await supabase
        .from('announcements')
        .insert([annData])
        .select()
        .single();

      if (error) throw error;
      if (data) {
        setLocalAssociation({
          ...localAssociation,
          announcements: [data, ...(localAssociation.announcements || [])]
        });
        setNewAnnouncement({ title: '', content: '' });
      }
    } catch (err) {
      console.error('Error adding announcement:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setLocalAssociation({ ...localAssociation, logo: ev.target?.result as string });
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  const saveSettings = async () => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('associations')
        .update({
          branding_color: localAssociation.brandingColor,
          rib: localAssociation.rib,
          siret: localAssociation.siret,
          logo: localAssociation.logo
        })
        .eq('id', association.id);

      if (error) throw error;
      alert('Paramètres enregistrés avec succès !');
    } catch (err) {
      console.error('Error saving association settings:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6 pb-24 relative">
      {loading && (
        <div className="fixed inset-0 bg-white/50 backdrop-blur-sm z-[100] flex items-center justify-center">
          <div className="w-12 h-12 border-4 border-slate-900 border-t-transparent rounded-full animate-spin"></div>
        </div>
      )}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
        <div className="flex items-center gap-5">
          <div className="relative group">
            <div className="w-24 h-24 rounded-3xl shadow-xl border-4 border-white overflow-hidden bg-white">
              <img src={localAssociation.logo} alt={localAssociation.name} className="w-full h-full object-cover" />
            </div>
            <label className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-3xl opacity-0 group-hover:opacity-100 cursor-pointer transition">
              <i className="fas fa-camera text-white text-xl"></i>
              <input type="file" className="hidden" accept="image/*" onChange={handleLogoChange} />
            </label>
          </div>
          <div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">{localAssociation.name}</h1>
            <div className="flex items-center gap-3 mt-1">
              <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-[10px] font-black uppercase">Compte Certifié</span>
              <span className="text-slate-400 text-xs font-medium italic">Catégorie: {localAssociation.category}</span>
            </div>
          </div>
        </div>

        <div className="flex bg-white p-1.5 rounded-[1.5rem] shadow-sm border border-slate-100">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: 'fa-chart-pie' },
            { id: 'settings', label: 'Configuration', icon: 'fa-cog' },
            { id: 'shop', label: 'Boutique Club', icon: 'fa-shopping-bag' },
            { id: 'app', label: 'Mon App', icon: 'fa-mobile-alt' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase transition-all duration-300 ${activeTab === tab.id ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <i className={`fas ${tab.icon}`}></i>
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'dashboard' && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
                <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">Cagnotte Cumulative</p>
                <p className="text-3xl font-black text-slate-900">{localAssociation.totalDonations} €</p>
              </div>
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
                <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">CERFA en attente</p>
                <p className="text-3xl font-black text-amber-600">{localAssociation.pendingCerfas}</p>
              </div>
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
                <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">Adhérents Actifs</p>
                <p className="text-3xl font-black text-indigo-600">342</p>
              </div>
            </div>
            <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
              <div className="p-8 border-b border-slate-100 flex justify-between items-center">
                <h2 className="text-xl font-black">Diffusion & Messagerie Club</h2>
                <div className="flex gap-2">
                  <span className="bg-indigo-100 text-indigo-600 px-3 py-1 rounded-full text-[8px] font-black uppercase">Multi-Canaux actif</span>
                </div>
              </div>
              <div className="p-8">
                <div className="space-y-4">
                  <input
                    type="text"
                    placeholder="Titre de l'annonce..."
                    className="w-full bg-slate-50 border-none rounded-2xl p-4 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500"
                    value={newAnnouncement.title}
                    onChange={e => setNewAnnouncement({ ...newAnnouncement, title: e.target.value })}
                  />
                  <textarea
                    placeholder="Message court et important pour vos membres..."
                    className="w-full bg-slate-50 border-none rounded-2xl p-4 text-xs font-medium outline-none focus:ring-2 focus:ring-indigo-500 h-24 resize-none"
                    value={newAnnouncement.content}
                    onChange={e => setNewAnnouncement({ ...newAnnouncement, content: e.target.value })}
                  ></textarea>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={addAnnouncement} className="flex-1 bg-slate-900 text-white py-3 rounded-xl font-black uppercase text-[9px] tracking-widest active:scale-95 transition">Diffuser sur l'App</button>
                    <button className="flex-1 bg-emerald-500 text-white py-3 rounded-xl font-black uppercase text-[9px] tracking-widest active:scale-95 transition flex items-center justify-center gap-2">
                      <i className="fab fa-whatsapp"></i> WhatsApp
                    </button>
                    <button className="flex-1 bg-blue-500 text-white py-3 rounded-xl font-black uppercase text-[9px] tracking-widest active:scale-95 transition flex items-center justify-center gap-2">
                      <i className="fas fa-envelope"></i> Email
                    </button>
                  </div>
                </div>

                <div className="mt-8 space-y-4">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Historique des annonces</p>
                  {localAssociation.announcements?.map(ann => (
                    <div key={ann.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex justify-between items-start">
                      <div>
                        <p className="text-xs font-bold text-slate-800">{ann.title}</p>
                        <p className="text-[10px] text-slate-500 mt-1">{ann.content}</p>
                      </div>
                      <span className="text-[8px] font-bold text-slate-400 uppercase shrink-0">{ann.date}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="bg-slate-900 rounded-[2rem] p-8 text-white h-fit">
            <h3 className="text-lg font-black mb-6">Top Adhérents</h3>
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className="flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 transition">
                  <div className="w-8 h-8 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-[10px] font-bold">{i}</div>
                  <div className="flex-1">
                    <p className="text-xs font-bold">Membre #{200 + i}</p>
                    <p className="text-[10px] text-slate-400">Total: {(15 * i).toFixed(2)}€</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="bg-white p-10 rounded-[3rem] shadow-sm border border-slate-100 max-w-3xl mx-auto space-y-10">
          <section>
            <h2 className="text-xl font-black mb-6 flex items-center gap-3">
              <i className="fas fa-id-card text-indigo-600"></i>
              Informations Légales & Financières
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Enregistrement du Logo</label>
                <div className="flex flex-col sm:flex-row items-center gap-6 p-6 bg-slate-50 rounded-[2rem] border-2 border-dashed border-slate-200 group">
                  <div className="relative">
                    <img src={localAssociation.logo} className="w-20 h-20 rounded-2xl object-cover bg-white shadow-md border" />
                    <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-indigo-600 text-white rounded-full flex items-center justify-center text-xs shadow-lg">
                      <i className="fas fa-check"></i>
                    </div>
                  </div>
                  <div className="flex-1 text-center sm:text-left">
                    <p className="text-sm font-black text-slate-800">Modifier l'identité visuelle</p>
                    <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">Format recommandé : Carré, PNG ou JPG, fond blanc ou transparent.</p>
                    <label className="inline-block mt-3 px-6 py-2 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase cursor-pointer hover:bg-indigo-700 transition active:scale-95 shadow-lg">
                      Choisir un fichier
                      <input type="file" className="hidden" accept="image/*" onChange={handleLogoChange} />
                    </label>
                  </div>
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">RIB (IBAN) pour les reversements (85%)</label>
                <input
                  type="text"
                  placeholder="FR76 3000..."
                  value={localAssociation.rib || ''}
                  onChange={(e) => setLocalAssociation({ ...localAssociation, rib: e.target.value })}
                  className="w-full bg-slate-50 border-none rounded-2xl p-4 text-sm focus:ring-2 focus:ring-indigo-500 outline-none font-mono tracking-wider"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">SIRET</label>
                <input
                  type="text"
                  placeholder="851 000..."
                  value={localAssociation.siret || ''}
                  onChange={(e) => setLocalAssociation({ ...localAssociation, siret: e.target.value })}
                  className="w-full bg-slate-50 border-none rounded-2xl p-4 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Nom Officiel</label>
                <input type="text" value={localAssociation.name} className="w-full bg-slate-50 border-none rounded-2xl p-4 text-sm opacity-60 cursor-not-allowed font-bold" readOnly />
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-black mb-6 flex items-center gap-3">
              <i className="fas fa-palette text-indigo-600"></i>
              Branding de l'App
            </h2>
            <div className="flex items-center gap-6 p-6 bg-slate-50 rounded-[2rem]">
              <div className="relative">
                <input
                  type="color"
                  value={localAssociation.brandingColor}
                  onChange={(e) => setLocalAssociation({ ...localAssociation, brandingColor: e.target.value })}
                  className="w-20 h-20 rounded-2xl cursor-pointer border-4 border-white shadow-xl overflow-hidden"
                />
              </div>
              <div>
                <p className="text-sm font-black text-slate-800">Couleur Signature</p>
                <p className="text-xs text-slate-500 mt-1">S'applique aux boutons, graphiques et widgets de l'application mobile des adhérents.</p>
                <p className="text-[10px] font-bold text-indigo-600 uppercase mt-2">{localAssociation.brandingColor}</p>
              </div>
            </div>
          </section>

          <div className="pt-6 border-t border-slate-100 flex justify-end">
            <button onClick={saveSettings} className="px-10 py-4 bg-slate-900 text-white rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl hover:bg-slate-800 active:scale-95 transition">
              Enregistrer les modifications
            </button>
          </div>
        </div>
      )}

      {activeTab === 'shop' && (
        <div className="space-y-8">
          <div className="bg-indigo-600 rounded-[3rem] p-10 text-white shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32 blur-3xl"></div>
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8 relative z-10">
              <div className="max-w-md">
                <h2 className="text-2xl font-black mb-2">Shop E-commerce Club</h2>
                <p className="text-indigo-100 text-sm font-medium leading-relaxed">
                  Ajoutez vos propres articles pour une vente en dropshipping direct. Le checkout est intégré nativement dans l'app mobile.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3 w-full md:w-auto flex-1 max-w-4xl">
                <input type="text" placeholder="Article / Stage" value={newProduct.name} onChange={e => setNewProduct({ ...newProduct, name: e.target.value })} className="bg-white/20 border-none rounded-xl p-3 placeholder:text-indigo-200 text-[11px] font-bold outline-none focus:ring-1 focus:ring-white text-white md:col-span-2" />
                <input type="number" placeholder="Prix (€)" value={newProduct.price} onChange={e => setNewProduct({ ...newProduct, price: e.target.value })} className="bg-white/20 border-none rounded-xl p-3 placeholder:text-indigo-200 text-[11px] font-bold outline-none focus:ring-1 focus:ring-white text-white" />
                <input type="number" placeholder="Stock" value={newProduct.stock} onChange={e => setNewProduct({ ...newProduct, stock: e.target.value })} className="bg-white/20 border-none rounded-xl p-3 placeholder:text-indigo-200 text-[11px] font-bold outline-none focus:ring-1 focus:ring-white text-white" />
                <select
                  value={newProduct.type}
                  onChange={e => setNewProduct({ ...newProduct, type: e.target.value as ProductType })}
                  className="bg-white/20 border-none rounded-xl p-3 text-indigo-400 text-[11px] font-bold outline-none focus:ring-1 focus:ring-white"
                >
                  <option value={ProductType.REGULAR}>Article</option>
                  <option value={ProductType.STAGE}>Stage</option>
                </select>
                <button onClick={addCustomProduct} className="bg-white text-indigo-600 py-3 rounded-xl font-black uppercase tracking-widest text-[10px] hover:bg-slate-50 transition active:scale-95 shadow-lg md:col-span-1">Ajouter</button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100">
              <h3 className="text-lg font-black mb-6 flex items-center justify-between">
                Catalogue Partenaire
                <span className="text-[9px] bg-slate-100 px-3 py-1 rounded-full text-slate-500 uppercase font-black">Suggestions Réseau</span>
              </h3>
              <div className="space-y-3">
                {adminSuggestedProducts.map(product => {
                  const isHidden = localAssociation.hiddenAdminProductIds?.includes(product.id);
                  return (
                    <div key={product.id} className={`flex items-center gap-4 p-4 rounded-2xl border transition ${isHidden ? 'bg-slate-50 border-slate-100 opacity-40' : 'bg-white border-slate-100 shadow-sm'}`}>
                      <img src={product.image} className="w-12 h-12 rounded-xl object-cover" />
                      <div className="flex-1">
                        <p className="text-xs font-bold text-slate-800">{product.name}</p>
                        <p className="text-xs font-black text-indigo-600">{product.price.toFixed(2)} €</p>
                      </div>
                      <button
                        onClick={() => toggleProductVisibility(product.id)}
                        className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition ${isHidden ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400'}`}
                      >
                        {isHidden ? 'Afficher' : 'Masquer'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100">
              <h3 className="text-lg font-black mb-6 flex items-center justify-between">
                Articles Exclusifs {localAssociation.name}
                <span className="text-[9px] bg-indigo-100 px-3 py-1 rounded-full text-indigo-600 uppercase font-black">Mon Stock</span>
              </h3>
              <div className="space-y-3">
                {(!localAssociation.customProducts || localAssociation.customProducts.length === 0) ? (
                  <div className="p-10 text-center border-2 border-dashed border-slate-100 rounded-[2rem] text-slate-300">
                    Aucun article personnalisé
                  </div>
                ) : (
                  localAssociation.customProducts.map(product => (
                    <div key={product.id} className="flex items-center gap-4 p-4 bg-white border border-slate-100 shadow-sm rounded-2xl">
                      <img src={product.image} className="w-12 h-12 rounded-xl object-cover" />
                      <div className="flex-1">
                        <p className="text-xs font-bold text-slate-800">{product.name}</p>
                        <div className="flex gap-2 mt-1">
                          <p className="text-[10px] font-black text-indigo-600">{product.price.toFixed(2)} €</p>
                          {product.stock !== undefined && (
                            <span className="text-[8px] font-black text-slate-400 uppercase tracking-tighter self-center">• {product.stock} items</span>
                          )}
                          {product.type === ProductType.STAGE && (
                            <span className="bg-amber-100 text-amber-600 px-1.5 py-0.5 rounded text-[7px] font-black uppercase self-center">Stage</span>
                          )}
                        </div>
                      </div>
                      <button className="text-slate-300 hover:text-red-500 transition px-2"><i className="fas fa-trash-alt text-xs"></i></button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'app' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-start">
          <div className="space-y-8">
            <div className="bg-white p-10 rounded-[3rem] shadow-sm border border-slate-100">
              <h2 className="text-2xl font-black mb-4">Diffusez votre Super-App</h2>
              <p className="text-sm text-slate-500 mb-8 leading-relaxed">
                Utilisez ces liens pour enrôler vos membres. Le tracking est inclus pour identifier le club et le membre parrain.
              </p>
              <div className="space-y-4">
                <div>
                  <p className="text-[9px] font-black text-slate-400 uppercase mb-2 ml-1">Lien de téléchargement club</p>
                  <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 break-all text-xs font-mono text-indigo-600 select-all relative group">
                    https://solidarity.club/join?clubId={localAssociation.id}
                    <div className="absolute top-1/2 right-4 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition"><i className="fas fa-copy text-slate-400"></i></div>
                  </div>
                </div>
                <div>
                  <p className="text-[9px] font-black text-slate-400 uppercase mb-2 ml-1">Exemple lien Adhérent (Tracking)</p>
                  <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 break-all text-xs font-mono text-slate-400 select-all">
                    https://solidarity.club/join?clubId={localAssociation.id}&memberId=USER_672
                  </div>
                </div>
              </div>
              <div className="flex gap-4 mt-10">
                <button className="flex-1 bg-slate-900 text-white py-4 rounded-xl font-black uppercase text-[10px] tracking-widest active:scale-95 transition shadow-lg">Générer Packs Diffusions</button>
                <button className="w-14 h-14 border border-slate-200 rounded-xl flex items-center justify-center text-slate-600 active:scale-95 transition"><i className="fas fa-qrcode"></i></button>
              </div>
            </div>
          </div>

          <div className="bg-slate-100 p-10 rounded-[4rem] flex justify-center shadow-inner border border-slate-200">
            <div className="w-[260px] h-[520px] bg-white rounded-[3rem] border-[10px] border-slate-900 shadow-2xl relative overflow-hidden flex flex-col scale-90 sm:scale-100">
              <div className="h-5 bg-slate-900 w-24 absolute top-0 left-1/2 -translate-x-1/2 rounded-b-xl"></div>
              <div className="p-4 pt-6 space-y-4">
                <div className="h-6 bg-slate-100 rounded-full w-full flex items-center px-3 border border-slate-200/50">
                  <img src={localAssociation.logo} className="w-3 h-3 rounded-full mr-2 object-cover" />
                  <div className="w-20 h-1.5 bg-slate-200 rounded-full"></div>
                </div>
                <div className="h-20 rounded-2xl w-full" style={{ backgroundColor: localAssociation.brandingColor, opacity: 0.15 }}></div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="h-24 bg-slate-50 rounded-2xl border border-slate-100"></div>
                  <div className="h-24 bg-slate-50 rounded-2xl border border-slate-100"></div>
                </div>
              </div>
              <div className="mt-auto h-12 bg-white border-t border-slate-100 flex justify-around items-center px-4">
                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: localAssociation.brandingColor }}></div>
                <div className="w-4 h-4 rounded-full bg-slate-100"></div>
                <div className="w-4 h-4 rounded-full bg-slate-100"></div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AssociationView;
