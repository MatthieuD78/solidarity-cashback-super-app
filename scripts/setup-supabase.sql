-- Script SQL pour créer les tables Supabase
-- À exécuter dans le dashboard Supabase → SQL Editor

-- Table des associations
CREATE TABLE IF NOT EXISTS associations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  logo TEXT,
  category TEXT,
  total_donations DECIMAL(10,2) DEFAULT 0,
  pending_cerfas INTEGER DEFAULT 0,
  branding_color TEXT,
  siret TEXT,
  rib TEXT,
  affiliation_number TEXT,
  consent_required BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des membres
CREATE TABLE IF NOT EXISTS members (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  association_id UUID REFERENCES associations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  join_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des produits (synchronisés avec WooCommerce)
CREATE TABLE IF NOT EXISTS products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  woocommerce_id INTEGER UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  image TEXT,
  tags TEXT[],
  type TEXT DEFAULT 'REGULAR',
  stock INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des transactions
CREATE TABLE IF NOT EXISTS transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  member_id UUID REFERENCES members(id) ON DELETE SET NULL,
  association_id UUID REFERENCES associations(id) ON DELETE CASCADE,
  amount DECIMAL(10,2) NOT NULL,
  cashback_amount DECIMAL(10,2) NOT NULL,
  woocommerce_order_id INTEGER UNIQUE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'cancelled', 'refunded')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des profils utilisateurs (extension de auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT,
  avatar_url TEXT,
  role TEXT DEFAULT 'MEMBER' CHECK (role IN ('ADMIN', 'ASSOCIATION', 'MEMBER')),
  association_id UUID REFERENCES associations(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des codes d'invitation (optionnel)
CREATE TABLE IF NOT EXISTS invitation_codes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('ADMIN', 'ASSOCIATION', 'MEMBER')),
  max_uses INTEGER NOT NULL DEFAULT 1,
  used_count INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMP WITH TIME ZONE,
  association_id UUID REFERENCES associations(id) ON DELETE CASCADE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Fonction pour incrémenter les dons d'une association
CREATE OR REPLACE FUNCTION increment_donations(association_id UUID, amount DECIMAL)
RETURNS void AS $$
BEGIN
  UPDATE associations 
  SET total_donations = total_donations + amount,
      updated_at = NOW()
  WHERE id = association_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour utiliser un code d'invitation
CREATE OR REPLACE FUNCTION use_invitation_code(p_code TEXT, p_role TEXT)
RETURNS BOOLEAN AS $$
DECLARE
  code_record RECORD;
BEGIN
  -- Vérifier si le code existe et est valide
  SELECT * INTO code_record 
  FROM invitation_codes 
  WHERE code = p_code AND role = p_role;
  
  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;
  
  -- Vérifier si le code n'est pas expiré
  IF code_record.expires_at IS NOT NULL AND code_record.expires_at < NOW() THEN
    RETURN FALSE;
  END IF;
  
  -- Vérifier si le code n'a pas dépassé le nombre d'utilisations
  IF code_record.used_count >= code_record.max_uses THEN
    RETURN FALSE;
  END IF;
  
  -- Incrémenter le compteur d'utilisations
  UPDATE invitation_codes 
  SET used_count = used_count + 1,
      updated_at = NOW()
  WHERE id = code_record.id;
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger pour mettre à jour updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Appliquer le trigger aux tables pertinentes
CREATE TRIGGER update_associations_updated_at BEFORE UPDATE ON associations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_members_updated_at BEFORE UPDATE ON members
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_transactions_updated_at BEFORE UPDATE ON transactions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_invitation_codes_updated_at BEFORE UPDATE ON invitation_codes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Activer Row Level Security (RLS)
ALTER TABLE associations ENABLE ROW LEVEL SECURITY;
ALTER TABLE members ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitation_codes ENABLE ROW LEVEL SECURITY;

-- Politiques RSL pour les associations
CREATE POLICY "Associations are viewable by everyone" ON associations
    FOR SELECT USING (true);

CREATE POLICY "Associations are insertable by authenticated users" ON associations
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Politiques RSL pour les profils
CREATE POLICY "Users can view their own profile" ON profiles
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON profiles
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile" ON profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

-- Politiques RSL pour les transactions
CREATE POLICY "Transactions are viewable by authenticated users" ON transactions
    FOR SELECT USING (auth.role() = 'authenticated');

-- Insérer des données de test
INSERT INTO associations (name, logo, category, branding_color, affiliation_number) VALUES
('Volley Club Elite', 'https://images.unsplash.com/photo-1592656670411-2918d7db425a?w=200&h=200&fit=crop', 'Volley', '#4f46e5', 'FFVB-2024-001'),
('École de Musique Paris 12', 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=200&h=200&fit=crop', 'Musique', '#db2777', 'EM-2024-002')
ON CONFLICT DO NOTHING;

-- Insérer des codes d'invitation par défaut
INSERT INTO invitation_codes (code, role, max_uses) VALUES
('ADMIN-2024', 'ADMIN', 10),
('ASSO-2024', 'ASSOCIATION', 50),
('MEMBER-2024', 'MEMBER', 100)
ON CONFLICT DO NOTHING;

-- Afficher un résumé
DO $$
BEGIN
    RAISE NOTICE '=== Tables créées avec succès ===';
    RAISE NOTICE 'associations: %', (SELECT COUNT(*) FROM associations);
    RAISE NOTICE 'invitation_codes: %', (SELECT COUNT(*) FROM invitation_codes);
    RAISE NOTICE '=== Prêt pour l''installation ===';
END $$;
