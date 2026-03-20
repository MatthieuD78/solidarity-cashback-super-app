#!/bin/bash

# Script d'installation WordPress + WooCommerce pour O2Switch
# À exécuter via SSH ou dans le terminal O2switch

echo "🚀 Installation WordPress pour Solidarity Cashback..."

# Variables à modifier
DOMAIN="solidarity.votredomaine.com"
DB_NAME="solidarity_wp"
DB_USER="solidarity_user"
DB_PASS="$(openssl rand -base64 32)"
WP_TITLE="Solidarity Cashback"
WP_ADMIN_USER="admin_solidarity"
WP_ADMIN_PASS="$(openssl rand -base64 16)"
WP_ADMIN_EMAIL="admin@votredomaine.com"

echo "📁 Création du répertoire WordPress..."
mkdir -p /home/$USER/www/$DOMAIN
cd /home/$USER/www/$DOMAIN

echo "⬇️ Téléchargement WordPress..."
wget https://wordpress.org/latest.tar.gz
tar -xzf latest.tar.gz --strip-components=1
rm latest.tar.gz

echo "🔧 Configuration wp-config.php..."
cp wp-config-sample.php wp-config.php

# Remplacer les informations de base de données
sed -i "s/database_name_here/$DB_NAME/g" wp-config.php
sed -i "s/username_here/$DB_USER/g" wp-config.php
sed -i "s/password_here/$DB_PASS/g" wp-config.php

# Ajouter clés uniques
sed -i '/define.*NONCE_SALT/d' wp-config.php
cat << 'EOF' >> wp-config.php

define('AUTH_KEY',         '$(openssl rand -base64 64)');
define('SECURE_AUTH_KEY',  '$(openssl rand -base64 64)');
define('LOGGED_IN_KEY',    '$(openssl rand -base64 64)');
define('NONCE_KEY',        '$(openssl rand -base64 64)');
define('AUTH_SALT',        '$(openssl rand -base64 64)');
define('SECURE_AUTH_SALT', '$(openssl rand -base64 64)');
define('LOGGED_IN_SALT',   '$(openssl rand -base64 64)');
define('NONCE_SALT',       '$(openssl rand -base64 64)');

// Configuration JWT pour API REST
define('JWT_AUTH_SECRET_KEY', '$(openssl rand -base64 64)');
define('JWT_AUTH_CORS_ENABLE', true);
EOF

echo "🔐 Configuration permissions..."
chown -R www-data:www-data /home/$USER/www/$DOMAIN
find /home/$USER/www/$DOMAIN -type d -exec chmod 755 {} \;
find /home/$USER/www/$DOMAIN -type f -exec chmod 644 {} \;

echo "📊 Configuration base de données MySQL..."
mysql -u root -p << EOF
CREATE DATABASE $DB_NAME;
CREATE USER '$DB_USER'@'localhost' IDENTIFIED BY '$DB_PASS';
GRANT ALL PRIVILEGES ON $DB_NAME.* TO '$DB_USER'@'localhost';
FLUSH PRIVILEGES;
EXIT;
EOF

echo "🎯 Installation WordPress via WP-CLI..."
# Si WP-CLI n'est pas installé, l'installer d'abord
if ! command -v wp &> /dev/null; then
    echo "⬇️ Installation WP-CLI..."
    curl -O https://raw.githubusercontent.com/wp-cli/builds/gh-pages/phar/wp-cli.phar
    chmod +x wp-cli.phar
    sudo mv wp-cli.phar /usr/local/bin/wp
fi

wp core install --url=$DOMAIN --title="$WP_TITLE" --admin_user=$WP_ADMIN_USER --admin_password=$WP_ADMIN_PASS --admin_email=$WP_ADMIN_EMAIL --allow-root

echo "🛍️ Installation plugins WooCommerce..."
wp plugin install woocommerce --activate --allow-root
wp plugin install jwt-authentication-for-wp-rest-api --activate --allow-root
wp plugin install woocommerce-rest-api --activate --allow-root

echo "🎨 Installation thème personnalisé..."
mkdir -p wp-content/themes/solidarity-theme
cp -r ../wordpress-theme/* wp-content/themes/solidarity-theme/
wp theme activate solidarity-theme --allow-root

echo "📝 Configuration WooCommerce via WP-CLI..."
wp option update woocommerce_default_country 'FR' --allow-root
wp option update woocommerce_currency 'EUR' --allow-root
wp option update woocommerce_calc_taxes 'yes' --allow-root

echo "🔑 Génération clés API WooCommerce..."
wp wc tool generate_api_key --user_id=1 --permissions=read_write --allow-root > api_keys.txt

echo "✅ Installation terminée !"
echo ""
echo "📋 Informations importantes :"
echo "URL du site: https://$DOMAIN"
echo "Admin WordPress: $WP_ADMIN_USER"
echo "Mot de passe admin: $WP_ADMIN_PASS"
echo "Base de données: $DB_NAME"
echo "Utilisateur DB: $DB_USER"
echo "Mot de passe DB: $DB_PASS"
echo ""
echo "🔑 Clés API WooCommerce dans api_keys.txt"
echo "📞 Ne pas perdre ces informations !"
