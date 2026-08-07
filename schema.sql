-- PostgreSQL Schema for V2V Application

-- Contact Messages Table
CREATE TABLE IF NOT EXISTS contact_messages (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Admin Users Table
CREATE TABLE IF NOT EXISTS admin_users (
    id SERIAL PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    name TEXT DEFAULT '',
    image TEXT DEFAULT '',
    role TEXT DEFAULT 'member',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- OTP Store Table
CREATE TABLE IF NOT EXISTS otp_store (
    email TEXT PRIMARY KEY,
    otp TEXT NOT NULL,
    expires_at TIMESTAMP NOT NULL
);

-- Pending Registrations Table (Admin-Gated Onboarding)
CREATE TABLE IF NOT EXISTS pending_registrations (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Seed Default Admin Users
INSERT INTO admin_users (email, password, name, role) 
VALUES
    ('arunsekar.v2v@gmail.com', 'V2V@Admin2026!', 'Arun Sekar', 'main_admin'),
    ('sivagurunathan.v2v@gmail.com', 'V2V@Admin2026!', 'Sivagurunathan', 'member'),
    ('jbavanieswaran.v2v@gmail.com', 'V2V@Admin2026!', 'Bavanieswaran J', 'main_admin'),
    ('sivaramireddy.v2v@gmail.com', 'V2V@Admin2026!', 'Siva Rami Reddy', 'member'),
    ('mareeswaran.v2v@gmail.com', 'V2V@Admin2026!', 'Mareeswaran V', 'member'),
    ('phravin.v2v@gmail.com', 'V2V@Admin2026!', 'Phravin S', 'member')
ON CONFLICT (email) DO NOTHING;
