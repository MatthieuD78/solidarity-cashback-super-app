
import { Association, Shop, Product, ProductType } from './types';

export const GLOBAL_CATALOG: Product[] = [
  { id: 'p1', name: 'Sac de sport Premium', price: 29.90, image: 'https://picsum.photos/id/26/400/400', tags: ['Sport'], type: ProductType.REGULAR, stock: 50 },
  { id: 'p2', name: 'Gourde Inox 1L', price: 15.00, image: 'https://picsum.photos/id/20/400/400', tags: ['Sport', 'Musique', 'Animaux'], type: ProductType.REGULAR, stock: 100 },
  { id: 'p3', name: 'Ballon Volley Pro A', price: 49.00, image: 'https://picsum.photos/id/30/400/400', tags: ['Volley'], type: ProductType.REGULAR, stock: 20 },
  { id: 'p4', name: 'T-shirt Performance', price: 19.99, image: 'https://picsum.photos/id/40/400/400', tags: ['Sport'], type: ProductType.REGULAR, stock: 30 },
  { id: 'p5', name: 'Hanche de Saxo (Boite)', price: 35.00, image: 'https://picsum.photos/id/50/400/400', tags: ['Musique'], type: ProductType.REGULAR, stock: 15 },
  { id: 'p6', name: 'Pupitre Pliable', price: 22.00, image: 'https://picsum.photos/id/60/400/400', tags: ['Musique'], type: ProductType.REGULAR, stock: 10 },
  { id: 'p7', name: 'Laisse Enrouleur 5m', price: 18.50, image: 'https://picsum.photos/id/70/400/400', tags: ['Animaux'], type: ProductType.REGULAR, stock: 25 },
];

export const MOCK_ASSOCIATIONS: Association[] = [
  {
    id: '1',
    name: 'Volley Club Elite',
    logo: 'https://images.unsplash.com/photo-1592656670411-2918d7db425a?w=200&h=200&fit=crop',
    category: 'Volley',
    totalDonations: 4520,
    pendingCerfas: 12,
    brandingColor: '#4f46e5',
    affiliationNumber: 'FFVB-2024-001',
    hiddenAdminProductIds: [],
    customProducts: [
      { id: 'cp1', name: 'Maillot Collector 2024', price: 65.00, image: 'https://picsum.photos/id/101/400/400', tags: ['Volley'], isCustom: true, type: ProductType.REGULAR, stock: 10 },
      { id: 'stage1', name: 'Stage de Pâques Intensif', price: 150.00, image: 'https://picsum.photos/id/103/400/400', tags: ['Volley'], isCustom: true, type: ProductType.STAGE, stock: 2, description: "Stage intensif de 3 jours pour préparer la fin de saison." }
    ],
    announcements: [
      { id: 'a1', title: 'Assemblée Générale', content: 'Rendez-vous le 12 Mars à 19h00.', date: '2024-02-05', channels: ['APP', 'WHATSAPP'] }
    ],
    consentRequired: true,
    matchSchedule: [
      { id: 'm1', opponent: 'Paris Volley', date: 'Samedi 15 Oct. - 20:00', location: 'Stade Municipal' },
      { id: 'm2', opponent: 'Cannes VB', date: 'Mardi 22 Oct. - 19:30', location: 'Palais des Victoires' },
      { id: 'm3', opponent: 'Montpellier', date: 'Dimanche 30 Oct. - 17:00', location: 'Stade Municipal' }
    ]
  },
  {
    id: '2',
    name: 'École de Musique Paris 12',
    logo: 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=200&h=200&fit=crop',
    category: 'Musique',
    totalDonations: 3100,
    pendingCerfas: 5,
    brandingColor: '#db2777',
    hiddenAdminProductIds: [],
    customProducts: []
  }
];

export const MOCK_SHOPS: Shop[] = [
  { id: 's1', name: 'Fnac', cashbackRate: 4.5, logo: 'https://upload.wikimedia.org/wikipedia/commons/2/2e/Fnac_Logo.svg', category: 'Loisirs' },
  { id: 's2', name: 'Carrefour', cashbackRate: 2.0, logo: 'https://upload.wikimedia.org/wikipedia/en/1/12/Carrefour_logo.svg', category: 'Alimentation' },
  { id: 's3', name: 'Decathlon', cashbackRate: 6.0, logo: 'https://upload.wikimedia.org/wikipedia/commons/0/08/Decathlon_Logo.svg', category: 'Sport' },
  { id: 's4', name: 'IKEA', cashbackRate: 3.5, logo: 'https://upload.wikimedia.org/wikipedia/commons/c/c5/Ikea_logo.svg', category: 'Maison' },
  { id: 's5', name: 'Adidas', cashbackRate: 7.0, logo: 'https://upload.wikimedia.org/wikipedia/commons/2/20/Adidas_Logo.svg', category: 'Sport' }
];

export const VOUCHER_AMOUNTS = [10, 20, 50, 100, 200];
