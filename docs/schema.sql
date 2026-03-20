-- Core Tables for Solidarity Framework
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Associations (Clubs)
CREATE TABLE associations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  logo TEXT,
  category TEXT,
  branding_color TEXT DEFAULT '#4f46e5',
  affiliation_number TEXT,
  total_donations DECIMAL(10, 2) DEFAULT 0,
  pending_cerfas INTEGER DEFAULT 0,
  consent_required BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Products (Dropshipping & Clubs)
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  association_id UUID REFERENCES associations(id), -- NULL for global catalog items
  name TEXT NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  image TEXT,
  tags TEXT[],
  is_custom BOOLEAN DEFAULT FALSE,
  product_type TEXT CHECK (product_type IN ('REGULAR', 'STAGE')) DEFAULT 'REGULAR',
  stock INTEGER,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Announcements (Broadcaster)
CREATE TABLE announcements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  association_id UUID REFERENCES associations(id) NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  date DATE DEFAULT CURRENT_DATE,
  channels TEXT[] DEFAULT ARRAY['APP'], -- e.g., ['APP', 'EMAIL', 'WHATSAPP']
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Shops (Partnerships)
CREATE TABLE shops (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  cashback_rate DECIMAL(5, 2) NOT NULL,
  logo TEXT,
  category TEXT,
  margin_rate DECIMAL(5, 2),
  status TEXT CHECK (status IN ('Active', 'Paused', 'Maintenance')) DEFAULT 'Active'
);

-- 5. User Tracking & Affiliate
CREATE TABLE registrations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID, -- Links to auth.users
  club_id UUID REFERENCES associations(id),
  inviter_member_id TEXT, -- The tracking 'memberId' found in URL
  has_consented BOOLEAN DEFAULT FALSE,
);

-- 6. User Profiles (Roles & Metadata)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT CHECK (role IN ('ADMIN', 'ASSOCIATION', 'MEMBER')) DEFAULT 'MEMBER',
  full_name TEXT,
  association_id UUID REFERENCES associations(id), -- Only for 'ASSOCIATION' role
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS (Row Level Security) - Basic setup
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public profiles are viewable by everyone." ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert their own profile." ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile." ON profiles FOR UPDATE USING (auth.uid() = id);
