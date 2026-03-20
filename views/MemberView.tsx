import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { Association, Shop, Product, CartItem, ShippingAddress, ProductType, Announcement } from '../types';
import { MOCK_SHOPS, VOUCHER_AMOUNTS, GLOBAL_CATALOG } from '../constants';
import { supabase } from '../services/supabase';

interface Props {
  association: Association;
}

const MemberView: React.FC<Props> = ({ association }) => {
  const { user } = useAuth();
  const [isOnboarded, setIsOnboarded] = useState(false);
  const [hasConsented, setHasConsented] = useState(false);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'home' | 'search' | 'vouchers' | 'club' | 'cart'>('home');
  const [showVoucherModal, setShowVoucherModal] = useState(false);
  const [selectedVoucherShop, setSelectedVoucherShop] = useState<Shop | null>(null);

  // Real Data State
  const [customProducts, setCustomProducts] = useState<Product[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  // E-commerce State
  const [cart, setCart] = useState<CartItem[]>([]);
  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'shipping' | 'payment' | 'success'>('cart');
  const [shipping, setShipping] = useState<ShippingAddress>({ fullName: '', address: '', city: '', zipCode: '', phone: '' });

  useEffect(() => {
    fetchClubData();
  }, [association.id]);

  const fetchClubData = async () => {
    setLoading(true);
    try {
      // Fetch Products
      const { data: productsData } = await supabase
        .from('products')
        .select('*')
        .eq('association_id', association.id);

      if (productsData) setCustomProducts(productsData.map(p => ({ ...p, isCustom: true })));

      // Fetch Announcements
      const { data: annData } = await supabase
        .from('announcements')
        .select('*')
        .eq('association_id', association.id)
        .order('created_at', { ascending: false });

      if (annData) setAnnouncements(annData);
    } catch (err) {
      console.error('Error fetching club data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fusion des produits personnalisés du club et du catalogue global filtré
  const adminSuggested = GLOBAL_CATALOG.filter(p =>
    (p.tags.includes(association.category) || (p.tags.includes('Sport') && association.category === 'Volley')) &&
    !(association.hiddenAdminProductIds || []).includes(p.id)
  );
  const allProducts = [...customProducts, ...adminSuggested];

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const cartTotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);

  // Écran d'onboarding (Première visite)
  if (!isOnboarded) {
    return (
      <div className="flex justify-center bg-slate-100 min-h-full py-8 px-4 font-sans">
        <div className="w-full max-w-[390px] h-[844px] bg-white rounded-[3rem] shadow-2xl border-[12px] border-slate-900 relative overflow-hidden flex flex-col p-8">
          <div className="mt-12 text-center flex flex-col items-center">
            <div className="w-28 h-28 bg-white rounded-3xl shadow-xl p-4 mb-6 border border-slate-50 flex items-center justify-center transform rotate-3">
              <img src={association.logo} className="w-full h-full object-contain" alt="Logo" />
            </div>
            <h1 className="text-2xl font-black text-slate-900 mb-3 leading-tight tracking-tight">Supportez le {association.name}</h1>
            <p className="text-sm text-slate-500 px-2 leading-relaxed font-medium">Installez votre navigateur solidaire et financez votre club à chaque achat du quotidien.</p>
          </div>
          <div className="mt-12 space-y-4 flex-1">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex gap-4 shadow-sm shadow-slate-200/50">
              <i className="fas fa-shopping-cart text-indigo-600 mt-1"></i>
              <p className="text-[11px] text-slate-600"><strong>Boutique Club:</strong> Commandez vos équipements en direct, le club reçoit les bénéfices sans stock.</p>
            </div>
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex gap-4 shadow-sm shadow-slate-200/50">
              <i className="fas fa-search text-emerald-600 mt-1"></i>
              <p className="text-[11px] text-slate-600"><strong>Navigateur Solidaire:</strong> Une barre de recherche Chrome qui active le cashback automatiquement.</p>
            </div>
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex gap-4 shadow-sm shadow-slate-200/50">
              <i className="fas fa-file-invoice-dollar text-amber-600 mt-1"></i>
              <p className="text-[11px] text-slate-600"><strong>CERFA Automatiques:</strong> Vos dons sont tracés et vos reçus fiscaux générés en 1 clic.</p>
            </div>
          </div>
          <div className="mt-auto mb-8 space-y-6">
            <div className="flex gap-4 items-start p-4 bg-indigo-50 rounded-[1.5rem] border border-indigo-100">
              <input
                type="checkbox"
                id="consent"
                className="mt-1 w-5 h-5 rounded-lg border-indigo-300 text-indigo-600 focus:ring-indigo-500"
                checked={hasConsented}
                onChange={(e) => setHasConsented(e.target.checked)}
              />
              <label htmlFor="consent" className="text-[10px] text-slate-600 font-bold leading-relaxed">
                Je consens à ce que mes commissions d'achat soient automatiquement reversées au {association.name}.
              </label>
            </div>
            <button
              onClick={() => hasConsented && setIsOnboarded(true)}
              disabled={!hasConsented}
              className={`w-full py-5 rounded-3xl text-white font-black shadow-xl transition transform active:scale-95 text-xs uppercase tracking-[0.2em] shadow-indigo-100 ${!hasConsented ? 'opacity-30 grayscale cursor-not-allowed' : ''}`}
              style={{ backgroundColor: association.brandingColor }}
            >
              Installer l'App
            </button>
          </div>
          <div className="absolute top-2 left-1/2 -translate-x-1/2 w-32 h-6 bg-slate-900 rounded-full"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-center bg-slate-100 min-h-full py-8 px-4 font-sans">
      <div className="w-full max-w-[390px] h-[844px] bg-white rounded-[3rem] shadow-2xl border-[12px] border-slate-900 relative overflow-hidden flex flex-col">

        {/* Status Bar */}
        <div className="h-10 bg-white flex justify-between items-center px-8 pt-4 z-30">
          <span className="text-xs font-bold tracking-tighter">9:41</span>
          <div className="flex gap-1.5">
            <i className="fas fa-signal text-[10px]"></i>
            <i className="fas fa-wifi text-[10px]"></i>
            <i className="fas fa-battery-full text-[10px]"></i>
          </div>
        </div>

        {/* PERSISTENT CHROME SEARCH BAR */}
        <div className="px-4 py-3 bg-white border-b border-slate-100 z-30 flex flex-col gap-2 shadow-sm">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <div className="flex -space-x-2">
                <div className="w-6 h-6 rounded-full bg-white shadow-sm flex items-center justify-center border border-slate-200 overflow-hidden z-10">
                  <img src={association.logo} className="w-full h-full object-contain" />
                </div>
                <div className="w-6 h-6 rounded-full bg-white shadow-sm flex items-center justify-center border border-slate-200 overflow-hidden z-0">
                  <i className="fab fa-chrome text-blue-500 text-sm"></i>
                </div>
              </div>
              <span className="text-[9px] font-black text-emerald-600 uppercase tracking-tight flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                <i className="fas fa-check-circle"></i> Cashback Activé
              </span>
            </div>
            {cart.length > 0 && (
              <button onClick={() => { setActiveTab('cart'); setCheckoutStep('cart'); }} className="relative w-8 h-8 bg-slate-900 rounded-full flex items-center justify-center text-white transition active:scale-90 shadow-lg">
                <i className="fas fa-shopping-cart text-[10px]"></i>
                <span className="absolute -top-1 -right-1 bg-red-500 text-[8px] font-black w-3.5 h-3.5 rounded-full flex items-center justify-center border border-white leading-none">{cart.reduce((a, b) => a + b.quantity, 0)}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 bg-slate-100 rounded-2xl px-4 py-2.5 border border-slate-200/50 shadow-inner group focus-within:bg-white focus-within:border-indigo-300 focus-within:ring-2 focus-within:ring-indigo-100 transition-all">
            <i className="fab fa-google text-slate-400 text-sm group-focus-within:text-blue-500 transition-colors"></i>
            <input
              type="text"
              placeholder="Recherche Google..."
              className="flex-1 bg-transparent border-none text-xs focus:ring-0 outline-none text-slate-700 font-bold placeholder:text-slate-400"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && search.trim()) {
                  const overlay = document.getElementById('tracking-overlay');
                  if (overlay) {
                    overlay.classList.remove('hidden');
                    setTimeout(() => {
                      const trackingParams = `&ref_club=${association.id}&ref_member=${user?.id || 'guest'}`;
                      window.open(`https://www.google.com/search?q=${encodeURIComponent(search)}${trackingParams}`, '_blank');
                      overlay.classList.add('hidden');
                      setSearch('');
                    }, 2000);
                  }
                }
              }}
            />
            <div className="flex items-center gap-3 text-slate-400">
              <i className="fas fa-microphone text-[10px] hover:text-blue-500 cursor-pointer"></i>
              <i className="fas fa-camera text-[10px] hover:text-blue-500 cursor-pointer"></i>
            </div>
          </div>
        </div>

        {/* MAIN CONTENT AREA */}
        <div className="flex-1 overflow-y-auto pb-24 bg-slate-50 relative">
          {loading && (
            <div className="absolute inset-0 bg-white/50 backdrop-blur-sm z-50 flex items-center justify-center">
              <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          )}

          {/* TAB: HUB / HOME */}
          {activeTab === 'home' && (
            <div className="p-5 space-y-6 animate-in fade-in duration-300">
              {/* Wallet Widget */}
              <div className="bg-slate-900 rounded-[2.5rem] p-7 text-white shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/20 rounded-full -mr-24 -mt-24 blur-3xl"></div>
                <div className="flex justify-between items-start relative z-10">
                  <div>
                    <p className="text-[10px] opacity-60 uppercase font-black tracking-widest mb-1">Cagnotte {association.name}</p>
                    <h3 className="text-4xl font-black tracking-tight">128,45 €</h3>
                  </div>
                  <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center backdrop-blur-md border border-white/10 text-amber-400">
                    <i className="fas fa-coins"></i>
                  </div>
                </div>
                <div className="mt-8 flex gap-3 relative z-10">
                  <button className="flex-1 py-3.5 bg-white text-slate-900 rounded-2xl text-[10px] font-black uppercase tracking-widest active:scale-95 transition shadow-lg">Verser au Club</button>
                  <button className="px-5 py-3.5 bg-white/10 text-white rounded-2xl text-[10px] font-black uppercase backdrop-blur-md active:scale-95 transition"><i className="fas fa-history"></i></button>
                </div>
              </div>

              {/* Monthly Global Impact Widget */}
              <div className="bg-gradient-to-br from-indigo-600 to-indigo-800 rounded-[2.5rem] p-6 text-white shadow-xl relative overflow-hidden">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-[10px] font-black uppercase tracking-widest opacity-80">Impact Global du Mois</h4>
                  <div className="bg-white/20 text-[8px] font-black px-2 py-1 rounded-full uppercase">Février 2024</div>
                </div>
                <div className="flex items-center gap-6">
                  <div className="flex-1">
                    <p className="text-2xl font-black tracking-tight">2 410,50 €</p>
                    <p className="text-[9px] font-bold opacity-60 mt-1">Générés par les 142 adhérents actifs</p>
                  </div>
                  <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center border border-white/20 shadow-inner">
                    <i className="fas fa-heart text-xl animate-pulse"></i>
                  </div>
                </div>
              </div>

              {/* Announcement Feed */}
              {announcements.length > 0 && (
                <div className="space-y-4">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Annonces du Club</p>
                  <div className="space-y-3">
                    {announcements.map((ann) => (
                      <div key={ann.id} className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-12 h-12 bg-indigo-50 rounded-bl-3xl flex items-center justify-center">
                          <i className="fas fa-bullhorn text-indigo-400 text-[10px]"></i>
                        </div>
                        <p className="text-[9px] font-black text-indigo-600 uppercase mb-1">{ann.date || 'Aujourd\'hui'}</p>
                        <h4 className="text-xs font-black text-slate-800 mb-1">{ann.title}</h4>
                        <p className="text-[11px] text-slate-500 font-medium leading-relaxed">{ann.content}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Geolocation Alert Hook */}
              <div className="bg-white border border-slate-100 p-4 rounded-3xl shadow-sm flex items-center gap-4 border-l-4 border-l-emerald-500 animate-in slide-in-from-left">
                <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 shrink-0 border border-emerald-100">
                  <i className="fas fa-map-marker-alt"></i>
                </div>
                <div className="flex-1">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Enseigne Proche</p>
                  <p className="text-xs font-bold text-slate-800">Carrefour Market (150m)</p>
                  <p className="text-[9px] text-emerald-600 font-bold uppercase mt-0.5">Bons d'achat -5% disponibles</p>
                </div>
                <button onClick={() => setActiveTab('vouchers')} className="p-2 text-slate-300 hover:text-slate-600"><i className="fas fa-chevron-right"></i></button>
              </div>

              {/* Match Score Widget */}
              <div className="bg-white rounded-[2rem] p-6 border border-slate-100 shadow-sm relative overflow-hidden">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Score en Direct</h4>
                  <div className="flex gap-1.5 items-center">
                    <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
                    <span className="text-[9px] font-black text-red-500 uppercase">Live</span>
                  </div>
                </div>
                <div className="flex justify-between items-center px-4">
                  <div className="text-center group">
                    <div className="w-12 h-12 rounded-full border-2 border-slate-50 shadow-sm mb-2 flex items-center justify-center p-1 bg-white">
                      <img src={association.logo} className="w-full h-full object-contain" />
                    </div>
                    <p className="text-[9px] font-black uppercase">Elite</p>
                  </div>
                  <div className="text-3xl font-black text-slate-900 tracking-tighter">3 - 1</div>
                  <div className="text-center">
                    <div className="w-12 h-12 rounded-full bg-slate-50 border-2 border-slate-50 shadow-sm mb-2 flex items-center justify-center text-slate-200">
                      <i className="fas fa-shield-alt text-xl"></i>
                    </div>
                    <p className="text-[9px] font-black uppercase text-slate-400">Paris</p>
                  </div>
                </div>
              </div>

              {/* Quick Tiles Hub */}
              <div className="grid grid-cols-4 gap-4 px-2">
                {[
                  { label: 'Matchs', icon: 'fa-calendar-alt', tab: 'club', color: 'bg-orange-50 text-orange-500' },
                  { label: 'Bons', icon: 'fa-ticket-alt', tab: 'vouchers', color: 'bg-blue-50 text-blue-500' },
                  { label: 'Shop', icon: 'fa-shopping-bag', tab: 'club', color: 'bg-indigo-50 text-indigo-500' },
                  { label: 'CERFA', icon: 'fa-file-signature', tab: 'home', color: 'bg-emerald-50 text-emerald-500' }
                ].map((item, i) => (
                  <button key={i} onClick={() => setActiveTab(item.tab as any)} className="flex flex-col items-center gap-2">
                    <div className={`w-14 h-14 ${item.color} rounded-2xl shadow-sm flex items-center justify-center border border-white transition active:scale-90 shadow-slate-200/50`}>
                      <i className={`fas ${item.icon} text-lg`}></i>
                    </div>
                    <span className="text-[9px] font-black text-slate-500 uppercase tracking-tighter">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* TAB: CLUB (CALENDRIER & SHOP DROPSHIPPING) */}
          {activeTab === 'club' && (
            <div className="p-6 space-y-10 animate-in fade-in duration-300">
              {/* Match Schedule */}
              <section>
                <h3 className="text-2xl font-black text-slate-900 tracking-tighter mb-5">Calendrier Officiel</h3>
                <div className="space-y-4">
                  {association.matchSchedule?.map((match) => (
                    <div key={match.id} className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex justify-between items-center group active:scale-[0.98] transition">
                      <div className="flex-1">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">{match.date}</p>
                        <p className="text-base font-black text-slate-800 leading-tight">VS {match.opponent}</p>
                        <p className="text-[10px] text-slate-500 font-bold mt-1 uppercase tracking-tighter">{match.location}</p>
                      </div>
                      <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-lg group-active:scale-90 transition">
                        <i className="fas fa-calendar-plus text-xs"></i>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Shop E-commerce / Dropshipping */}
              <section>
                <div className="flex justify-between items-end mb-5">
                  <h3 className="text-2xl font-black text-slate-900 tracking-tighter">Boutique Club</h3>
                  <span className="text-[9px] font-black text-indigo-600 uppercase">Livraison offerte</span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {allProducts.map((product) => (
                    <div key={product.id} className="bg-white p-4 rounded-[2.5rem] border border-slate-100 shadow-sm group">
                      <div className="aspect-square bg-slate-50 rounded-[2rem] mb-4 overflow-hidden relative shadow-inner">
                        <img src={product.image} className="w-full h-full object-cover group-hover:scale-110 transition duration-500" alt={product.name} />
                        {product.isCustom && (
                          <div className="absolute top-3 left-3 bg-indigo-600 text-white text-[8px] font-black px-2 py-1 rounded-full uppercase shadow-lg">
                            Exclusivité
                          </div>
                        )}
                      </div>
                      <div className="px-1 text-center">
                        <p className="text-[11px] font-black text-slate-800 leading-tight min-h-[2.5em]">{product.name}</p>
                        <p className="text-sm font-black text-indigo-600 mt-2">{product.price.toFixed(2)} €</p>

                        {/* Stock & Type management */}
                        <div className="mt-2 flex justify-center items-center gap-2">
                          {product.stock !== undefined && (
                            <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded ${product.stock > 0 ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
                              {product.stock > 0 ? `${product.stock} en stock` : 'Complet'}
                            </span>
                          )}
                        </div>

                        <button
                          onClick={() => addToCart(product)}
                          disabled={product.stock === 0}
                          className={`mt-4 w-full py-3 rounded-2xl text-[9px] font-black uppercase tracking-widest transition active:scale-95 shadow-md ${product.stock === 0 ? 'bg-slate-100 text-slate-300' : 'bg-slate-900 text-white'}`}
                        >
                          {product.stock === 0 ? 'Indisponible' : 'Acheter'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* TAB: CART / CHECKOUT FLOW (WOO-STYLE HEADLESS) */}
          {activeTab === 'cart' && (
            <div className="p-6 space-y-8 animate-in slide-in-from-right duration-300 h-full flex flex-col">
              <header className="flex items-center gap-4">
                <button onClick={() => setActiveTab('club')} className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500"><i className="fas fa-chevron-left"></i></button>
                <h2 className="text-2xl font-black text-slate-900 tracking-tighter">Mon Panier</h2>
              </header>

              {checkoutStep === 'cart' && (
                <>
                  <div className="flex-1 space-y-4 overflow-y-auto pr-1">
                    {cart.length === 0 ? (
                      <div className="text-center py-20 text-slate-300">
                        <i className="fas fa-shopping-basket text-5xl mb-6 opacity-20 block"></i>
                        <p className="text-sm font-bold">Votre panier est vide</p>
                        <button onClick={() => setActiveTab('club')} className="text-indigo-600 text-xs font-black uppercase mt-4">Découvrir le shop</button>
                      </div>
                    ) : (
                      cart.map(item => (
                        <div key={item.id} className="bg-white p-5 rounded-[2rem] border border-slate-100 flex items-center gap-5 shadow-sm">
                          <img src={item.image} className="w-16 h-16 rounded-2xl object-cover shadow-sm border" />
                          <div className="flex-1">
                            <p className="text-xs font-black text-slate-800 leading-tight">{item.name}</p>
                            <p className="text-xs font-black text-indigo-600 mt-1">{item.price.toFixed(2)} €</p>
                          </div>
                          <div className="flex items-center gap-3 bg-slate-50 p-1.5 rounded-xl border border-slate-100">
                            <button onClick={() => setCart(c => c.map(i => i.id === item.id ? { ...i, quantity: Math.max(1, i.quantity - 1) } : i))} className="w-7 h-7 rounded-lg bg-white text-slate-500 text-[10px] shadow-sm"><i className="fas fa-minus"></i></button>
                            <span className="text-xs font-black w-4 text-center">{item.quantity}</span>
                            <button onClick={() => setCart(c => c.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i))} className="w-7 h-7 rounded-lg bg-white text-slate-500 text-[10px] shadow-sm"><i className="fas fa-plus"></i></button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  {cart.length > 0 && (
                    <div className="bg-white p-7 rounded-[2.5rem] shadow-2xl border border-slate-100 mt-auto">
                      <div className="flex justify-between items-center mb-6 px-2">
                        <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Total Commande</span>
                        <span className="text-2xl font-black text-slate-900">{cartTotal.toFixed(2)} €</span>
                      </div>
                      <button onClick={() => setCheckoutStep('shipping')} className="w-full py-5 bg-slate-900 text-white rounded-3xl font-black uppercase tracking-widest text-xs shadow-xl active:scale-95 transition">Passer à la livraison</button>
                    </div>
                  )}
                </>
              )}

              {checkoutStep === 'shipping' && (
                <div className="space-y-8 animate-in slide-in-from-right">
                  <p className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Adresse de Livraison</p>
                  <div className="space-y-4">
                    <input type="text" placeholder="Nom Complet" className="w-full bg-white border border-slate-100 rounded-[1.5rem] p-5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm" value={shipping.fullName} onChange={e => setShipping({ ...shipping, fullName: e.target.value })} />
                    <input type="text" placeholder="Adresse complète" className="w-full bg-white border border-slate-100 rounded-[1.5rem] p-5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm" value={shipping.address} onChange={e => setShipping({ ...shipping, address: e.target.value })} />
                    <div className="flex gap-4">
                      <input type="text" placeholder="Ville" className="w-full bg-white border border-slate-100 rounded-[1.5rem] p-5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm" value={shipping.city} onChange={e => setShipping({ ...shipping, city: e.target.value })} />
                      <input type="text" placeholder="Code Postal" className="w-32 bg-white border border-slate-100 rounded-[1.5rem] p-5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm" value={shipping.zipCode} onChange={e => setShipping({ ...shipping, zipCode: e.target.value })} />
                    </div>
                    <input type="text" placeholder="Téléphone (pour le transporteur)" className="w-full bg-white border border-slate-100 rounded-[1.5rem] p-5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm" value={shipping.phone} onChange={e => setShipping({ ...shipping, phone: e.target.value })} />
                  </div>
                  <button onClick={() => setCheckoutStep('payment')} className="w-full py-5 bg-slate-900 text-white rounded-3xl font-black uppercase tracking-widest text-xs shadow-xl active:scale-95 transition">Mode de Paiement</button>
                  <button onClick={() => setCheckoutStep('cart')} className="w-full text-slate-400 text-[10px] font-black uppercase tracking-widest">Retour au panier</button>
                </div>
              )}

              {checkoutStep === 'payment' && (
                <div className="space-y-8 animate-in slide-in-from-right">
                  <p className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Sélectionner un paiement</p>
                  <div className="space-y-4">
                    <div className="p-6 bg-indigo-50 rounded-[2rem] border-2 border-indigo-600 flex items-center justify-between shadow-sm">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-8 bg-white rounded-md border border-slate-100 flex items-center justify-center"><i className="fab fa-cc-visa text-indigo-600"></i></div>
                        <span className="text-sm font-black text-indigo-900">Carte Visa •••• 4242</span>
                      </div>
                      <i className="fas fa-check-circle text-indigo-600 text-xl"></i>
                    </div>
                    <div className="p-6 bg-white rounded-[2rem] border border-slate-100 flex items-center justify-between opacity-50 grayscale">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-8 bg-slate-50 rounded-md border border-slate-100 flex items-center justify-center"><i className="fab fa-apple-pay text-2xl"></i></div>
                        <span className="text-sm font-black text-slate-400">Apple Pay</span>
                      </div>
                    </div>
                  </div>
                  <div className="bg-emerald-50 p-5 rounded-[2rem] border border-emerald-100 flex gap-4">
                    <i className="fas fa-shield-alt text-emerald-600 mt-1"></i>
                    <p className="text-[10px] text-emerald-800 leading-relaxed font-bold">
                      En validant cet achat, vous générez <strong>{(cartTotal * 0.15).toFixed(2)} €</strong> de commission solidaire qui seront reversés directement au club.
                    </p>
                  </div>
                  <button onClick={() => { setCheckoutStep('success'); setCart([]); }} className="w-full py-5 bg-emerald-600 text-white rounded-3xl font-black uppercase tracking-widest text-xs shadow-xl active:scale-95 transition">Confirmer & Payer {cartTotal.toFixed(2)} €</button>
                </div>
              )}

              {checkoutStep === 'success' && (
                <div className="flex-1 flex flex-col items-center justify-center text-center space-y-8 animate-in zoom-in duration-500">
                  <div className="w-24 h-24 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center text-4xl shadow-inner animate-bounce">
                    <i className="fas fa-check"></i>
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-slate-900 mb-2">Commande Reçue !</h3>
                    <p className="text-sm text-slate-500 px-8 leading-relaxed font-medium">Votre commande est transmise en dropshipping. Vous recevrez un mail de suivi sous 48h.</p>
                  </div>
                  <button onClick={() => { setActiveTab('home'); setCheckoutStep('cart'); }} className="px-10 py-4 bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl active:scale-95 transition">Retour au Hub</button>
                </div>
              )}
            </div>
          )}

          {/* VOUCHERS TAB (BONS D'ACHAT) */}
          {activeTab === 'vouchers' && (
            <div className="p-6 space-y-8 animate-in fade-in duration-300">
              <h2 className="text-2xl font-black text-slate-900 tracking-tighter">Bons d'Achat</h2>
              <div className="space-y-4">
                {MOCK_SHOPS.map((shop) => (
                  <div key={shop.id} onClick={() => { setSelectedVoucherShop(shop); setShowVoucherModal(true); }} className="bg-white p-5 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-5 cursor-pointer active:scale-[0.98] transition group">
                    <div className="w-16 h-16 bg-slate-50 rounded-2xl p-3 shrink-0 flex items-center justify-center shadow-inner">
                      <img src={shop.logo} className="w-full h-full object-contain" />
                    </div>
                    <div className="flex-1">
                      <p className="text-base font-black text-slate-800 leading-tight">{shop.name}</p>
                      <p className="text-[11px] font-black text-emerald-600 uppercase mt-0.5">Remise immédiate -{shop.cashbackRate}%</p>
                    </div>
                    <div className="text-slate-200 group-hover:text-indigo-600 transition pr-2"><i className="fas fa-chevron-right"></i></div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SEARCH TAB (GOOGLE STYLE) */}
          {activeTab === 'search' && (
            <div className="h-full flex flex-col items-center justify-center p-6 animate-in fade-in duration-500 bg-white relative">

              {/* Google Logo Area */}
              <div className="flex flex-col items-center mb-8">
                <img
                  src="https://www.google.com/images/branding/googlelogo/2x/googlelogo_color_272x92dp.png"
                  className="w-40 md:w-52 object-contain mb-6"
                  alt="Google"
                />
                <div className="flex items-center gap-2 bg-indigo-50 px-4 py-1.5 rounded-full border border-indigo-100">
                  <i className="fas fa-shield-alt text-indigo-600 text-xs"></i>
                  <span className="text-[10px] font-black text-indigo-800 uppercase tracking-wide">Cashback Solidaire Activé</span>
                </div>
              </div>

              {/* Search Bar */}
              <div className="w-full max-w-md relative group z-20">
                <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-[2rem] px-5 py-3.5 shadow-sm hover:shadow-md transition-shadow focus-within:shadow-md focus-within:border-slate-300">
                  <i className="fas fa-search text-slate-400 text-sm"></i>
                  <input
                    type="text"
                    className="flex-1 bg-transparent border-none outline-none text-sm text-slate-800 placeholder:text-slate-400 font-medium"
                    placeholder="Recherchez sur Google..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && search.trim()) {
                        // Trigger Search
                        const query = search;
                        // Visual feedback before opening
                        const btn = document.getElementById('search-btn');
                        if (btn) btn.click();
                      }
                    }}
                  />
                  {search && (
                    <button onClick={() => setSearch('')} className="text-slate-400 hover:text-slate-600">
                      <i className="fas fa-times"></i>
                    </button>
                  )}
                  <div className="border-l border-slate-200 pl-3 flex items-center gap-3">
                    <i className="fas fa-microphone text-blue-500 text-sm cursor-pointer"></i>
                    <i className="fas fa-camera text-blue-500 text-sm cursor-pointer"></i>
                  </div>
                </div>
              </div>

              {/* Buttons */}
              <div className="flex gap-3 mt-8">
                <button
                  id="search-btn"
                  onClick={() => {
                    if (!search.trim()) return;
                    // Simulate Tracking Activation
                    const overlay = document.getElementById('tracking-overlay');
                    if (overlay) {
                      overlay.classList.remove('hidden');
                      setTimeout(() => {
                        const trackingParams = `&ref_club=${association.id}&ref_member=${user?.id || 'guest'}`;
                        window.open(`https://www.google.com/search?q=${encodeURIComponent(search)}${trackingParams}`, '_blank');
                        overlay.classList.add('hidden');
                        setSearch('');
                      }, 2000);
                    }
                  }}
                  className="px-6 py-2.5 bg-slate-50 text-slate-600 text-xs font-medium rounded-md hover:bg-slate-100 border border-transparent hover:border-slate-200 transition"
                >
                  Recherche Google
                </button>
                <button className="px-6 py-2.5 bg-slate-50 text-slate-600 text-xs font-medium rounded-md hover:bg-slate-100 border border-transparent hover:border-slate-200 transition">
                  J'ai de la chance
                </button>
              </div>

              {/* Secure Footer */}
              <div className="absolute bottom-8 text-center space-y-2">
                <p className="text-[10px] text-slate-400">
                  Google offert par <span className="font-bold text-slate-600">Solidarity App</span>
                </p>
                <div className="flex justify-center gap-4 text-[10px] text-slate-400">
                  <span>Confidentialité</span>
                  <span>Conditions</span>
                  <span>Paramètres</span>
                </div>
              </div>



            </div>
          )}
        </div>

        {/* BOTTOM NAV BAR (Always Visible) */}
        <nav className="h-20 bg-white/95 backdrop-blur-xl border-t border-slate-100 flex items-center justify-around px-4 absolute bottom-0 left-0 right-0 z-40">
          {[
            { id: 'home', icon: 'fa-th-large', label: 'Hub' },
            { id: 'search', icon: 'fa-search', label: 'Web' },
            { id: 'vouchers', icon: 'fa-ticket-alt', label: 'Bons' },
            { id: 'club', icon: 'fa-shield-alt', label: 'Club' }
          ].map((tab) => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id as any)} className={`flex flex-col items-center gap-1.5 transition-all duration-300 ${activeTab === tab.id ? 'text-slate-900' : 'text-slate-300 hover:text-slate-500'}`}>
              <div className={`w-8 h-1 rounded-full mb-1 transition-all duration-500 ${activeTab === tab.id ? 'bg-slate-900' : 'bg-transparent'}`}></div>
              <i className={`fas ${tab.icon} text-[1.3rem]`}></i>
              <span className="text-[8px] font-black uppercase tracking-[0.2em]">{tab.label}</span>
            </button>
          ))}
        </nav>

        {/* Modal Voucher Selection */}
        {showVoucherModal && selectedVoucherShop && (
          <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-md z-[100] flex items-end animate-in fade-in duration-300">
            <div className="w-full bg-white rounded-t-[3.5rem] p-10 animate-in slide-in-from-bottom duration-500 shadow-2xl">
              <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mb-10"></div>
              <div className="flex items-center gap-5 mb-10">
                <div className="w-20 h-20 bg-slate-50 rounded-3xl p-4 border border-slate-100 shadow-sm">
                  <img src={selectedVoucherShop.logo} className="w-full h-full object-contain" />
                </div>
                <div>
                  <h4 className="text-2xl font-black text-slate-900 tracking-tight">{selectedVoucherShop.name}</h4>
                  <p className="text-sm font-black text-emerald-600">Remise immédiate -{selectedVoucherShop.cashbackRate}%</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4 mb-10">
                {VOUCHER_AMOUNTS.map(a => (
                  <button key={a} className="py-5 rounded-[1.5rem] border-2 border-slate-100 text-slate-900 font-black hover:border-indigo-600 hover:text-indigo-600 hover:bg-indigo-50 transition active:scale-95">
                    {a}€
                  </button>
                ))}
              </div>
              <button className="w-full py-5 bg-slate-900 text-white rounded-3xl font-black uppercase tracking-[0.2em] text-xs shadow-xl active:scale-95 transition mb-3">
                Générer le bon
              </button>
              <button onClick={() => setShowVoucherModal(false)} className="w-full py-5 bg-slate-100 text-slate-500 rounded-3xl font-black uppercase tracking-[0.2em] text-xs active:scale-95 transition">
                Annuler
              </button>
            </div>
          </div>
        )}

        {/* Hidden Overlay for Tracking Animation (Moved to Global Scope) */}
        <div id="tracking-overlay" className="absolute inset-0 bg-slate-900/90 backdrop-blur-sm z-[200] hidden flex flex-col items-center justify-center text-white animate-in fade-in duration-300 rounded-[3rem]">
          <div className="w-20 h-20 bg-indigo-600 rounded-3xl flex items-center justify-center mb-6 shadow-[0_0_50px_rgba(79,70,229,0.5)] animate-bounce">
            <i className="fas fa-link text-3xl"></i>
          </div>
          <h3 className="text-2xl font-black mb-2 tracking-tight">Activation du Cashback</h3>
          <p className="text-indigo-200 font-medium text-sm mb-8 animate-pulse">Synchronisation avec le club...</p>
          <div className="w-48 h-1 bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-indigo-500 animate-[loading_1.5s_ease-in-out]"></div>
          </div>
        </div>

        <div className="absolute top-2 left-1/2 -translate-x-1/2 w-32 h-6 bg-slate-900 rounded-full z-50"></div>
      </div>
    </div>
  );
};

export default MemberView;
