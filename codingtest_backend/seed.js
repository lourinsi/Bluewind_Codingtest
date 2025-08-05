const mysql = require("mysql");
require('dotenv').config(); // Load environment variables from .env
const axios = require('axios'); // Import axios for making HTTP requests

// Configure MySQL Connection
const db = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE
});

// Helper function to seed data if a table is empty
const seedTable = (tableName, checkColumn, data, callback) => {
    const checkSql = `SELECT COUNT(*) AS count FROM ${tableName}`;
    db.query(checkSql, (err, results) => {
        if (err) {
            console.error(`Error checking ${tableName} table:`, err.stack);
            return callback(err);
        }
        if (results[0].count === 0) {
            console.log(`${tableName} table is empty. Seeding default data...`);
            const insertSql = `INSERT INTO ${tableName} (${checkColumn}) VALUES ?`;
            const values = data.map(item => [item]);
            db.query(insertSql, [values], (insertErr) => {
                if (insertErr) {
                    console.error(`Error seeding ${tableName} table:`, insertErr.stack);
                    return callback(insertErr);
                }
                console.log(`Default ${tableName} seeded successfully.`);
                callback(null);
            });
        } else {
            console.log(`${tableName} table already contains data. Skipping seeding.`);
            callback(null);
        }
    });
};

// Function to generate a random date of birth (not in the future)
const getRandomDate = (startYear, endYear) => {
    const start = new Date(startYear, 0, 1);
    const end = new Date(endYear, 11, 31);
    const date = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
    return date.toISOString().split('T')[0]; // Format as YYYY-MM-DD
};

// Connect to MySQL
db.connect(err => {
    if (err) {
        console.error('Error connecting to MySQL for seeding:', err.stack);
        process.exit(1); // Exit with error code
    }
    console.log("Connected to MySQL database for seeding as ID " + db.threadId);

    // Array to hold seeding tasks (promises or callbacks)
    const seedingTasks = [];

    // Seed default divisions with new values
    const defaultDivisions = ['Mobile', 'Web', 'Infra'];
    seedingTasks.push(new Promise((resolve, reject) => {
        seedTable('divisions', 'division_name', defaultDivisions, (seedErr) => {
            if (seedErr) return reject(seedErr);
            resolve();
        });
    }));

    // Seed default classes with new values
    const defaultClasses = ['A', 'AE', 'AS', 'WA', 'WAS', 'WAE'];
    seedingTasks.push(new Promise((resolve, reject) => {
        seedTable('classes', 'class_name', defaultClasses, (seedErr) => {
            if (seedErr) return reject(seedErr);
            resolve();
        });
    }));

    // Run all initial seeding tasks (users, divisions, classes) first
    Promise.all(seedingTasks)
        .then(() => {
            console.log('Initial seeding tasks (users, divisions, classes) completed.');

            // Now, seed employees, using the seeded divisions and classes
            return new Promise(async (resolve, reject) => {
                console.log('Fetching 20 random employees from API and seeding...');
                try {
                    const response = await axios.get('https://randomuser.me/api/?results=20&inc=name');
                    const randomUsers = response.data.results;

                    const employeesToSeed = [];
                    for (let i = 0; i < 20; i++) {
                        const user = randomUsers[i];
                        const firstName = user.name.first;
                        const lastName = user.name.last;
                        const division = defaultDivisions[Math.floor(Math.random() * defaultDivisions.length)];
                        const employeeClass = defaultClasses[Math.floor(Math.random() * defaultClasses.length)];
                        const birthday = getRandomDate(1970, 2000); // Random birthday between 1970 and 2000

                        employeesToSeed.push([firstName, lastName, division, employeeClass, birthday]);
                    }

                    const insertEmployeesSql = `INSERT INTO employees (first_name, last_name, division, class, birthday) VALUES ?`;
                    db.query(insertEmployeesSql, [employeesToSeed], (insertErr) => {
                        if (insertErr) {
                            console.error('Error seeding employees table:', insertErr.stack);
                            return reject(insertErr);
                        }
                        console.log('20 random employees seeded successfully from API.');
                        resolve();
                    });
                } catch (apiError) {
                    console.error('Error fetching random users from API:', apiError.message);
                    return reject(apiError);
                }
            });
        })
        .then(() => {
            console.log('All seeding tasks completed successfully.');
            db.end(); // Close connection after all tasks are done
            process.exit(0); // Exit successfully
        })
        .catch((error) => {
            console.error('One or more seeding tasks failed:', error);
            db.end(); // Ensure connection is closed even on error
            process.exit(1); // Exit with error code
        });
});
