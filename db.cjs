const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Create a new database file in the server directory
const dbPath = path.resolve(__dirname, 'v2v.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err.message);
    } else {
        console.log('Connected to the SQLite database.');

        // Create messages table
        db.run(`CREATE TABLE IF NOT EXISTS contact_messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            message TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`, (err) => {
            if (err) {
                console.error('Error creating table', err.message);
            }
        });

        // Create admin_users table
        db.run(`CREATE TABLE IF NOT EXISTS admin_users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`, (err) => {
            if (err) {
                console.error('Error creating admin_users table', err.message);
            } else {
// Seed default users if table creation check passed (or exists)
const defaultUsers = [
                    { email: 'arunsekar.v2v@gmail.com', password: 'V2V@Admin2026!' },
                    { email: 'sivagurunathan.v2v@gmail.com', password: 'V2V@Admin2026!' },
                    { email: 'jbavanieswaran.v2v@gmail.com', password: 'V2V@Admin2026!' },
                    { email: 'sivaramireddy.v2v@gmail.com', password: 'V2V@Admin2026!' },
                    { email: 'phravin.v2v@gmail.com', password: 'V2V@Admin2026!' },
                    { email: 'mareeswaran.v2v@gmail.com', password: 'V2V@Admin2026!' }
                ];

                const insertSql = `INSERT OR IGNORE INTO admin_users (email, password) VALUES (?, ?)`;

                defaultUsers.forEach(user => {
                    db.run(insertSql, [user.email, user.password], (err) => {
                        if (err) {
                            console.error(`Error inserting default user ${user.email}`, err.message);
                        } else {
                            // console.log(`Ensured user ${user.email} exists.`);
                        }
                    });
                });
            }
        });

// Create otp_store table
        db.run(`CREATE TABLE IF NOT EXISTS otp_store (
            email TEXT PRIMARY KEY,
            otp TEXT NOT NULL,
            expires_at DATETIME NOT NULL
        )`, (err) => {
            if (err) {
                console.error('Error creating otp_store table', err.message);
            }
        });

        // Create projects table
        db.run(`CREATE TABLE IF NOT EXISTS projects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            technicalName TEXT,
            description TEXT,
            image TEXT,
            status TEXT,
            completion INTEGER DEFAULT 0
        )`, (err) => {
            if (err) {
                console.error('Error creating projects table', err.message);
            }
        });
        // Create blogs table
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

        // Create pending_registrations table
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

        // Add role and name columns to admin_users (safe for reruns)
        db.run(`ALTER TABLE admin_users ADD COLUMN role TEXT DEFAULT 'member'`, (err) => {
            if (!err || (err && err.message.includes('duplicate'))) {
                // Update existing core members with roles
                const coreUpdates = [
                    { email: 'arunsekar.v2v@gmail.com', name: 'Arun Sekar', role: 'main_admin' },
                    { email: 'jbavanieswaran.v2v@gmail.com', name: 'Bavanieswaran J', role: 'main_admin' },
                    { email: 'sivagurunathan.v2v@gmail.com', name: 'Sivagurunathan', role: 'member' },
                    { email: 'sivaramireddy.v2v@gmail.com', name: 'Siva Rami Reddy', role: 'member' },
                    { email: 'mareeswaran.v2v@gmail.com', name: 'Mareeswaran V', role: 'member' },
                    { email: 'phravin.v2v@gmail.com', name: 'Phravin S', role: 'member' }
                ];
                coreUpdates.forEach(u => {
                    db.run('UPDATE admin_users SET role = ? WHERE email = ?', [u.role, u.email]);
                });
            }
        });
        db.run(`ALTER TABLE admin_users ADD COLUMN name TEXT DEFAULT ''`, (err) => {
            if (!err || (err && err.message.includes('duplicate'))) {
                const nameUpdates = [
                    { email: 'arunsekar.v2v@gmail.com', name: 'Arun Sekar' },
                    { email: 'jbavanieswaran.v2v@gmail.com', name: 'Bavanieswaran J' },
                    { email: 'sivagurunathan.v2v@gmail.com', name: 'Sivagurunathan' },
                    { email: 'sivaramireddy.v2v@gmail.com', name: 'Siva Rami Reddy' },
                    { email: 'mareeswaran.v2v@gmail.com', name: 'Mareeswaran V' },
                    { email: 'phravin.v2v@gmail.com', name: 'Phravin S' }
                ];
                nameUpdates.forEach(u => {
                    db.run('UPDATE admin_users SET name = ? WHERE email = ?', [u.name, u.email]);
                });
            }
        });
        db.run(`ALTER TABLE admin_users ADD COLUMN image TEXT DEFAULT ''`, (err) => {
            if (!err || (err && err.message.includes('duplicate'))) {
                // Initial sync for core members if needed
                const imageUpdates = [
                    { email: 'arunsekar.v2v@gmail.com', image: '/team/arun.jpg' },
                    { email: 'sivagurunathan.v2v@gmail.com', image: '/team/sivagurunathan.jpg' },
                    { email: 'sivaramireddy.v2v@gmail.com', image: '/team/sivarami.jpg' },
                    { email: 'phravin.v2v@gmail.com', image: '/team/phravin.jpg' },
                    { email: 'jbavanieswaran.v2v@gmail.com', image: '/team/bavanies.jpg' },
                    { email: 'mareeswaran.v2v@gmail.com', image: '/team/Mareeswaran.jpg' }
                ];
                imageUpdates.forEach(u => {
                    db.run('UPDATE admin_users SET image = ? WHERE email = ?', [u.image, u.email]);
                });
            }
        });
    }
});

module.exports = db;
