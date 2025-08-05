Full name: LORENZ LEO V. ROJAS
login: lourinsi@admin
pass:inc0rr3ct


How to run:
1. Start Your Web & Database Server
Open XAMPP Control Panel.

Click Start next to Apache and MySQL.

Make sure both are green (running).

2. Start the Backend Server
Open a terminal.

Go to backend folder:
cd coding test_backend

Start the server:
npm run devStart
You should see: "Server running on port 3000"

3. Start the Frontend App
Open another terminal.

Go to frontend folder:
cd coding test_frontend

Run the frontend server:
npm run dev
This should open your browser or give a URL like http://localhost:5173/

4. Access the App
Open your browser.

Go to http://localhost:5173/
You should see the login page.

🛠️ Database Commands (Optional)
➕ Seed Sample Data
Adds admin user + sample employees, divisions, classes.
In a new terminal, run:

cd coding test_backend
npm run seed


🧹 Clear All Data
Removes all users, employees, divisions, and classes.
In a new terminal, run:

cd coding test_backend
npm run clear-data
