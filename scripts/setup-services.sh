#!/bin/bash

# Script d'automatisation pour configurer tous les services
# À exécuter avec vos identifiants

echo "🚀 Configuration automatique Solidarity Cashback"
echo "=============================================="

# === VARIABLES À CONFIGURER ===
# Remplacez ces valeurs par vos vrais identifiants
GITHUB_TOKEN="your_github_token_here"
GITHUB_REPO="your-username/solidarity-cashback-super-app"

VERCEL_TOKEN="your_vercel_token_here"
VERCEL_ORG_ID="your_vercel_org_id_here"
VERCEL_PROJECT_ID="your_vercel_project_id_here"

SUPABASE_URL="https://your-project.supabase.co"
SUPABASE_SERVICE_KEY="your_supabase_service_role_key_here"

WORDPRESS_URL="https://solidarity.votredomaine.com"
WOOCOMMERCE_CONSUMER_KEY="your_wc_consumer_key_here"
WOOCOMMERCE_CONSUMER_SECRET="your_wc_consumer_secret_here"

GEMINI_API_KEY="your_gemini_api_key_here"

# === VÉRIFICATION DES VARIABLES ===
if [[ "$GITHUB_TOKEN" == "your_"* ]] || [[ "$VERCEL_TOKEN" == "your_"* ]]; then
    echo "❌ ERREUR: Veuillez configurer vos vrais identifiants dans ce script"
    exit 1
fi

echo "✅ Variables configurées"

# === 1. CONFIGURATION GITHUB SECRETS ===
echo ""
echo "📦 Configuration GitHub Secrets..."

# Créer les secrets GitHub
gh secret set VERCEL_TOKEN --body="$VERCEL_TOKEN" --repo=$GITHUB_REPO
gh secret set VERCEL_ORG_ID --body="$VERCEL_ORG_ID" --repo=$GITHUB_REPO
gh secret set VERCEL_PROJECT_ID --body="$VERCEL_PROJECT_ID" --repo=$GITHUB_REPO
gh secret set SUPABASE_SERVICE_ROLE_KEY --body="$SUPABASE_SERVICE_KEY" --repo=$GITHUB_REPO
gh secret set WORDPRESS_URL --body="$WORDPRESS_URL" --repo=$GITHUB_REPO
gh secret set WOOCOMMERCE_CONSUMER_KEY --body="$WOOCOMMERCE_CONSUMER_KEY" --repo=$GITHUB_REPO
gh secret set WOOCOMMERCE_CONSUMER_SECRET --body="$WOOCOMMERCE_CONSUMER_SECRET" --repo=$GITHUB_REPO
gh secret set GEMINI_API_KEY --body="$GEMINI_API_KEY" --repo=$GITHUB_REPO

echo "✅ GitHub secrets créés"

# === 2. CONFIGURATION VERCEL ===
echo ""
echo "🌐 Configuration Vercel..."

# Mettre à jour les variables d'environnement Vercel
vercel env add VITE_SUPABASE_URL production <<< "$SUPABASE_URL"
vercel env add VITE_SUPABASE_ANON_KEY production <<< "$(curl -s -X POST 'https://api.supabase.io/v1/projects' -H "Authorization: Bearer $SUPABASE_SERVICE_KEY" | jq -r '.[0].api_keys[0].api_key')"
vercel env add VITE_WORDPRESS_API_URL production <<< "$WORDPRESS_URL/wp-json/wc/v3"
vercel env add VITE_GEMINI_API_KEY production <<< "$GEMINI_API_KEY"

echo "✅ Variables Vercel configurées"

# === 3. CRÉATION TABLES SUPABASE ===
echo ""
echo "🗄️ Création tables Supabase..."

# Script SQL pour créer les tables
SQL_SCRIPT="
CREATE TABLE IF NOT EXISTS associations (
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

CREATE TABLE IF NOT EXISTS members (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  association_id UUID REFERENCES associations(id),
  user_id UUID REFERENCES auth.users(id),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  join_date TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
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

CREATE TABLE IF NOT EXISTS transactions (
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

CREATE OR REPLACE FUNCTION increment_donations(association_id UUID, amount DECIMAL)
RETURNS void AS \$\$
BEGIN
  UPDATE associations 
  SET total_donations = total_donations + amount 
  WHERE id = association_id;
END;
\$\$ LANGUAGE plpgsql;
"

# Exécuter le script SQL via l'API Supabase
curl -X POST "$SUPABASE_URL/rest/v1/rpc/sql" \
  -H "Authorization: Bearer $SUPABASE_SERVICE_KEY" \
  -H "Content-Type: application/json" \
  -d "{\"query\": \"$SQL_SCRIPT\"}"

echo "✅ Tables Supabase créées"

# === 4. CONFIGURATION WORDPRESS ===
echo ""
echo "📝 Configuration WordPress..."

# Mettre à jour la configuration WordPress via API REST
curl -X POST "$WORDPRESS_URL/wp-json/wp/v2/settings" \
  -H "Authorization: Bearer $(curl -s -X POST "$WORDPRESS_URL/wp-json/jwt-auth/v1/token" -H "Content-Type: application/json" -d '{"username":"admin","password":"your_admin_password"}' | jq -r '.token')" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Solidarity Cashback",
    "description": "Plateforme de cashback solidaire",
    "timezone": "Europe/Paris",
    "date_format": "d/m/Y",
    "time_format": "H:i"
  }'

# Configurer les options Solidarity dans WordPress
curl -X POST "$WORDPRESS_URL/wp-json/wp/v2/settings" \
  -H "Authorization: Bearer $WORDPRESS_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"solidarity_supabase_url\": \"$SUPABASE_URL\",
    \"solidarity_supabase_key\": \"$SUPABASE_SERVICE_KEY\",
    \"solidarity_default_association\": \"default-association-id\"
  }"

echo "✅ WordPress configuré"

# === 5. DÉPLOIEMENT INITIAL ===
echo ""
echo "🚀 Déploiement initial..."

# Trigger le workflow GitHub
git add .
git commit -m "Setup complete - ready for deployment"
git push origin main

# Attendre le déploiement Vercel
echo "⏳ Attente du déploiement Vercel..."
sleep 60

# Vérifier le déploiement
VERCEL_URL=$(vercel ls --scope $VERCEL_ORG_ID | grep $GITHUB_REPO | awk '{print $2}')
echo "✅ App déployée sur: https://$VERCEL_URL"

# === 6. TESTS DE CONNEXION ===
echo ""
echo "🧪 Tests de connexion..."

# Test API Supabase
echo "Test Supabase..."
curl -s "$SUPABASE_URL/rest/v1/associations?select=count" \
  -H "Authorization: Bearer $SUPABASE_SERVICE_KEY" \
  -H "Prefer: count=exact" | jq

# Test API WooCommerce
echo "Test WooCommerce..."
curl -s "$WORDPRESS_URL/wp-json/wc/v3/products/count" \
  -u "$WOOCOMMERCE_CONSUMER_KEY:$WOOCOMMERCE_CONSUMER_SECRET"

# Test App Vercel
echo "Test App Vercel..."
curl -s "https://$VERCEL_URL" | head -20

echo ""
echo "🎉 Configuration terminée !"
echo "=============================================="
echo "📊 Résumé:"
echo "- GitHub: ✅ Secrets configurés"
echo "- Vercel: ✅ App déployée sur https://$VERCEL_URL"
echo "- Supabase: ✅ Tables créées"
echo "- WordPress: ✅ Configuré sur $WORDPRESS_URL"
echo ""
echo "🔗 Liens utiles:"
echo "- App: https://$VERCEL_URL"
echo "- WordPress: $WORDPRESS_URL/wp-admin"
echo "- Supabase: $SUPABASE_URL"
echo ""
echo "📞 Prochaines étapes:"
echo "1. Testez une commande sur WooCommerce"
echo "2. Vérifiez la synchronisation Supabase"
echo "3. Configurez les associations par défaut"
