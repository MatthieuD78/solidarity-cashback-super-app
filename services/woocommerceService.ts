import { supabase } from './supabase';

export interface WooCommerceOrder {
  id: number;
  total: string;
  status: string;
  customer_id: number;
  meta_data: Array<{ key: string; value: string }>;
}

export interface WooCommerceProduct {
  id: number;
  name: string;
  price: string;
  categories: Array<{ name: string }>;
  images: Array<{ src: string }>;
}

class WooCommerceService {
  private baseUrl: string;
  private consumerKey: string;
  private consumerSecret: string;

  constructor() {
    this.baseUrl = import.meta.env.VITE_WORDPRESS_API_URL || '';
    this.consumerKey = import.meta.env.WOOCOMMERCE_CONSUMER_KEY || '';
    this.consumerSecret = import.meta.env.WOOCOMMERCE_CONSUMER_SECRET || '';
  }

  private getAuthHeader(): string {
    return 'Basic ' + btoa(`${this.consumerKey}:${this.consumerSecret}`);
  }

  // Synchroniser les produits WooCommerce avec le catalogue local
  async syncProducts(): Promise<void> {
    try {
      const response = await fetch(`${this.baseUrl}/products`, {
        headers: {
          'Authorization': this.getAuthHeader(),
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) throw new Error('Failed to fetch products');

      const products: WooCommerceProduct[] = await response.json();
      
      // Mettre à jour la base de données Supabase avec les produits
      for (const product of products) {
        await supabase
          .from('products')
          .upsert({
            woocommerce_id: product.id,
            name: product.name,
            price: parseFloat(product.price),
            image: product.images[0]?.src || '',
            tags: product.categories.map(cat => cat.name),
            type: 'REGULAR',
            updated_at: new Date().toISOString(),
          });
      }

      console.log(`Synchronized ${products.length} products from WooCommerce`);
    } catch (error) {
      console.error('Error syncing products:', error);
      throw error;
    }
  }

  // Créer une commande WooCommerce depuis le panier local
  async createOrder(cartItems: any[], customerData: any, associationId: string): Promise<WooCommerceOrder> {
    try {
      const lineItems = cartItems.map(item => ({
        product_id: item.woocommerce_id,
        quantity: item.quantity,
      }));

      const orderData = {
        line_items: lineItems,
        customer: {
          first_name: customerData.fullName.split(' ')[0],
          last_name: customerData.fullName.split(' ')[1] || '',
          email: customerData.email,
          phone: customerData.phone,
        },
        billing: {
          first_name: customerData.fullName.split(' ')[0],
          last_name: customerData.fullName.split(' ')[1] || '',
          address_1: customerData.address,
          city: customerData.city,
          postcode: customerData.zipCode,
          phone: customerData.phone,
          email: customerData.email,
        },
        meta_data: [
          { key: '_association_id', value: associationId },
          { key: '_member_id', value: customerData.memberId },
          { key: '_cashback_order', value: 'true' },
        ],
      };

      const response = await fetch(`${this.baseUrl}/orders`, {
        method: 'POST',
        headers: {
          'Authorization': this.getAuthHeader(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(orderData),
      });

      if (!response.ok) throw new Error('Failed to create order');

      const order: WooCommerceOrder = await response.json();

      // Créer la transaction dans Supabase
      await this.createTransaction(order, associationId, customerData.memberId);

      return order;
    } catch (error) {
      console.error('Error creating order:', error);
      throw error;
    }
  }

  // Créer la transaction de cashback dans Supabase
  private async createTransaction(order: WooCommerceOrder, associationId: string, memberId: string): Promise<void> {
    const cashbackRate = 0.05; // 5% de cashback
    const cashbackAmount = parseFloat(order.total) * cashbackRate;

    const { error } = await supabase
      .from('transactions')
      .insert({
        woocommerce_order_id: order.id,
        member_id: memberId,
        association_id: associationId,
        amount: parseFloat(order.total),
        cashback_amount: cashbackAmount,
        status: 'pending',
      });

    if (error) {
      console.error('Error creating transaction:', error);
      throw error;
    }
  }

  // Vérifier le statut d'une commande
  async getOrderStatus(orderId: number): Promise<WooCommerceOrder> {
    try {
      const response = await fetch(`${this.baseUrl}/orders/${orderId}`, {
        headers: {
          'Authorization': this.getAuthHeader(),
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) throw new Error('Failed to fetch order');

      return await response.json();
    } catch (error) {
      console.error('Error fetching order status:', error);
      throw error;
    }
  }

  // Mettre à jour le statut d'une transaction quand la commande WooCommerce est complétée
  async updateTransactionStatus(orderId: number, status: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('transactions')
        .update({ 
          status: status === 'completed' ? 'completed' : 'pending',
          updated_at: new Date().toISOString(),
        })
        .eq('woocommerce_order_id', orderId);

      if (error) throw error;

      // Si la commande est complétée, mettre à jour les totaux de l'association
      if (status === 'completed') {
        await this.updateAssociationTotals(orderId);
      }
    } catch (error) {
      console.error('Error updating transaction status:', error);
      throw error;
    }
  }

  // Mettre à jour les totaux de dons de l'association
  private async updateAssociationTotals(orderId: number): Promise<void> {
    try {
      const { data: transaction, error: transactionError } = await supabase
        .from('transactions')
        .select('association_id, cashback_amount')
        .eq('woocommerce_order_id', orderId)
        .single();

      if (transactionError) throw transactionError;

      const { error: updateError } = await supabase.rpc('increment_donations', {
        association_id: transaction.association_id,
        amount: transaction.cashback_amount,
      });

      if (updateError) throw updateError;
    } catch (error) {
      console.error('Error updating association totals:', error);
      throw error;
    }
  }
}

export const woocommerceService = new WooCommerceService();
