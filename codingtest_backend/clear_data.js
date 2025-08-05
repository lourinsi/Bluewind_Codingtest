const mysql = require("mysql");
require('dotenv').config(); // Load environment variables from .env

// Configure MySQL Connection
const db = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE
});

// Connect to MySQL
db.connect(err => {
    if (err) {
        console.error('Error connecting to MySQL for data clearing:', err.stack);
        process.exit(1); // Exit with error code
    }
    console.log("Connected to MySQL database for data clearing as ID " + db.threadId);

    // List of tables to truncate
    const tablesToTruncate = ['employees', 'users', 'divisions', 'classes'];

    // Function to truncate a single table
    const truncateTable = (tableName) => {
        return new Promise((resolve, reject) => {
            const sql = `TRUNCATE TABLE ${tableName}`;
            db.query(sql, (err) => {
                if (err) {
                    console.error(`Error truncating table ${tableName}:`, err.stack);
                    return reject(err);
                }
                console.log(`Table '${tableName}' truncated successfully.`);
                resolve();
            });
        });
    };

    // Disable foreign key checks, truncate tables, then re-enable checks
    db.query('SET FOREIGN_KEY_CHECKS = 0', (err) => {
        if (err) {
            console.error('Error disabling foreign key checks:', err.stack);
            db.end();
            process.exit(1);
        }
        console.log('Foreign key checks disabled.');

        // Execute truncation for all tables sequentially
        Promise.all(tablesToTruncate.map(truncateTable))
            .then(() => {
                console.log('All specified tables truncated successfully.');
                return new Promise((resolve, reject) => {
                    db.query('SET FOREIGN_KEY_CHECKS = 1', (err) => {
                        if (err) {
                            console.error('Error re-enabling foreign key checks:', err.stack);
                            return reject(err);
                        }
                        console.log('Foreign key checks re-enabled.');
                        resolve();
                    });
                });
            })
            .then(() => {
                console.log('Data clearing process completed.');
                db.end(); // Close connection
                process.exit(0); // Exit successfully
            })
            .catch((error) => {
                console.error('Error during data clearing process:', error);
                db.end(); // Ensure connection is closed even on error
                process.exit(1); // Exit with error code
            });
    });
});
