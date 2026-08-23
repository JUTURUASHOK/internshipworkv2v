const { Pool } = require('pg');
const dotenv = require('dotenv');
dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';
// Check if POSTGRES_URL is set and NOT the dummy one from the example/default
const isPostgresConfigured = process.env.POSTGRES_URL &&
    !process.env.POSTGRES_URL.includes('default:password') &&
    !process.env.POSTGRES_URL.includes('ep-shiny-bar');

let pool;
let mode = 'sqlite';

if (isProduction || isPostgresConfigured) {
    console.log('Using PostgreSQL database');
    mode = 'postgres';
    pool = new Pool({
        connectionString: process.env.POSTGRES_URL || process.env.DATABASE_URL,
        ssl: isProduction ? { rejectUnauthorized: false } : false
    });

    // Initialize Database for Postgres
    const initializeDatabase = async () => {
        try {
            await pool.query(`
                CREATE TABLE IF NOT EXISTS contact_messages (
                    id SERIAL PRIMARY KEY,
                    name TEXT NOT NULL,
                    email TEXT NOT NULL,
                    message TEXT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            `);
            await pool.query(`
                CREATE TABLE IF NOT EXISTS admin_users (
                    id SERIAL PRIMARY KEY,
                    email TEXT UNIQUE NOT NULL,
                    password TEXT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            `);
// Seed default admin users
            const defaultUsers = [
                { email: 'arunsekar.v2v@gmail.com', password: 'V2V@Admin2026!' },
                { email: 'sivagurunathan.v2v@gmail.com', password: 'V2V@Admin2026!' },
                { email: 'jbavanieswaran.v2v@gmail.com', password: 'V2V@Admin2026!' },
                { email: 'sivaramireddy.v2v@gmail.com', password: 'V2V@Admin2026!' },
                { email: 'mareeswaran.v2v@gmail.com', password: 'V2V@Admin2026!' },
                { email: 'phravin.v2v@gmail.com', password: 'V2V@Admin2026!' }
            ];
            for (const user of defaultUsers) {
                await pool.query(
                    'INSERT INTO admin_users (email, password) VALUES ($1, $2) ON CONFLICT (email) DO NOTHING',
                    [user.email, user.password]
                );
            }
await pool.query(`
                CREATE TABLE IF NOT EXISTS otp_store (
                    email TEXT PRIMARY KEY,
                    otp TEXT NOT NULL,
                    expires_at TIMESTAMP NOT NULL
                )
            `);
            await pool.query(`
                CREATE TABLE IF NOT EXISTS projects (
                    id SERIAL PRIMARY KEY,
                    name TEXT NOT NULL,
                    technicalName TEXT,
                    description TEXT,
                    image TEXT,
                    status TEXT,
                    completion INTEGER DEFAULT 0
                )
            `);
            await pool.query(`
                CREATE TABLE IF NOT EXISTS blogs (
                    id SERIAL PRIMARY KEY,
                    title TEXT NOT NULL,
                    description TEXT NOT NULL,
                    content TEXT,
                    image TEXT,
                    category TEXT DEFAULT 'V2V Insights',
                    author TEXT DEFAULT 'V2V Tech',
                    published_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            `);
            await pool.query(`
                CREATE TABLE IF NOT EXISTS pending_registrations (
                    id SERIAL PRIMARY KEY,
                    name TEXT NOT NULL,
                    email TEXT UNIQUE NOT NULL,
                    password TEXT NOT NULL,
                    requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            `);
            await pool.query(`
                CREATE TABLE IF NOT EXISTS dynamic_features (
                    id SERIAL PRIMARY KEY,
                    name TEXT NOT NULL UNIQUE,
                    slug TEXT NOT NULL UNIQUE,
                    description TEXT DEFAULT '',
                    created_by TEXT DEFAULT '',
                    created_by_email TEXT DEFAULT '',
                    is_active BOOLEAN DEFAULT TRUE,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            `);
            await pool.query(`
                CREATE TABLE IF NOT EXISTS dynamic_feature_fields (
                    id SERIAL PRIMARY KEY,
                    feature_id INTEGER NOT NULL REFERENCES dynamic_features(id),
                    name TEXT NOT NULL,
                    field_type TEXT NOT NULL DEFAULT 'text',
                    required BOOLEAN DEFAULT FALSE,
                    options TEXT DEFAULT '',
                    display_order INTEGER DEFAULT 0,
                    is_active BOOLEAN DEFAULT TRUE,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            `);
            await pool.query(`
                CREATE TABLE IF NOT EXISTS dynamic_feature_records (
                    id SERIAL PRIMARY KEY,
                    feature_id INTEGER NOT NULL REFERENCES dynamic_features(id),
                    created_by TEXT DEFAULT '',
                    created_by_email TEXT DEFAULT '',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            `);
            await pool.query(`
                CREATE TABLE IF NOT EXISTS dynamic_feature_record_values (
                    id SERIAL PRIMARY KEY,
                    record_id INTEGER NOT NULL REFERENCES dynamic_feature_records(id),
                    field_id INTEGER NOT NULL REFERENCES dynamic_feature_fields(id),
                    value TEXT DEFAULT '',
                    UNIQUE(record_id, field_id)
                )
            `);
            await pool.query(`
                CREATE TABLE IF NOT EXISTS dynamic_feature_permissions (
                    id SERIAL PRIMARY KEY,
                    feature_id INTEGER NOT NULL REFERENCES dynamic_features(id),
                    admin_user_id INTEGER NOT NULL REFERENCES admin_users(id),
                    granted_by TEXT DEFAULT '',
                    granted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    UNIQUE(feature_id, admin_user_id)
                )
            `);
            await pool.query(`
                CREATE TABLE IF NOT EXISTS manager_access_requests (
                    id SERIAL PRIMARY KEY,
                    admin_user_id INTEGER NOT NULL REFERENCES admin_users(id),
                    request_type TEXT NOT NULL,
                    manager_id INTEGER REFERENCES dynamic_features(id),
                    message TEXT DEFAULT '',
                    status TEXT DEFAULT 'pending',
                    requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    reviewed_by TEXT DEFAULT '',
                    reviewed_at TIMESTAMP,
                    rejection_reason TEXT DEFAULT ''
                )
            `);
            // Add role, permissions, name and image columns to admin_users if they don't exist
            await pool.query(`ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'CO_FOUNDER'`);
            await pool.query(`ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS can_manage_blogs BOOLEAN DEFAULT FALSE`);
            await pool.query(`ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS can_manage_experiments BOOLEAN DEFAULT FALSE`);
            await pool.query(`ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS name TEXT DEFAULT ''`);
            await pool.query(`ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS image TEXT DEFAULT ''`);
            await pool.query(`ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS blog_granted_by TEXT DEFAULT ''`);
            await pool.query(`ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS experiment_granted_by TEXT DEFAULT ''`);
            await pool.query(`ALTER TABLE dynamic_features ADD COLUMN IF NOT EXISTS category TEXT DEFAULT ''`);
            await pool.query(`ALTER TABLE dynamic_features ADD COLUMN IF NOT EXISTS project_name TEXT DEFAULT ''`);
            await pool.query(`ALTER TABLE dynamic_features ADD COLUMN IF NOT EXISTS icon TEXT DEFAULT 'layers'`);
            await pool.query(`ALTER TABLE dynamic_features ADD COLUMN IF NOT EXISTS image TEXT DEFAULT ''`);
            await pool.query(`ALTER TABLE dynamic_features ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active'`);
            await pool.query(`ALTER TABLE projects ADD COLUMN IF NOT EXISTS created_by TEXT DEFAULT ''`);
            await pool.query(`ALTER TABLE projects ADD COLUMN IF NOT EXISTS created_by_email TEXT DEFAULT ''`);
            const coreUpdates = [
                { email: 'arunsekar.v2v@gmail.com', name: 'Arun Sekar', role: 'MAIN_ADMIN', blogs: true, experiments: true },
                { email: 'jbavanieswaran.v2v@gmail.com', name: 'Bavanieswaran J', role: 'CO_FOUNDER', blogs: false, experiments: false },
                { email: 'sivagurunathan.v2v@gmail.com', name: 'Sivagurunathan', role: 'CO_FOUNDER', blogs: false, experiments: false },
                { email: 'sivaramireddy.v2v@gmail.com', name: 'Siva Rami Reddy', role: 'CO_FOUNDER', blogs: false, experiments: false },
                { email: 'mareeswaran.v2v@gmail.com', name: 'Mareeswaran V', role: 'CO_FOUNDER', blogs: false, experiments: false },
                { email: 'phravin.v2v@gmail.com', name: 'Phravin S', role: 'CO_FOUNDER', blogs: false, experiments: false }
            ];
            for (const u of coreUpdates) {
                const img = ['arunsekar.v2v@gmail.com', 'sivagurunathan.v2v@gmail.com', 'jbavanieswaran.v2v@gmail.com', 'sivaramireddy.v2v@gmail.com', 'mareeswaran.v2v@gmail.com', 'phravin.v2v@gmail.com']
                    .includes(u.email) ? `/team/${u.email.split('.')[0]}.jpg` : '';
                await pool.query(
                    'UPDATE admin_users SET name = $1, role = $2, image = $3, can_manage_blogs = $4, can_manage_experiments = $5 WHERE email = $6',
                    [u.name, u.role, img, u.blogs, u.experiments, u.email]
                );
            }
            console.log('PostgreSQL Database initialized successfully');
        } catch (error) {
            console.error('Error initializing PostgreSQL database:', error);
        }
    };
    initializeDatabase();

} else {
console.log('Using SQLite fallback for local development (PostgreSQL not configured)');
    // We require the original db.cjs to handle initialization
    const sqliteDb = require('./db.cjs');

    // Wrapper to match pg pool interface
    pool = {
        query: (text, params) => {
            return new Promise((resolve, reject) => {
                // 1. Convert $1, $2 to ?
                let sql = text.replace(/\$\d+/g, '?');

                // 2. Handle RETURNING id (Postgres specific) -> Strip it for SQLite compatibility check
                // Newer SQLite supports RETURNING, but to be safe with all versions/drivers:
                const hasReturningId = /RETURNING\s+id/i.test(sql);
                if (hasReturningId) {
                    sql = sql.replace(/RETURNING\s+id/i, '');
                }

                // Determine query type
                const command = sql.trim().split(' ')[0].toUpperCase();

                if (command === 'SELECT') {
                    sqliteDb.all(sql, params, (err, rows) => {
                        if (err) {
                            console.error('SQLite SELECT Error:', err, 'SQL:', sql, 'Params:', params);
                            reject(err);
                        } else {
                            resolve({ rows });
                        }
                    });
                } else {
                    // INSERT, UPDATE, DELETE — normalize booleans for SQLite
                    const sqliteParams = (params || []).map(p => typeof p === 'boolean' ? (p ? 1 : 0) : p);
                    sqliteDb.run(sql, sqliteParams, function (err) {
                        if (err) {
                            console.error('SQLite RUN Error:', err, 'SQL:', sql, 'Params:', params);
                            reject(err);
                        } else {
                            const result = {
                                rows: [],
                                rowCount: this.changes
                            };
                            // If it was an INSERT and we wanted RETURNING ID, mock it
                            if (command === 'INSERT' && hasReturningId) {
                                result.rows.push({ id: this.lastID });
                            }
                            resolve(result);
                        }
                    });
                }
            });
        }
    };
}

module.exports = pool;
