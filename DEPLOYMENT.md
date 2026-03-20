# 🚀 Guide de Déploiement - Solidarity Cashback Super App

## 📋 Prérequis

- Compte GitHub avec repository créé
- Compte Vercel (projet connecté)
- Compte Supabase (projet créé)
- Hébergement WordPress avec WooCommerce installé
- Domaine configuré pour WordPress

---

## 🛠️ Étape 1: Configuration Supabase

### 1.1 Créer les tables
```sql
-- Exécuter dans le dashboard Supabase > SQL Editor
CREATE TABLE associations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  logo TEXT,
  category TEXT,
  total_donations DECIMAL DEFAULT 0,
  pending_cerfas INTEGER DEFAULT 0,
  branding_color TEXT,
  siret TEXT,
  rib TEXT,
  affiliation_number TEXT,
  consent_required BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE members (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  association_id UUID REFERENCES associations(id),
  user_id UUID REFERENCES auth.users(id),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  join_date TIMESTAMP DEFAULT NOW()
);

CREATE TABLE products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  woocommerce_id INTEGER UNIQUE,
  name TEXT NOT NULL,
  price DECIMAL NOT NULL,
  image TEXT,
  tags TEXT[],
  type TEXT DEFAULT 'REGULAR',
  stock INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  member_id UUID REFERENCES members(id),
  association_id UUID REFERENCES associations(id),
  amount DECIMAL NOT NULL,
  cashback_amount DECIMAL NOT NULL,
  woocommerce_order_id INTEGER,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Function pour incrémenter les dons
CREATE OR REPLACE FUNCTION increment_donations(association_id UUID, amount DECIMAL)
RETURNS void AS $$
BEGIN
  UPDATE associations 
  SET total_donations = total_donations + amount 
  WHERE id = association_id;
END;
$$ LANGUAGE plpgsql;
```

### 1.2 Configurer l'authentification
- Activer Email/Password auth dans Supabase Auth
- Configurer les redirections:
  - Site URL: `https://your-vercel-app.vercel.app`
  - Redirect URLs: `https://your-vercel-app.vercel.app/**`

---

## 🛠️ Étape 2: Configuration WordPress/WooCommerce

### 2.1 Plugins requis
```bash
# Installer depuis le dashboard WordPress
- WooCommerce
- JWT Authentication for WP REST API
- WooCommerce REST API
- Custom Post Type UI (optionnel)
```

### 2.2 Configuration API REST
1. WooCommerce > Settings > Advanced > REST API
2. Créer une nouvelle clé API:
   - App name: "Solidarity Cashback"
   - Permissions: "Read/Write"
3. Noter le Consumer Key et Consumer Secret

### 2.3 Configurer JWT Auth
Dans `wp-config.php`, ajouter:
```php
define('JWT_AUTH_SECRET_KEY', 'your-secret-key');
define('JWT_AUTH_CORS_ENABLE', true);
```

### 2.4 Webhook pour sync Supabase
Créer un plugin custom ou ajouter au `functions.php` du thème:
```php
// wp-content/themes/your-theme/functions.php
add_action('woocommerce_order_status_completed', 'sync_order_to_supabase');

function sync_order_to_supabase($order_id) {
    $order = wc_get_order($order_id);
    $association_id = $order->get_meta('_association_id');
    $member_id = $order->get_meta('_member_id');
    
    if (!$association_id || !$member_id) return;
    
    $data = [
        'woocommerce_order_id' => $order_id,
        'member_id' => $member_id,
        'association_id' => $association_id,
        'amount' => $order->get_total(),
        'cashback_amount' => $order->get_total() * 0.05,
        'status' => 'completed'
    ];
    
    wp_remote_post('https://your-supabase-url/rest/v1/transactions', [
        'headers' => [
            'Authorization' => 'Bearer YOUR_SUPABASE_SERVICE_KEY',
            'Content-Type' => 'application/json',
            'Prefer' => 'return=representation'
        ],
        'body' => json_encode($data)
    ]);
}
```

---

## 🛠️ Étape 3: Configuration Vercel

### 3.1 Connecter le repository
1. Se connecter à Vercel
2. "Add New Project" > Importer depuis GitHub
3. Sélectionner le repository `solidarity-cashback-super-app`

### 3.2 Variables d'environnement
Dans Vercel > Settings > Environment Variables:
```
VITE_SUPABASE_URL=your-supabase-project-url
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_WORDPRESS_API_URL=https://your-domain.com/wp-json/wc/v3
VITE_GEMINI_API_KEY=your-gemini-api-key
```

### 3.3 Configuration Build
- Build Command: `npm run build`
- Output Directory: `dist`
- Install Command: `npm install`

---

## 🛠️ Étape 4: Configuration GitHub Actions

### 4.1 Secrets GitHub
Dans GitHub repo > Settings > Secrets:
```
VERCEL_TOKEN=your-vercel-token
VERCEL_ORG_ID=your-vercel-org-id
VERCEL_PROJECT_ID=your-vercel-project-id
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-key
FTP_SERVER=your-ftp-server
FTP_USERNAME=your-ftp-username
FTP_PASSWORD=your-ftp-password
```

### 4.2 Workflow déjà configuré
Le fichier `.github/workflows/deploy.yml` est prêt à l'emploi.

---

## 🚀 Déploiement Initial

### 1. Push vers GitHub
```bash
git add .
git commit -m "Setup deployment configuration"
git push origin main
```

### 2. Vérifier les déploiements
- GitHub Actions devrait lancer le workflow
- Vercel devrait déployer automatiquement
- WordPress theme devrait être uploadé via FTP

### 3. Tester l'intégration
```bash
# Tester la connexion Supabase
curl https://your-supabase-url/rest/v1/associations

# Tester l'API WooCommerce
curl https://your-domain.com/wp-json/wc/v3/products \
  -u consumer_key:consumer_secret
```

---

## 🔧 Maintenance et Monitoring

### Surveillance
- **Vercel Analytics**: Monitoring performance frontend
- **Supabase Logs**: Monitoring base de données et auth
- **WooCommerce Reports**: Monitoring ventes et commandes
- **GitHub Actions**: Monitoring CI/CD

### Backups
- **Supabase**: Backups automatiques inclus
- **WordPress**: Configurer backups réguliers (plugins comme UpdraftPlus)
- **Code**: Versionné sur GitHub

### Mises à jour
```bash
# Dépendances frontend
npm update
npm audit fix

# WordPress plugins
# Mettre à jour depuis le dashboard WordPress

# Supabase
# Vérifier les mises à jour dans le dashboard Supabase
```

---

## 🐛 Dépannage Commun

### Erreurs CORS (Supabase)
```sql
-- Dans Supabase SQL Editor
ALTER TABLE associations ENABLE ROW LEVEL SECURITY;
```

### Erreurs API WooCommerce
- Vérifier les permissions API keys
- S'assurer que les permaliens WordPress sont en "Post name"
- Vérifier la configuration HTTPS

### Erreurs Vercel Build
- Vérifier les variables d'environnement
- S'assurer que `package.json` est correct
- Vérifier les imports relatifs

---

## 📞 Support

- **Documentation Vercel**: https://vercel.com/docs
- **Documentation Supabase**: https://supabase.com/docs
- **Documentation WooCommerce**: https://woocommerce.com/documentation/
- **GitHub Actions**: https://docs.github.com/en/actions
