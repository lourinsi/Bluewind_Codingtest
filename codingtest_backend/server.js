const express = require("express");
const app = express();
const cors = require("cors");
const mysql = require("mysql");
const jwt = require("jsonwebtoken");
require('dotenv').config(); // Load environment variables from .env

// Middleware
app.use(cors());
app.use(express.json()); // To parse JSON request bodies

// Configure MySQL Connection
const db = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE
});

// Connect to MySQL and ensure tables exist
db.connect(err => {
    if (err) {
        console.error('Error connecting to MySQL:', err.stack);
        return;
    }
    console.log("Connected to MySQL database as ID " + db.threadId);

    // SQL to create 'employees' table if it doesn't exist
    const createEmployeesTableSql = `
        CREATE TABLE IF NOT EXISTS employees (
            id INT AUTO_INCREMENT PRIMARY KEY,
            first_name VARCHAR(255) NOT NULL,
            last_name VARCHAR(255) NOT NULL,
            division VARCHAR(255),
            class VARCHAR(255),
            birthday DATE,
            delete_flg BOOLEAN DEFAULT FALSE
        )
    `;
    db.query(createEmployeesTableSql, (tableErr) => {
        if (tableErr) {
            console.error('Error creating employees table:', tableErr.stack);
            return;
        }
        console.log("Employees table ensured (created if not exists).");
    });

    // SQL to create 'users' table if it doesn't exist
    const createUsersTableSql = `
        CREATE TABLE IF NOT EXISTS users (
            user_ID INT AUTO_INCREMENT PRIMARY KEY,
            email VARCHAR(255) NOT NULL UNIQUE,
            password VARCHAR(255) NOT NULL,
            delete_flg BOOLEAN DEFAULT FALSE
        )
    `;
    db.query(createUsersTableSql, (tableErr) => {
        if (tableErr) {
            console.error('Error creating users table:', tableErr.stack);
            return;
        }
        console.log("Users table ensured (created if not exists).");

        // Insert a default admin user if their email does not already exist
        const adminEmail = 'lourinsi@admin';
        const adminPassword = 'inc0rr3ct'; // In a real app, hash this password!

        const checkAdminUserSql = "SELECT COUNT(*) AS count FROM users WHERE email = ?";
        db.query(checkAdminUserSql, [adminEmail], (checkErr, results) => {
            if (checkErr) {
                console.error('Error checking default admin user:', checkErr.stack);
                return;
            }
            if (results[0].count === 0) {
                const insertAdminUserSql = "INSERT INTO users (email, password) VALUES (?, ?)";
                db.query(insertAdminUserSql, [adminEmail, adminPassword], (insertErr) => {
                    if (insertErr) {
                        console.error('Error inserting default admin user:', insertErr.stack);
                        return;
                    }
                    console.log(`Default admin user '${adminEmail}' inserted.`);
                });
            } else {
                console.log(`Default admin user '${adminEmail}' already exists.`);
            }
        });
    });

    // SQL to create 'divisions' table if it doesn't exist
    const createDivisionsTableSql = `
        CREATE TABLE IF NOT EXISTS divisions (
            id INT AUTO_INCREMENT PRIMARY KEY,
            division_name VARCHAR(255) NOT NULL UNIQUE,
            delete_flg BOOLEAN DEFAULT FALSE
        )
    `;
    db.query(createDivisionsTableSql, (tableErr) => {
        if (tableErr) {
            console.error('Error creating divisions table:', tableErr.stack);
            return;
        }
        console.log("Divisions table ensured (created if not exists).");
    });

    // SQL to create 'classes' table if it doesn't exist
    const createClassesTableSql = `
        CREATE TABLE IF NOT EXISTS classes (
            id INT AUTO_INCREMENT PRIMARY KEY,
            class_name VARCHAR(255) NOT NULL UNIQUE,
            delete_flg BOOLEAN DEFAULT FALSE
        )
    `;
    db.query(createClassesTableSql, (tableErr) => {
        if (tableErr) {
            console.error('Error creating classes table:', tableErr.stack);
            return;
        }
        console.log("Classes table ensured (created if not exists).");
    });
});

// JWT Authentication Middleware
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Extract token from "Bearer TOKEN"

    if (token == null) {
        return res.status(401).json({ message: "Access Denied: No token provided" }); // Unauthorized
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
            // If token is invalid or expired
            return res.status(403).json({ message: "Access Denied: Invalid token" }); // Forbidden
        }
        req.user = user; // Attach user payload to request
        next(); // Proceed to the next middleware/route handler
    });
}

// === API Endpoints ===

// 1. Login Endpoint (Public)
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;

    // Query the database for the user
    const sql = "SELECT * FROM users WHERE email = ? AND delete_flg = FALSE";
    db.query(sql, [email], (err, results) => {
        if (err) {
            console.error('Login error:', err.stack);
            return res.status(500).json({ message: 'Server error during login' });
        }
        if (results.length === 0) {
            // User not found by email
            return res.status(401).json({ message: "Invalid credentials" }); // Or "Email not found"
        }

        const user = results[0];
        // In a real app, you would compare hashed passwords here
        if (password === user.password) { // For exam, direct comparison
            const userPayload = { id: user.user_ID, email: user.email, role: "admin" }; // Adjust role as needed
            const accessToken = jwt.sign(userPayload, process.env.JWT_SECRET, { expiresIn: '1h' });
            res.json({ accessToken: accessToken, message: "Login successful" });
        } else {
            // User found by email, but password does not match
            res.status(401).json({ message: "password is inc0rr3ct (literally)" }); // Specific message
        }
    });
});

// 2. Get All Employees (Protected) - With Search, Sort, Pagination
app.get('/api/employees', authenticateToken, (req, res) => {
    let { search, sort_by = 'id', sort_order = 'ASC', page = 1, limit = 10 } = req.query;

    // Basic sanitization for sort_by and sort_order to prevent SQL injection
    const validSortColumns = ['id', 'first_name', 'last_name', 'division', 'class', 'birthday'];
    if (!validSortColumns.includes(sort_by)) {
        sort_by = 'id'; // Default to id if invalid column is provided
    }
    if (!['ASC', 'DESC'].includes(sort_order.toUpperCase())) {
        sort_order = 'ASC'; // Default to ASC if invalid order is provided
    }

    const offset = (parseInt(page) - 1) * parseInt(limit);

    let sql = 'SELECT * FROM employees WHERE delete_flg = FALSE'; // Filter out deleted records
    let countSql = 'SELECT COUNT(*) AS total FROM employees WHERE delete_flg = FALSE';
    const params = [];
    const countParams = [];

    if (search) {
        const searchTerm = `%${search}%`;
        sql += ' AND (first_name LIKE ? OR last_name LIKE ? OR division LIKE ? OR class LIKE ?)';
        countSql += ' AND (first_name LIKE ? OR last_name LIKE ? OR division LIKE ? OR class LIKE ?)';
        params.push(searchTerm, searchTerm, searchTerm, searchTerm);
        countParams.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }

    sql += ` ORDER BY ${sort_by} ${sort_order} LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), offset);

    db.query(countSql, countParams, (countErr, countResults) => {
        if (countErr) {
            console.error('Error counting employees:', countErr.stack);
            return res.status(500).json({ message: 'Failed to count employees' });
        }
        const totalItems = countResults[0].total;

        db.query(sql, params, (err, results) => {
            if (err) {
                console.error('Error fetching employees:', err.stack);
                return res.status(500).json({ message: 'Failed to retrieve employees' });
            }
            res.json({
                data: results,
                pagination: {
                    totalItems,
                    currentPage: parseInt(page),
                    itemsPerPage: parseInt(limit),
                    totalPages: Math.ceil(totalItems / parseInt(limit))
                }
            });
        });
    });
});

// 3. Get Employee by ID (Protected)
app.get('/api/employees/:id', authenticateToken, (req, res) => {
    const { id } = req.params;
    const sql = 'SELECT * FROM employees WHERE id = ? AND delete_flg = FALSE';
    db.query(sql, [id], (err, results) => {
        if (err) {
            console.error('Error fetching employee by ID:', err.stack);
            return res.status(500).json({ message: 'Failed to retrieve employee' });
        }
        if (results.length === 0) {
            return res.status(404).json({ message: 'Employee not found' });
        }
        res.json(results[0]);
    });
});

// 4. Add New Employee (Protected)
app.post('/api/employees', authenticateToken, (req, res) => {
    const { first_name, last_name, division, class: employeeClass, birthday } = req.body; // 'class' is a reserved keyword, use alias

    if (!first_name || !last_name) {
        return res.status(400).json({ message: 'First name and Last name are required' });
    }

    const sql = 'INSERT INTO employees (first_name, last_name, division, class, birthday) VALUES (?, ?, ?, ?, ?)';
    const values = [first_name, last_name, division, employeeClass, birthday];

    db.query(sql, values, (err, result) => {
        if (err) {
            console.error('Error adding employee:', err.stack);
            return res.status(500).json({ message: 'Failed to add employee' });
        }
        const newEmployee = { id: result.insertId, first_name, last_name, division, class: employeeClass, birthday, delete_flg: false };
        res.status(201).json(newEmployee);
    });
});

// 5. Update Employee (Protected)
app.put('/api/employees/:id', authenticateToken, (req, res) => {
    const { id } = req.params;
    const { first_name, last_name, division, class: employeeClass, birthday } = req.body;

    if (!first_name || !last_name) {
        return res.status(400).json({ message: 'First name and Last name are required' });
    }

    const sql = 'UPDATE employees SET first_name = ?, last_name = ?, division = ?, class = ?, birthday = ? WHERE id = ?';
    const values = [first_name, last_name, division, employeeClass, birthday, id];

    db.query(sql, values, (err, result) => {
        if (err) {
            console.error('Error updating employee:', err.stack);
            return res.status(500).json({ message: 'Failed to update employee' });
        }
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Employee not found' });
        }
        const updatedEmployee = { id: parseInt(id), first_name, last_name, division, class: employeeClass, birthday };
        res.json(updatedEmployee);
    });
});

// 6. Delete Employee (Protected) - Soft Delete
app.delete('/api/employees/:id', authenticateToken, (req, res) => {
    const { id } = req.params;
    // Perform a soft delete by setting delete_flg to TRUE
    const sql = 'UPDATE employees SET delete_flg = TRUE WHERE id = ?';
    db.query(sql, [id], (err, result) => {
        if (err) {
            console.error('Error soft-deleting employee:', err.stack);
            return res.status(500).json({ message: 'Failed to delete employee' });
        }
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Employee not found' });
        }
        res.status(204).end(); // 204 No Content for successful deletion
    });
});

// 7. Get All Divisions (Protected)
app.get('/api/divisions', authenticateToken, (req, res) => {
    const sql = 'SELECT division_name FROM divisions WHERE delete_flg = FALSE ORDER BY division_name ASC';
    db.query(sql, (err, results) => {
        if (err) {
            console.error('Error fetching divisions:', err.stack);
            return res.status(500).json({ message: 'Failed to retrieve divisions' });
        }
        res.json(results.map(row => row.division_name)); // Return an array of names
    });
});

// 8. Get All Classes (Protected)
app.get('/api/classes', authenticateToken, (req, res) => {
    const sql = 'SELECT class_name FROM classes WHERE delete_flg = FALSE ORDER BY class_name ASC';
    db.query(sql, (err, results) => {
        if (err) {
            console.error('Error fetching classes:', err.stack);
            return res.status(500).json({ message: 'Failed to retrieve classes' });
        }
        res.json(results.map(row => row.class_name)); // Return an array of names
    });
});

// Root endpoint
app.get('/', (req, res) => {
    res.send("Welcome to the HR System API");
});

// Start the server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
