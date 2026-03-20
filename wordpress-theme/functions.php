<?php
/**
 * Functions.php pour le thème Solidarity Cashback
 * Intégration WooCommerce + API REST + Webhooks Supabase
 */

// Empêcher l'accès direct
if (!defined('ABSPATH')) {
    exit;
}

// === CONFIGURATION ===
define('SOLIDARITY_SUPABASE_URL', 'https://your-supabase-url.supabase.co');
define('SOLIDARITY_SUPABASE_KEY', 'your-supabase-service-key');
define('SOLIDARITY_CASHBACK_RATE', 0.05); // 5%

// === SUPPORT WOOCOMMERCE ===
function solidarity_theme_setup() {
    add_theme_support('woocommerce');
    add_theme_support('wc-product-gallery-zoom');
    add_theme_support('wc-product-gallery-lightbox');
    add_theme_support('wc-product-gallery-slider');
}
add_action('after_setup_theme', 'solidarity_theme_setup');

// === ENQUEUE STYLES ET SCRIPTS ===
function solidarity_enqueue_scripts() {
    wp_enqueue_style('solidarity-style', get_stylesheet_uri());
    wp_enqueue_style('bootstrap', 'https://cdn.jsdelivr.net/npm/bootstrap@5.1.3/dist/css/bootstrap.min.css');
    wp_enqueue_script('bootstrap', 'https://cdn.jsdelivr.net/npm/bootstrap@5.1.3/dist/js/bootstrap.bundle.min.js', array(), '5.1.3', true);
    
    // Script pour l'intégration avec l'app React
    wp_enqueue_script('solidarity-integration', get_template_directory_uri() . '/js/integration.js', array(), '1.0', true);
    
    // Passer les variables PHP à JavaScript
    wp_localize_script('solidarity-integration', 'solidarityConfig', array(
        'ajaxUrl' => admin_url('admin-ajax.php'),
        'nonce' => wp_create_nonce('solidarity_nonce'),
        'supabaseUrl' => SOLIDARITY_SUPABASE_URL,
        'cashbackRate' => SOLIDARITY_CASHBACK_RATE
    ));
}
add_action('wp_enqueue_scripts', 'solidarity_enqueue_scripts');

// === WEBHOOKS WOOCOMMERCE → SUPABASE ===

// Quand une commande est complétée
add_action('woocommerce_order_status_completed', 'solidarity_sync_order_to_supabase');
add_action('woocommerce_payment_complete', 'solidarity_sync_order_to_supabase');

function solidarity_sync_order_to_supabase($order_id) {
    $order = wc_get_order($order_id);
    
    if (!$order) return;
    
    // Récupérer les métadonnées personnalisées
    $association_id = $order->get_meta('_association_id');
    $member_id = $order->get_meta('_member_id');
    
    // Si pas d'association, utiliser celle par défaut
    if (!$association_id) {
        $association_id = get_option('solidarity_default_association', 'default-association-id');
    }
    
    // Calculer le cashback
    $total_amount = $order->get_total();
    $cashback_amount = $total_amount * SOLIDARITY_CASHBACK_RATE;
    
    // Données à envoyer à Supabase
    $transaction_data = array(
        'woocommerce_order_id' => $order_id,
        'member_id' => $member_id ? $member_id : 'anonymous',
        'association_id' => $association_id,
        'amount' => $total_amount,
        'cashback_amount' => $cashback_amount,
        'status' => 'completed',
        'created_at' => current_time('c'),
        'updated_at' => current_time('c')
    );
    
    // Envoyer à Supabase
    $response = wp_remote_post(SOLIDARITY_SUPABASE_URL . '/rest/v1/transactions', array(
        'method' => 'POST',
        'headers' => array(
            'Authorization' => 'Bearer ' . SOLIDARITY_SUPABASE_KEY,
            'Content-Type' => 'application/json',
            'Prefer' => 'return=representation'
        ),
        'body' => json_encode($transaction_data),
        'timeout' => 30
    ));
    
    // Log des erreurs
    if (is_wp_error($response)) {
        error_log('Solidarity - Erreur webhook Supabase: ' . $response->get_error_message());
    } else {
        $body = wp_remote_retrieve_body($response);
        $data = json_decode($body, true);
        
        if (isset($data['id'])) {
            // Succès: mettre à jour les métadonnées de la commande
            $order->update_meta_data('_supabase_transaction_id', $data['id']);
            $order->update_meta_data('_cashback_amount', $cashback_amount);
            $order->save();
            
            // Mettre à jour le total des dons de l'association
            solidarity_update_association_donations($association_id, $cashback_amount);
            
            error_log("Solidarity - Transaction {$data['id']} créée pour commande $order_id");
        }
    }
}

// Mettre à jour les dons d'une association
function solidarity_update_association_donations($association_id, $amount) {
    $response = wp_remote_post(SOLIDARITY_SUPABASE_URL . '/rest/v1/rpc/increment_donations', array(
        'method' => 'POST',
        'headers' => array(
            'Authorization' => 'Bearer ' . SOLIDARITY_SUPABASE_KEY,
            'Content-Type' => 'application/json'
        ),
        'body' => json_encode(array(
            'association_id' => $association_id,
            'amount' => $amount
        )),
        'timeout' => 30
    ));
    
    if (is_wp_error($response)) {
        error_log('Solidarity - Erreur mise à jour dons: ' . $response->get_error_message());
    }
}

// === CHAMPS PERSONNALISÉS CHECKOUT ===

// Ajouter des champs au checkout pour l'association et le membre
add_action('woocommerce_checkout_before_order_notes', 'solidarity_add_checkout_fields');

function solidarity_add_checkout_fields($checkout) {
    // Récupérer les associations depuis Supabase
    $associations = solidarity_get_associations();
    
    if (!empty($associations)) {
        echo '<div id="solidarity_checkout_fields"><h3>' . __('Informations Solidarity', 'solidarity') . '</h3>';
        
        woocommerce_form_field('association_id', array(
            'type' => 'select',
            'class' => array('form-row-wide'),
            'label' => __('Sélectionner votre association', 'solidarity'),
            'required' => true,
            'options' => $associations
        ), $checkout->get_value('association_id'));
        
        woocommerce_form_field('member_id', array(
            'type' => 'text',
            'class' => array('form-row-wide'),
            'label' => __('ID Membre (optionnel)', 'solidarity'),
            'placeholder' =>__('Votre ID de membre', 'solidarity'),
            'required' => false
        ), $checkout->get_value('member_id'));
        
        echo '</div>';
    }
}

// Récupérer les associations depuis Supabase
function solidarity_get_associations() {
    $cache_key = 'solidarity_associations';
    $associations = wp_cache_get($cache_key);
    
    if (false === $associations) {
        $response = wp_remote_get(SOLIDARITY_SUPABASE_URL . '/rest/v1/associations?select=id,name', array(
            'headers' => array(
                'Authorization' => 'Bearer ' . SOLIDARITY_SUPABASE_KEY,
                'Content-Type' => 'application/json'
            ),
            'timeout' => 10
        ));
        
        if (!is_wp_error($response)) {
            $body = wp_remote_retrieve_body($response);
            $data = json_decode($body, true);
            
            $associations = array('' => __('Sélectionner...', 'solidarity'));
            if (is_array($data)) {
                foreach ($data as $association) {
                    $associations[$association['id']] = $association['name'];
                }
            }
            
            // Cache pour 1 heure
            wp_cache_set($cache_key, $associations, '', 3600);
        }
    }
    
    return $associations ? $associations : array();
}

// Sauvegarder les champs personnalisés
add_action('woocommerce_checkout_update_order_meta', 'solidarity_save_checkout_fields');

function solidarity_save_checkout_fields($order_id) {
    if (!empty($_POST['association_id'])) {
        update_post_meta($order_id, '_association_id', sanitize_text_field($_POST['association_id']));
    }
    
    if (!empty($_POST['member_id'])) {
        update_post_meta($order_id, '_member_id', sanitize_text_field($_POST['member_id']));
    }
}

// === AJAX ENDPOINTS ===

// Synchroniser les produits avec Supabase
add_action('wp_ajax_sync_products', 'solidarity_sync_products_ajax');
add_action('wp_ajax_nopriv_sync_products', 'solidarity_sync_products_ajax');

function solidarity_sync_products_ajax() {
    check_ajax_referer('solidarity_nonce', 'nonce');
    
    $products = wc_get_products(array('limit' => -1));
    $synced = 0;
    $errors = 0;
    
    foreach ($products as $product) {
        $product_data = array(
            'woocommerce_id' => $product->get_id(),
            'name' => $product->get_name(),
            'price' => $product->get_price(),
            'image' => wp_get_attachment_url($product->get_image_id()),
            'tags' => wp_get_post_terms($product->get_id(), 'product_tag', array('fields' => 'names')),
            'type' => 'REGULAR',
            'stock' => $product->get_stock_quantity(),
            'updated_at' => current_time('c')
        );
        
        $response = wp_remote_post(SOLIDARITY_SUPABASE_URL . '/rest/v1/products', array(
            'method' => 'POST',
            'headers' => array(
                'Authorization' => 'Bearer ' . SOLIDARITY_SUPABASE_KEY,
                'Content-Type' => 'application/json',
                'Prefer' => 'resolution=merge-duplicates'
            ),
            'body' => json_encode($product_data),
            'timeout' => 10
        ));
        
        if (!is_wp_error($response)) {
            $synced++;
        } else {
            $errors++;
        }
    }
    
    wp_send_json_success(array(
        'synced' => $synced,
        'errors' => $errors,
        'message' => "$synced produits synchronisés, $errors erreurs"
    ));
}

// === PAGE D'ADMINISTRATION ===

// Ajouter une page d'administration pour Solidarity
add_action('admin_menu', 'solidarity_admin_menu');

function solidarity_admin_menu() {
    add_menu_page(
        'Solidarity Cashback',
        'Solidarity',
        'manage_options',
        'solidarity-settings',
        'solidarity_admin_page',
        'dashicons-heart',
        30
    );
}

function solidarity_admin_page() {
    ?>
    <div class="wrap">
        <h1><?php _e('Solidarity Cashback Settings', 'solidarity'); ?></h1>
        
        <div class="card">
            <h2><?php _e('Configuration Supabase', 'solidarity'); ?></h2>
            <form method="post" action="options.php">
                <?php
                settings_fields('solidarity_settings');
                do_settings_sections('solidarity_settings');
                ?>
                <table class="form-table">
                    <tr>
                        <th scope="row"><?php _e('URL Supabase', 'solidarity'); ?></th>
                        <td>
                            <input type="text" name="solidarity_supabase_url" value="<?php echo esc_attr(get_option('solidarity_supabase_url')); ?>" class="regular-text">
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php _e('Clé Service Supabase', 'solidarity'); ?></th>
                        <td>
                            <input type="password" name="solidarity_supabase_key" value="<?php echo esc_attr(get_option('solidarity_supabase_key')); ?>" class="regular-text">
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><?php _e('Association par défaut', 'solidarity'); ?></th>
                        <td>
                            <input type="text" name="solidarity_default_association" value="<?php echo esc_attr(get_option('solidarity_default_association')); ?>" class="regular-text">
                        </td>
                    </tr>
                </table>
                
                <?php submit_button(); ?>
            </form>
        </div>
        
        <div class="card">
            <h2><?php _e('Synchronisation', 'solidarity'); ?></h2>
            <button type="button" id="sync-products" class="button button-primary"><?php _e('Synchroniser les produits', 'solidarity'); ?></button>
            <span id="sync-status"></span>
        </div>
    </div>
    
    <script>
    jQuery(document).ready(function($) {
        $('#sync-products').click(function() {
            var $button = $(this);
            var $status = $('#sync-status');
            
            $button.prop('disabled', true);
            $status.text('Synchronisation en cours...');
            
            $.post(ajaxurl, {
                action: 'sync_products',
                nonce: solidarityConfig.nonce
            }, function(response) {
                if (response.success) {
                    $status.text(response.data.message);
                } else {
                    $status.text('Erreur lors de la synchronisation');
                }
                $button.prop('disabled', false);
            });
        });
    });
    </script>
    <?php
}

// Enregistrer les settings
add_action('admin_init', 'solidarity_settings_init');

function solidarity_settings_init() {
    register_setting('solidarity_settings', 'solidarity_supabase_url');
    register_setting('solidarity_settings', 'solidarity_supabase_key');
    register_setting('solidarity_settings', 'solidarity_default_association');
}

// === CUSTOM POST TYPES ===

// Type de contenu pour les associations (optionnel, si vous voulez gérer les associations dans WordPress)
function solidarity_register_post_types() {
    register_post_type('association', array(
        'labels' => array(
            'name' => __('Associations', 'solidarity'),
            'singular_name' => __('Association', 'solidarity'),
        ),
        'public' => true,
        'has_archive' => true,
        'supports' => array('title', 'editor', 'thumbnail'),
        'menu_icon' => 'dashicons-groups',
        'show_in_rest' => true,
    ));
}
add_action('init', 'solidarity_register_post_types');

?>
