const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const pool = require('./db-adapter.cjs');
const nodemailer = require('nodemailer');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// CORS Configuration
const corsOptions = {
    origin: process.env.FRONTEND_URL || '*',
    credentials: true,
    optionsSuccessStatus: 200
};

app.use(cors(corsOptions));
app.use(bodyParser.json());

// Configure Transporter with Environment Variables
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// API STATUS
app.get('/', (req, res) => {
    res.json({ message: "V2V API is running..." });
});

// GET all messages (For Admin Dashboard)
app.get('/api/messages', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM contact_messages ORDER BY created_at DESC');
        res.json({
            "message": "success",
            "data": result.rows
        });
    } catch (err) {
        res.status(400).json({ "error": err.message });
    }
});

// POST a new message (For Contact Form)
app.post('/api/contact', async (req, res) => {
    const { name, email, message } = req.body;

    try {
        // Insert into database
        const result = await pool.query(
            'INSERT INTO contact_messages (name, email, message) VALUES ($1, $2, $3) RETURNING id',
            [name, email, message]
        );

        // Send email to info.v2vtech@gmail.com
        try {
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: 'info.v2vtech@gmail.com',
                subject: `New Contact Form Message from ${name}`,
                text: `You have received a new message from the V2V Tech website contact form.\n\nName: ${name}\nEmail: ${email}\nMessage:\n${message}`,
                html: `<h3>New Contact Message</h3>
                       <p><strong>Name:</strong> ${name}</p>
                       <p><strong>Email:</strong> ${email}</p>
                       <p><strong>Message:</strong><br/>${message}</p>`
            });
            console.log("Contact email sent to info.v2vtech@gmail.com");
        } catch (mailError) {
            console.error("Failed to send contact email:", mailError);
            // We still return success since it was saved to the database
        }

        res.json({
            "message": "success",
            "data": { id: result.rows[0].id }
        });
    } catch (err) {
        res.status(400).json({ "error": err.message });
    }
});

// REGISTER - Submit request for admin approval (open to anyone)
app.post('/api/register', async (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ "error": "Name, email and password are required." });
    }

    try {
        // Check if already an admin user
        const existing = await pool.query('SELECT id FROM admin_users WHERE email = $1', [email]);
        if (existing.rows.length > 0) {
            return res.status(400).json({ "error": "An account with this email already exists." });
        }

        // Check if already pending
        const pending = await pool.query('SELECT id FROM pending_registrations WHERE email = $1', [email]);
        if (pending.rows.length > 0) {
            return res.status(400).json({ "error": "A registration request for this email is already pending approval." });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Insert into pending_registrations
        await pool.query(
            'INSERT INTO pending_registrations (name, email, password) VALUES ($1, $2, $3) RETURNING id',
            [name, email, hashedPassword]
        );

        // Notify main admin via email
        try {
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: 'arunsekar.v2v@gmail.com',
                subject: `🔔 New Admin Registration Request from ${name}`,
                html: `<h3>New Registration Request</h3>
                       <p><strong>Name:</strong> ${name}</p>
                       <p><strong>Email:</strong> ${email}</p>
                       <p>Login to the Admin Dashboard to approve or reject this request.</p>`
            });
        } catch (mailError) {
            console.error('Failed to send registration notification:', mailError);
        }

        res.json({ "message": "success", "data": { info: "Registration request submitted. Awaiting admin approval." } });
    } catch (err) {
        res.status(400).json({ "error": err.message });
    }
});

// LOGIN Admin - uses role and name from database
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        const result = await pool.query(
            'SELECT * FROM admin_users WHERE email = $1',
            [email]
        );

        if (result.rows.length > 0) {
            const user = result.rows[0];
            
            // Check password (handle both hashed and legacy plain text)
            let isMatch = false;
            if (user.password.startsWith('$2a$') || user.password.startsWith('$2b$')) {
                isMatch = await bcrypt.compare(password, user.password);
            } else {
                // Legacy plain text check
                isMatch = (password === user.password);
                // Auto-upgrade to hashed password if it matched
                if (isMatch) {
                    const hashed = await bcrypt.hash(password, 10);
                    await pool.query('UPDATE admin_users SET password = $1 WHERE id = $2', [hashed, user.id]);
                }
            }

            if (isMatch) {
                res.json({
                    "message": "success",
                    "data": { 
                        id: user.id, 
                        email: user.email,
                        name: user.name || email.split('@')[0],
                        image: user.image || '',
                        role: user.role || 'member'
                    }
                });
            } else {
                res.status(401).json({ "error": "Invalid credentials" });
            }
        } else {
            // Check if they have a pending registration
            const pending = await pool.query(
                'SELECT id FROM pending_registrations WHERE email = $1',
                [email]
            );
            if (pending.rows.length > 0) {
                res.status(401).json({ "error": "Your registration is pending admin approval. Please wait for confirmation." });
            } else {
                res.status(401).json({ "error": "Invalid credentials" });
            }
        }
    } catch (err) {
        res.status(400).json({ "error": err.message });
    }
});

// FORGOT PASSWORD - Generate OTP and Send Email
app.post('/api/forgot-password', async (req, res) => {
    const { email } = req.body;

    // Whitelist check
    const allowedEmails = [
        'arunsekar.v2v@gmail.com',
        'sivagurunathan.v2v@gmail.com',
        'jbavanieswaran.v2v@gmail.com',
        'sivaramireddy.v2v@gmail.com',
        'mareeswaran.v2v@gmail.com',
        'phravin.v2v@gmail.com'
    ];
    if (!allowedEmails.includes(email)) {
        return res.status(403).json({ "error": "Access denied. Email not found." });
    }

    // Generate 6 digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60000); // 10 minutes

    try {
        // Store OTP (upsert)
        await pool.query(
            `INSERT INTO otp_store (email, otp, expires_at) 
             VALUES ($1, $2, $3) 
             ON CONFLICT (email) 
             DO UPDATE SET otp = $2, expires_at = $3`,
            [email, otp, expiresAt]
        );

        // SEND REAL EMAIL
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: email,
            subject: 'V2V Admin Password Reset OTP',
            text: `Your OTP for password reset is: ${otp}\n\nThis OTP expires in 10 minutes.`
        };

        transporter.sendMail(mailOptions, (error, info) => {
            if (error) {
                console.error('Error sending email:', error);
                return res.status(500).json({ "error": "Failed to send OTP email: " + error.message });
            }
            console.log('Email sent: ' + info.response);
            res.json({ "message": "OTP sent successfully to " + email });
        });
    } catch (err) {
        res.status(500).json({ "error": err.message });
    }
});

// RESET PASSWORD
app.post('/api/reset-password', async (req, res) => {
    const { email, otp, newPassword } = req.body;

    try {
        // Verify OTP
        const result = await pool.query(
            'SELECT * FROM otp_store WHERE email = $1 AND otp = $2',
            [email, otp]
        );

        if (result.rows.length === 0) {
            return res.status(400).json({ "error": "Invalid OTP" });
        }

        // Check expiration
        if (new Date(result.rows[0].expires_at) < new Date()) {
            return res.status(400).json({ "error": "OTP Expired" });
        }

        // Hash New Password
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        // Update Password
        await pool.query(
            'UPDATE admin_users SET password = $1 WHERE email = $2',
            [hashedPassword, email]
        );

        // Delete used OTP
        await pool.query('DELETE FROM otp_store WHERE email = $1', [email]);

        res.json({ "message": "Password updated successfully" });
    } catch (err) {
        res.status(500).json({ "error": "Failed to update password: " + err.message });
    }
});

// ==================== ADMIN-GATED REGISTRATION ====================

// GET pending registrations (Main Admin only)
app.get('/api/pending-registrations', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader !== 'main_admin') {
        return res.status(403).json({ "error": "Only main admin can view pending registrations." });
    }
    try {
        const result = await pool.query('SELECT id, name, email, requested_at FROM pending_registrations ORDER BY requested_at DESC');
        res.json({ "message": "success", "data": result.rows });
    } catch (err) {
        res.status(400).json({ "error": err.message });
    }
});

// APPROVE registration (Main Admin only)
app.post('/api/approve-registration', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader !== 'main_admin') {
        return res.status(403).json({ "error": "Only main admin can approve registrations." });
    }

    const { id, role } = req.body;

    try {
        const pending = await pool.query('SELECT * FROM pending_registrations WHERE id = $1', [id]);
        if (pending.rows.length === 0) {
            return res.status(404).json({ "error": "Registration request not found." });
        }

        const { name, email, password } = pending.rows[0];

        // Move to admin_users with assigned role
        await pool.query(
            'INSERT INTO admin_users (name, email, password, role) VALUES ($1, $2, $3, $4)',
            [name, email, password, role || 'member']
        );

        // Remove from pending
        await pool.query('DELETE FROM pending_registrations WHERE id = $1', [id]);

        // Send approval email
        try {
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: email,
                subject: '✅ V2V Admin Access Approved',
                html: `<h3>Welcome to V2V Admin, ${name}!</h3>
                       <p>Your registration has been approved with the role: <strong>${role || 'member'}</strong></p>
                       <p>You can now login with your credentials.</p>`
            });
        } catch (mailError) {
            console.error('Failed to send approval email:', mailError);
        }

        res.json({ "message": "success" });
    } catch (err) {
        res.status(400).json({ "error": err.message });
    }
});

// REJECT registration (Main Admin only)
app.post('/api/reject-registration', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader !== 'main_admin') {
        return res.status(403).json({ "error": "Only main admin can reject registrations." });
    }

    const { id, reason } = req.body;

    try {
        const pending = await pool.query('SELECT * FROM pending_registrations WHERE id = $1', [id]);
        if (pending.rows.length === 0) {
            return res.status(404).json({ "error": "Registration request not found." });
        }

        const { name, email } = pending.rows[0];

        await pool.query('DELETE FROM pending_registrations WHERE id = $1', [id]);

        // Send rejection email
        try {
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: email,
                subject: '❌ V2V Admin Access Request Declined',
                html: `<h3>Hello ${name},</h3>
                       <p>Your request for V2V Admin access has been declined.</p>
                       ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ''}
                       <p>If you believe this is an error, please contact the V2V team.</p>`
            });
        } catch (mailError) {
            console.error('Failed to send rejection email:', mailError);
        }

        res.json({ "message": "success" });
    } catch (err) {
        res.status(400).json({ "error": err.message });
    }
});

// UPDATE PROFILE (Any Admin)
app.post('/api/update-profile', async (req, res) => {
    const { email, name, image } = req.body;
    console.log(`Attempting profile update for: ${email}`);
    if (!email) return res.status(400).json({ "error": "Email is required" });

    try {
        await pool.query(
            'UPDATE admin_users SET name = $1, image = $2 WHERE email = $3',
            [name, image || '', email]
        );
        console.log(`Profile updated successfully for: ${email}`);
        res.json({ "message": "success" });
    } catch (err) {
        console.error(`Profile update error for ${email}:`, err);
        res.status(400).json({ "error": err.message });
    }
});

// GET all projects (Public)
app.get('/api/projects', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM projects ORDER BY id');
        res.json({ "message": "success", "data": result.rows });
    } catch (err) {
        res.status(400).json({ "error": err.message });
    }
});

// ADD/UPDATE project (Main Admin + Project Head Only)
app.post('/api/projects', async (req, res) => {
    const authHeader = req.headers.authorization;
    const projectHeadEmail = 'sivaramireddy.v2v@gmail.com';

    // Frontend sends user.role as Authorization header.
    // We also allow Project Head by email.
    if (authHeader !== 'main_admin') {
        const { email } = req.body || {};
        if (email !== projectHeadEmail) {
            return res.status(403).json({ "error": "Only main admin can add projects" });
        }
    }


    
    const { name, technicalName, description, image, status, completion } = req.body;
    
    try {
        // Upsert project
        const result = await pool.query(
            `INSERT INTO projects (name, technicalName, description, image, status, completion) 
             VALUES ($1, $2, $3, $4, $5, $6)
             ON CONFLICT (id) DO UPDATE SET name = $1, technicalName = $2, description = $3, image = $4, status = $5, completion = $6
             RETURNING id`,
            [name, technicalName, description, image, status, completion]
        );
        res.json({ "message": "success", "data": { id: result.rows[0].id } });
    } catch (err) {
        res.status(400).json({ "error": err.message });
    }
});

// DELETE project (Main Admin + Project Head Only)
app.delete('/api/projects/:id', async (req, res) => {
    const authHeader = req.headers.authorization;
    const projectHeadEmail = 'sivaramireddy.v2v@gmail.com';

    if (authHeader !== 'main_admin') {
        // For DELETE, frontend currently sends no body, so allow based on authHeader only.
        // Since authHeader is user.role, project head accounts must be role='main_admin' or this will be blocked.
        // To keep behavior consistent, we don't try to read email from body.
        return res.status(403).json({ "error": "Only main admin can delete projects" });
    }

    
    try {
        await pool.query('DELETE FROM projects WHERE id = $1', [req.params.id]);
        res.json({ "message": "success" });
    } catch (err) {
        res.status(400).json({ "error": err.message });
    }
});

// ==================== BLOG CRUD ====================

// GET all blogs
app.get('/api/blogs', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM blogs ORDER BY published_at DESC');
        res.json({ message: 'success', data: result.rows });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// GET single blog
app.get('/api/blogs/:id', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM blogs WHERE id = $1', [req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Blog not found' });
        res.json({ message: 'success', data: result.rows[0] });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// POST create new blog (website manager + main admin)
app.post('/api/blogs', async (req, res) => {
    const { title, description, content, image, category, author } = req.body;
    try {
        const result = await pool.query(
            'INSERT INTO blogs (title, description, content, image, category, author) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
            [title, description, content || '', image || '', category || 'V2V Insights', author || 'V2V Tech']
        );
        res.json({ message: 'success', data: { id: result.rows[0].id } });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// PUT update blog
app.put('/api/blogs/:id', async (req, res) => {
    const { title, description, content, image, category, author } = req.body;
    try {
        await pool.query(
            'UPDATE blogs SET title=$1, description=$2, content=$3, image=$4, category=$5, author=$6 WHERE id=$7',
            [title, description, content, image, category, author, req.params.id]
        );
        res.json({ message: 'success' });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// DELETE blog
app.delete('/api/blogs/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM blogs WHERE id = $1', [req.params.id]);
        res.json({ message: 'success' });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Start the server
app.listen(PORT, () => {
    console.log(`V2V Server running on port ${PORT}`);
});

module.exports = app;
