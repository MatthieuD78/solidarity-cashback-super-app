# 🚀 Guide d'Installation O2Switch pour Solidarity Cashback

## 📋 Prérequis O2Switch
- Compte hébergement O2Switch actif
- Accès panel cPanel
- Accès SSH (recommandé)
- Nom de domaine disponible

---

## 🎯 Étape 1: Créer le sous-domaine

### Via cPanel O2Switch
1. Connectez-vous à votre cPanel: `https://votredomaine.com:2083`
2. Allez dans **"Domaines"** → **"Sous-domaines"**
3. Créez un nouveau sous-domaine:
   ```
   Sous-domaine: solidarity
   Domaine: votredomaine.com
   Répertoire: /solidarity
   ```
4. Cliquez sur **"Créer"**

### Via SSH (alternative)
```bash
# Connectez-vous en SSH à votre serveur O2Switch
ssh utilisateur@votredomaine.com

# Créer le répertoire
mkdir -p ~/www/solidarity.votredomaine.com
cd ~/www/solidarity.votredomaine.com
```

---

## 🎯 Étape 2: Installation WordPress

### Méthode A: Installation automatique O2Switch
1. Dans cPanel → **"Applications"** → **"WordPress"**
2. Cliquez sur **"Installer WordPress"**
3. Configuration:
   ```
   Domaine: solidarity.votredomaine.com
   Répertoire: (laisser vide)
   Titre du site: Solidarity Cashback
   Description: Plateforme de cashback solidaire
   Admin: admin_solidarity
   Mot de passe: [générer un mot de passe fort]
   Email: admin@votredomaine.com
   ```
4. Cochez **"Installation SSL"** (Let's Encrypt)
5. Cliquez sur **"Installer"**

### Méthode B: Installation manuelle via SSH
```bash
# Télécharger et extraire WordPress
cd ~/www/solidarity.votredomaine.com
wget https://wordpress.org/latest.tar.gz
tar -xzf latest.tar.gz --strip-components=1
rm latest.tar.gz

# Créer la base de données via cPanel ou:
mysql -u root -p << EOF
CREATE DATABASE solidarity_wp;
CREATE USER 'solidarity_user'@'localhost' IDENTIFIED BY 'MotDePasseSuperSecurise123!';
GRANT ALL PRIVILEGES ON solidarity_wp.* TO 'solidarity_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
EOF

# Configurer wp-config.php
cp wp-config-sample.php wp-config.php
```

---

## 🎯 Étape 3: Configuration WordPress

### 1. Configuration wp-config.php
Éditez `wp-config.php` et ajoutez:
```php
// Informations base de données
define('DB_NAME', 'solidarity_wp');
define('DB_USER', 'solidarity_user');
define('DB_PASSWORD', 'MotDePasseSuperSecurise123!');

// Clés uniques (générées automatiquement)
// Visitez: https://api.wordpress.org/secret-key/1.1/salt/

// Configuration JWT
define('JWT_AUTH_SECRET_KEY', 'votre-cle-secrete-ici');
define('JWT_AUTH_CORS_ENABLE', true);

// Optimisations
define('WP_MEMORY_LIMIT', '256M');
define('WP_MAX_MEMORY_LIMIT', '512M');
```

### 2. Permissions via SSH
```bash
# Permissions sécurisées
find . -type d -exec chmod 755 {} \;
find . -type f -exec chmod 644 {} \;
chown -R www-data:www-data .

# Permissions wp-config (plus restrictives)
chmod 600 wp-config.php
```

---

## 🎯 Étape 4: Installation Plugins

### Via l'admin WordPress
1. Connectez-vous: `https://solidarity.votredomaine.com/wp-admin`
2. **Extensions** → **"Ajouter"**
3. Installez et activez:
   - **WooCommerce**
   - **JWT Authentication for WP REST API**
   - **WooCommerce REST API**
   - **WP-CLI** (via SSH si nécessaire)

### Via SSH (plus rapide)
```bash
# Télécharger les plugins
cd wp-content/plugins
wget https://downloads.wordpress.org/plugin/woocommerce.9.1.4.zip
wget https://downloads.wordpress.org/plugin/jwt-authentication-for-wp-rest-api.1.3.1.zip
wget https://downloads.wordpress.org/plugin/woocommerce-rest-api.1.0.9.zip

# Extraire
unzip woocommerce.9.1.4.zip
unzip jwt-authentication-for-wp-rest-api.1.3.1.zip
unzip woocommerce-rest-api.1.0.9.zip

# Nettoyer
rm *.zip

# Permissions
chown -R www-data:www-data .
find . -type d -exec chmod 755 {} \;
find . -type f -exec chmod 644 {} \;
```

---

## 🎯 Étape 5: Configuration WooCommerce

### 1. Setup initial WooCommerce
1. Allez dans **WooCommerce** → **"Configuration"**
2. Configurez:
   - **Adresse de la boutique**: France
   - **Devise**: EUR (€)
   - **Ventes**: Activer si applicable
   - **Paiements**: Configurer Stripe/PayPal

### 2. Configuration API REST
1. **WooCommerce** → **"Paramètres"** → **"Avancé"** → **"REST API"**
2. **"Ajouter une clé"**:
   ```
   Description: Solidarity Cashback API
   Utilisateur: admin_solidarity
   Permissions: Lire/Écrire
   ```
3. **Notez le Consumer Key et Consumer Secret**

### 3. Configuration des permaliens
1. **Réglages** → **"Permaliens"**
2. Choisissez **"Nom de l'article"**
3. Sauvegardez

---

## 🎯 Étape 6: Installation Thème Solidarity

### Via FTP/SSH
```bash
# Créer le répertoire du thème
mkdir -p wp-content/themes/solidarity-theme

# Copier les fichiers du thème (depuis votre projet local)
# Transférez le contenu du dossier wordpress-theme/
# dans wp-content/themes/solidarity-theme/

# Via SCP depuis votre machine locale:
scp -r wordpress-theme/* utilisateur@votredomaine.com:~/www/solidarity.votredomaine.com/wp-content/themes/solidarity-theme/

# Permissions
ssh utilisateur@votredomaine.com
cd ~/www/solidarity.votredomaine.com/wp-content/themes/solidarity-theme
chown -R www-data:www-data .
find . -type d -exec chmod 755 {} \;
find . -type f -exec chmod 644 {} \;
```

### Activation du thème
1. **Apparence** → **"Thèmes"**
2. Activez **"Solidarity Cashback"**
3. Cliquez sur **"Personnaliser"** si nécessaire

---

## 🎯 Étape 7: Configuration Supabase

### 1. Créer le projet Supabase
1. Allez sur [supabase.com](https://supabase.com)
2. **"New Project"**
3. Configuration:
   ```
   Organisation: VotreNom
   Nom du projet: solidarity-cashback
   Mot de passe base: [mot de passe fort]
   Région: Europe (Paris)
   ```
4. Attendre le déploiement (2-3 minutes)

### 2. Créer les tables
Dans le dashboard Supabase → **"SQL Editor"** → **"New query"**:
```sql
-- Copiez-collez le SQL depuis DEPLOYMENT.md
CREATE TABLE associations (...);
CREATE TABLE members (...);
CREATE TABLE products (...);
CREATE TABLE transactions (...);
```

### 3. Configuration Auth
1. **Authentication** → **"Settings"**
2. **Site URL**: `https://solidarity.votredomaine.com`
3. **Redirect URLs**: `https://solidarity.votredomaine.com/**`

### 4. Récupérer les clés
1. **Settings** → **"API"**
2. Notez:
   - **Project URL** (ex: `https://xxxxxxxx.supabase.co`)
   - **anon public** key
   - **service_role** key (garder secrète)

---

## 🎯 Étape 8: Finalisation WordPress

### 1. Configurer les clés Supabase
1. **Solidarity** → **"Settings"** (dans l'admin WordPress)
2. Remplissez:
   ```
   URL Supabase: https://votre-projet.supabase.co
   Clé Service Supabase: votre-service-role-key
   Association par défaut: default-association-id
   ```

### 2. Synchroniser les produits
1. Dans la page **Solidarity Settings**
2. Cliquez sur **"Synchroniser les produits"**
3. Vérifiez que les produits apparaissent dans Supabase

### 3. Tester le checkout
1. Allez sur la boutique
2. Ajoutez un produit au panier
3. Vérifiez que les champs Solidarity apparaissent
4. Testez une commande de test

---

## 🎯 Étape 9: Configuration Vercel

### 1. Connecter GitHub à Vercel
1. Connectez-vous à [vercel.com](https://vercel.com)
2. **"Add New Project"**
3. Importez depuis GitHub votre repository

### 2. Variables d'environnement Vercel
Dans **Settings** → **"Environment Variables"**:
```
VITE_SUPABASE_URL=https://votre-projet.supabase.co
VITE_SUPABASE_ANON_KEY=votre-anon-key
VITE_WORDPRESS_API_URL=https://solidarity.votredomaine.com/wp-json/wc/v3
VITE_GEMINI_API_KEY=votre-clé-gemini
```

### 3. Déployer
1. **"Deploy"** → **"GitHub Integration"**
2. Vercel déploiera automatiquement à chaque `git push`

---

## 🔧 Vérifications Finales

### Checklist de test
- [ ] WordPress accessible: `https://solidarity.votredomaine.com`
- [ ] Admin WordPress fonctionnel
- [ ] WooCommerce configuré
- [ ] API WooCommerce accessible (test avec curl)
- [ ] Thème Solidarity activé
- [ ] Clés Supabase configurées
- [ ] Tables Supabase créées
- [ ] Synchronisation produits fonctionnelle
- [ ] App React déployée sur Vercel
- [ ] Connexion app ↔ WordPress ↔ Supabase fonctionnelle

### Test API WooCommerce
```bash
curl -X GET "https://solidarity.votredomaine.com/wp-json/wc/v3/products" \
  -u "consumer_key:consumer_secret"
```

### Test Supabase
```bash
curl -X GET "https://votre-projet.supabase.co/rest/v1/associations" \
  -H "apikey: votre-anon-key"
```

---

## 🚨 Dépannage Commun

### Erreurs fréquentes
1. **404 sur pages WordPress**: Vérifiez les permaliens et le fichier `.htaccess`
2. **API REST 401**: Vérifiez les clés API WooCommerce
3. **CORS Supabase**: Configurez les domaines autorisés
4. **Upload fichier**: Vérifiez les permissions et tailles maximales

### Logs utiles
- **WordPress**: `/wp-content/debug.log` (si WP_DEBUG activé)
- **O2Switch**: cPanel → **"Metrics"** → **"Errors"**
- **Supabase**: Dashboard → **"Logs"**

---

## 📞 Support O2Switch
- **Téléphone**: 04 88 44 44 44
- **Email**: support@o2switch.fr
- **Documentation**: https://docs.o2switch.fr

Votre installation est maintenant prête ! 🎉
