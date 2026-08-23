const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'v2v.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err.message);
        return;
    }

    console.log('Connected to the SQLite database.');

    db.serialize(() => {
        db.run(`CREATE TABLE IF NOT EXISTS contact_messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            message TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`, (err) => {
            if (err) {
                console.error('Error creating contact_messages table', err.message);
            }
        });

        db.run(`CREATE TABLE IF NOT EXISTS admin_users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`, (err) => {
            if (err) {
                console.error('Error creating admin_users table', err.message);
            }
        });

        const defaultUsers = [
            { email: 'arunsekar.v2v@gmail.com', password: 'V2V@Admin2026!' },
            { email: 'sivagurunathan.v2v@gmail.com', password: 'V2V@Admin2026!' },
            { email: 'jbavanieswaran.v2v@gmail.com', password: 'V2V@Admin2026!' },
            { email: 'sivaramireddy.v2v@gmail.com', password: 'V2V@Admin2026!' },
            { email: 'phravin.v2v@gmail.com', password: 'V2V@Admin2026!' },
            { email: 'mareeswaran.v2v@gmail.com', password: 'V2V@Admin2026!' }
        ];

        const insertSql = `INSERT OR IGNORE INTO admin_users (email, password) VALUES (?, ?)`;
        defaultUsers.forEach((user) => {
            db.run(insertSql, [user.email, user.password], (err) => {
                if (err) {
                    console.error(`Error inserting default user ${user.email}`, err.message);
                }
            });
        });

        const alterStatements = [
            { sql: `ALTER TABLE admin_users ADD COLUMN role TEXT DEFAULT 'CO_FOUNDER'`, name: 'role' },
            { sql: `ALTER TABLE admin_users ADD COLUMN can_manage_blogs INTEGER DEFAULT 0`, name: 'can_manage_blogs' },
            { sql: `ALTER TABLE admin_users ADD COLUMN can_manage_experiments INTEGER DEFAULT 0`, name: 'can_manage_experiments' },
            { sql: `ALTER TABLE admin_users ADD COLUMN name TEXT DEFAULT ''`, name: 'name' },
            { sql: `ALTER TABLE admin_users ADD COLUMN image TEXT DEFAULT ''`, name: 'image' },
            { sql: `ALTER TABLE admin_users ADD COLUMN blog_granted_by TEXT DEFAULT ''`, name: 'blog_granted_by' },
            { sql: `ALTER TABLE admin_users ADD COLUMN experiment_granted_by TEXT DEFAULT ''`, name: 'experiment_granted_by' }
        ];

        alterStatements.forEach(({ sql, name }) => {
            db.run(sql, (err) => {
                if (err && !err.message.includes('duplicate') && !err.message.includes('already exists')) {
                    console.error(`Error adding ${name} column`, err.message);
                }
            });
        });

        const coreUpdates = [
            { email: 'arunsekar.v2v@gmail.com', name: 'Arun Sekar', role: 'MAIN_ADMIN', blogs: 1, experiments: 1 },
                { email: 'jbavanieswaran.v2v@gmail.com', name: 'Bavanieswaran J', role: 'CO_FOUNDER', blogs: 0, experiments: 0 },
            { email: 'sivagurunathan.v2v@gmail.com', name: 'Sivagurunathan', role: 'CO_FOUNDER', blogs: 0, experiments: 0 },
            { email: 'sivaramireddy.v2v@gmail.com', name: 'Siva Rami Reddy', role: 'CO_FOUNDER', blogs: 0, experiments: 0 },
            { email: 'mareeswaran.v2v@gmail.com', name: 'Mareeswaran V', role: 'CO_FOUNDER', blogs: 0, experiments: 0 },
            { email: 'phravin.v2v@gmail.com', name: 'Phravin S', role: 'CO_FOUNDER', blogs: 0, experiments: 0 }
        ];

        coreUpdates.forEach((u) => {
            db.run(
                'UPDATE admin_users SET role = ?, can_manage_blogs = ?, can_manage_experiments = ?, name = ? WHERE email = ?',
                [u.role, u.blogs, u.experiments, u.name, u.email],
                (err) => {
                    if (err) {
                        console.error(`Error updating user ${u.email}`, err.message);
                    }
                }
            );
        });

        const imageUpdates = [
            { email: 'arunsekar.v2v@gmail.com', image: '/team/arun.jpg' },
            { email: 'sivagurunathan.v2v@gmail.com', image: '/team/sivagurunathan.jpg' },
            { email: 'sivaramireddy.v2v@gmail.com', image: '/team/sivarami.jpg' },
            { email: 'phravin.v2v@gmail.com', image: '/team/phravin.jpg' },
            { email: 'jbavanieswaran.v2v@gmail.com', image: '/team/bavanies.jpg' },
            { email: 'mareeswaran.v2v@gmail.com', image: '/team/Mareeswaran.jpg' }
        ];

        imageUpdates.forEach((u) => {
            db.run('UPDATE admin_users SET image = ? WHERE email = ?', [u.image, u.email], (err) => {
                if (err) {
                    console.error(`Error updating image for ${u.email}`, err.message);
                }
            });
        });

        db.run(`CREATE TABLE IF NOT EXISTS otp_store (
            email TEXT PRIMARY KEY,
            otp TEXT NOT NULL,
            expires_at DATETIME NOT NULL
        )`, (err) => {
            if (err) {
                console.error('Error creating otp_store table', err.message);
            }
        });

        db.run(`CREATE TABLE IF NOT EXISTS projects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            technicalName TEXT,
            description TEXT,
            image TEXT,
            status TEXT,
            completion INTEGER DEFAULT 0,
            created_by TEXT DEFAULT '',
            created_by_email TEXT DEFAULT ''
        )`, (err) => {
            if (err) {
                console.error('Error creating projects table', err.message);
            }
        });

        db.run(`ALTER TABLE projects ADD COLUMN created_by TEXT DEFAULT ''`, (err) => {
            if (err && !err.message.includes('duplicate') && !err.message.includes('already exists')) {
                console.error('Error adding created_by column', err.message);
            }
        });
        db.run(`ALTER TABLE projects ADD COLUMN created_by_email TEXT DEFAULT ''`, (err) => {
            if (err && !err.message.includes('duplicate') && !err.message.includes('already exists')) {
                console.error('Error adding created_by_email column', err.message);
            }
        });

        db.run(`CREATE TABLE IF NOT EXISTS blogs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            content TEXT,
            image TEXT,
            category TEXT DEFAULT 'V2V Insights',
            author TEXT DEFAULT 'V2V Tech',
            published_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`, (err) => {
            if (err) {
                console.error('Error creating blogs table', err.message);
            }
        });

        db.run(`CREATE TABLE IF NOT EXISTS pending_registrations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            requested_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`, (err) => {
            if (err) {
                console.error('Error creating pending_registrations table', err.message);
            }
        });

        db.run(`CREATE TABLE IF NOT EXISTS dynamic_features (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            slug TEXT NOT NULL UNIQUE,
            description TEXT DEFAULT '',
            created_by TEXT DEFAULT '',
            created_by_email TEXT DEFAULT '',
            is_active INTEGER DEFAULT 1,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`, (err) => {
            if (err) console.error('Error creating dynamic_features table', err.message);
        });

        db.run(`CREATE TABLE IF NOT EXISTS dynamic_feature_fields (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            feature_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            field_type TEXT NOT NULL DEFAULT 'text',
            required INTEGER DEFAULT 0,
            options TEXT DEFAULT '',
            display_order INTEGER DEFAULT 0,
            is_active INTEGER DEFAULT 1,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (feature_id) REFERENCES dynamic_features(id)
        )`, (err) => {
            if (err) console.error('Error creating dynamic_feature_fields table', err.message);
        });

        db.run(`CREATE TABLE IF NOT EXISTS dynamic_feature_records (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            feature_id INTEGER NOT NULL,
            created_by TEXT DEFAULT '',
            created_by_email TEXT DEFAULT '',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (feature_id) REFERENCES dynamic_features(id)
        )`, (err) => {
            if (err) console.error('Error creating dynamic_feature_records table', err.message);
        });

        db.run(`CREATE TABLE IF NOT EXISTS dynamic_feature_record_values (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            record_id INTEGER NOT NULL,
            field_id INTEGER NOT NULL,
            value TEXT DEFAULT '',
            FOREIGN KEY (record_id) REFERENCES dynamic_feature_records(id),
            FOREIGN KEY (field_id) REFERENCES dynamic_feature_fields(id),
            UNIQUE(record_id, field_id)
        )`, (err) => {
            if (err) console.error('Error creating dynamic_feature_record_values table', err.message);
        });

        db.run(`CREATE TABLE IF NOT EXISTS dynamic_feature_permissions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            feature_id INTEGER NOT NULL,
            admin_user_id INTEGER NOT NULL,
            granted_by TEXT DEFAULT '',
            granted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (feature_id) REFERENCES dynamic_features(id),
            FOREIGN KEY (admin_user_id) REFERENCES admin_users(id),
            UNIQUE(feature_id, admin_user_id)
        )`, (err) => {
            if (err) console.error('Error creating dynamic_feature_permissions table', err.message);
        });

        db.run(`CREATE TABLE IF NOT EXISTS manager_access_requests (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            admin_user_id INTEGER NOT NULL,
            request_type TEXT NOT NULL,
            manager_id INTEGER,
            message TEXT DEFAULT '',
            status TEXT DEFAULT 'pending',
            requested_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            reviewed_by TEXT DEFAULT '',
            reviewed_at DATETIME,
            rejection_reason TEXT DEFAULT '',
            FOREIGN KEY (admin_user_id) REFERENCES admin_users(id),
            FOREIGN KEY (manager_id) REFERENCES dynamic_features(id)
        )`, (err) => {
            if (err) console.error('Error creating manager_access_requests table', err.message);
        });

        // Safe migrations for manager metadata columns
        const managerMetaCols = [
            ['category', "TEXT DEFAULT ''"],
            ['project_name', "TEXT DEFAULT ''"],
            ['icon', "TEXT DEFAULT 'layers'"],
            ['image', "TEXT DEFAULT ''"],
            ['status', "TEXT DEFAULT 'active'"],
        ];
        db.all(`PRAGMA table_info(dynamic_features)`, (err, cols) => {
            if (err || !cols) return;
            const existing = new Set(cols.map(c => c.name));
            managerMetaCols.forEach(([col, def]) => {
                if (!existing.has(col)) {
                    db.run(`ALTER TABLE dynamic_features ADD COLUMN ${col} ${def}`, e => {
                        if (e) console.error(`Error adding dynamic_features.${col}`, e.message);
                    });
                }
            });
        });
    });
});

module.exports = db;
