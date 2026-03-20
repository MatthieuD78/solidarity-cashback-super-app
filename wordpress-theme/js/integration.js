/**
 * Integration JavaScript pour Solidarity Cashback
 * Communication entre WordPress/WooCommerce et l'app React
 */

window.solidarityConfig = window.solidarityConfig || {};

class SolidarityIntegration {
    constructor() {
        this.supabaseUrl = solidarityConfig.supabaseUrl;
        this.cashbackRate = solidarityConfig.cashbackRate;
        this.init();
    }

    init() {
        // Initialiser les écouteurs d'événements
        this.initEventListeners();
        
        // Synchroniser les données au chargement
        this.syncInitialData();
        
        // Afficher le badge cashback sur les produits
        this.addCashbackBadges();
        
        // Personnaliser la page checkout
        this.customizeCheckout();
    }

    initEventListeners() {
        // Écouter les changements dans le panier
        jQuery(document.body).on('updated_cart_totals', () => {
            this.updateCartCashback();
        });

        // Écouter l'ajout au panier
        jQuery(document.body).on('added_to_cart', (event, fragments, cart_hash, button) => {
            this.showCashbackNotification(button);
        });

        // Écouter la soumission du formulaire de commande
        jQuery('form.checkout').on('submit', (e) => {
            this.enrichOrderData(e);
        });
    }

    // Synchroniser les données initiales avec Supabase
    async syncInitialData() {
        try {
            // Récupérer les associations depuis Supabase
            const associations = await this.fetchFromSupabase('/rest/v1/associations?select=id,name,logo,branding_color');
            
            if (associations && associations.length > 0) {
                // Mettre en cache localement
                localStorage.setItem('solidarity_associations', JSON.stringify(associations));
                console.log('Associations synchronisées:', associations.length);
            }

            // Récupérer les produits si nécessaire
            const products = await this.fetchFromSupabase('/rest/v1/products');
            if (products && products.length > 0) {
                localStorage.setItem('solidarity_products', JSON.stringify(products));
                console.log('Produits synchronisés:', products.length);
            }
        } catch (error) {
            console.error('Erreur synchronisation initiale:', error);
        }
    }

    // Fonction générique pour appeler Supabase
    async fetchFromSupabase(endpoint, options = {}) {
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${solidarityConfig.supabaseUrl.includes('supabase') ? 'your-anon-key' : solidarityConfig.nonce}`
            }
        };

        const response = await fetch(`${this.supabaseUrl}${endpoint}`, { ...defaultOptions, ...options });
        
        if (!response.ok) {
            throw new Error(`Erreur HTTP: ${response.status}`);
        }
        
        return await response.json();
    }

    // Ajouter les badges de cashback sur les produits
    addCashbackBadges() {
        jQuery('.product, .woocommerce-loop-product').each(function() {
            const $product = jQuery(this);
            const $priceElement = $product.find('.price, .woocommerce-LoopProduct-link .price');
            
            if ($priceElement.length > 0) {
                const priceText = $priceElement.text();
                const price = parseFloat(priceText.replace(/[^0-9.,]/g, '').replace(',', '.'));
                
                if (!isNaN(price) && price > 0) {
                    const cashback = (price * solidarityConfig.cashbackRate).toFixed(2);
                    const badge = `<span class="solidarity-cashback-badge">${cashback}€ de cashback</span>`;
                    $priceElement.append(badge);
                }
            }
        });
    }

    // Mettre à jour le cashback total du panier
    updateCartCashback() {
        try {
            let cartTotal = 0;
            
            jQuery('.cart_item').each(function() {
                const $item = jQuery(this);
                const priceText = $item.find('.product-price, .product-total .amount').text();
                const price = parseFloat(priceText.replace(/[^0-9.,]/g, '').replace(',', '.'));
                
                if (!isNaN(price)) {
                    cartTotal += price;
                }
            });

            const cashback = (cartTotal * solidarityConfig.cashbackRate).toFixed(2);
            
            // Afficher le cashback total
            if (jQuery('#solidarity-cart-cashback').length === 0) {
                jQuery('.cart_totals').prepend(`
                    <tr id="solidarity-cart-cashback">
                        <th>Cashback pour votre association</th>
                        <td><strong>${cashback}€</strong></td>
                    </tr>
                `);
            } else {
                jQuery('#solidarity-cart-cashback td strong').text(`${cashback}€`);
            }
        } catch (error) {
            console.error('Erreur mise à jour cashback panier:', error);
        }
    }

    // Afficher une notification quand un produit est ajouté au panier
    showCashbackNotification(button) {
        const $product = button.closest('.product, .woocommerce-loop-product');
        const productName = $product.find('.woocommerce-loop-product__title, .product_title').text();
        const priceText = $product.find('.price').text();
        const price = parseFloat(priceText.replace(/[^0-9.,]/g, '').replace(',', '.'));
        
        if (!isNaN(price)) {
            const cashback = (price * solidarityConfig.cashbackRate).toFixed(2);
            
            // Créer et afficher la notification
            const notification = jQuery(`
                <div class="solidarity-notification">
                    <strong>${productName}</strong> ajouté au panier<br>
                    <small>${cashback}€ de cashback pour votre association</small>
                </div>
            `);
            
            jQuery('body').append(notification);
            
            // Animation et suppression automatique
            notification.css({
                position: 'fixed',
                top: '20px',
                right: '20px',
                background: '#10b981',
                color: 'white',
                padding: '15px 20px',
                'border-radius': '8px',
                'z-index': '9999',
                'box-shadow': '0 4px 6px rgba(0,0,0,0.1)',
                'max-width': '300px'
            });
            
            notification.fadeIn(300).delay(3000).fadeOut(300, function() {
                jQuery(this).remove();
            });
        }
    }

    // Personnaliser la page checkout
    customizeCheckout() {
        // Ajouter des informations sur le cashback dans le checkout
        if (jQuery('form.checkout').length > 0) {
            this.updateCheckoutCashback();
            
            // Écouter les changements de méthodes de livraison
            jQuery('input[name="shipping_method"]').on('change', () => {
                this.updateCheckoutCashback();
            });
        }
    }

    updateCheckoutCashback() {
        try {
            let cartTotal = 0;
            
            // Récupérer le total du panier depuis l'affichage
            const $orderTotal = jQuery('.order-total .amount, .cart-subtotal .amount').last();
            if ($orderTotal.length > 0) {
                const totalText = $orderTotal.text();
                cartTotal = parseFloat(totalText.replace(/[^0-9.,]/g, '').replace(',', '.'));
            }
            
            if (!isNaN(cartTotal) && cartTotal > 0) {
                const cashback = (cartTotal * solidarityConfig.cashbackRate).toFixed(2);
                
                // Afficher ou mettre à jour le message de cashback
                if (jQuery('#solidarity-checkout-cashback').length === 0) {
                    jQuery('.woocommerce-checkout-review-order-table').append(`
                        <tr id="solidarity-checkout-cashback">
                            <th>Cashback pour votre association</th>
                            <td><strong style="color: #10b981;">${cashback}€</strong></td>
                        </tr>
                    `);
                } else {
                    jQuery('#solidarity-checkout-cashback td strong').text(`${cashback}€`);
                }
            }
        } catch (error) {
            console.error('Erreur mise à jour cashback checkout:', error);
        }
    }

    // Enrichir les données de commande avant soumission
    enrichOrderData(event) {
        const form = event.target;
        const associationId = jQuery('#association_id').val();
        const memberId = jQuery('#member_id').val();
        
        // Ajouter des champs cachés si nécessaire
        if (associationId && !jQuery.find('input[name="_association_id"]').length) {
            jQuery(form).append('<input type="hidden" name="_association_id" value="' + associationId + '">');
        }
        
        if (memberId && !jQuery.find('input[name="_member_id"]').length) {
            jQuery(form).append('<input type="hidden" name="_member_id" value="' + memberId + '">');
        }
        
        // Stocker localement pour tracking
        if (associationId) {
            localStorage.setItem('solidarity_selected_association', associationId);
        }
        if (memberId) {
            localStorage.setItem('solidarity_member_id', memberId);
        }
    }

    // API publique pour d'autres scripts
    getSelectedAssociation() {
        return localStorage.getItem('solidarity_selected_association');
    }

    getMemberId() {
        return localStorage.getItem('solidarity_member_id');
    }

    getAssociations() {
        const cached = localStorage.getItem('solidarity_associations');
        return cached ? JSON.parse(cached) : null;
    }

    // Calculer le cashback pour un montant donné
    calculateCashback(amount) {
        return (amount * solidarityConfig.cashbackRate).toFixed(2);
    }
}

// Initialiser quand le DOM est prêt
jQuery(document).ready(function() {
    window.solidarityIntegration = new SolidarityIntegration();
    
    // Rendre disponible globalement
    window.Solidarity = {
        calculateCashback: (amount) => window.solidarityIntegration.calculateCashback(amount),
        getAssociations: () => window.solidarityIntegration.getAssociations(),
        getSelectedAssociation: () => window.solidarityIntegration.getSelectedAssociation()
    };
});

// Styles CSS pour les badges et notifications
const solidarityStyles = `
<style>
.solidarity-cashback-badge {
    display: block;
    background: #10b981;
    color: white;
    padding: 4px 8px;
    border-radius: 12px;
    font-size: 11px;
    font-weight: bold;
    margin-top: 4px;
    text-align: center;
}

.solidarity-notification {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    line-height: 1.4;
}

#solidarity-cart-cashback,
#solidarity-checkout-cashback {
    background: #f0fdf4;
    border-left: 4px solid #10b981;
}

#solidarity-cart-cashback th,
#solidarity-checkout-cashback th {
    color: #059669;
    font-weight: 600;
}

.woocommerce-checkout #solidarity_checkout_fields {
    background: #f8fafc;
    padding: 20px;
    border-radius: 8px;
    margin-bottom: 20px;
    border: 1px solid #e2e8f0;
}

.woocommerce-checkout #solidarity_checkout_fields h3 {
    margin-top: 0;
    color: #1e293b;
    font-size: 18px;
}

@media (max-width: 768px) {
    .solidarity-notification {
        right: 10px;
        left: 10px;
        max-width: none;
    }
}
</style>
`;

// Injecter les styles
document.head.insertAdjacentHTML('beforeend', solidarityStyles);
