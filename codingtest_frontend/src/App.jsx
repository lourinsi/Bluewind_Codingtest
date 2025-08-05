import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { checkAuth } from './slices/authSlice'; // Ensure this path is correct
import { Login } from './components/Login';
import { DashboardLayout } from './components/DashboardLayout'; // Assuming you have this layout component
import { EmployeeList } from './components/EmployeeList';
import { EmployeeDetails } from './components/EmployeeDetails';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

function App() {
  const dispatch = useDispatch();
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);

  // Check authentication status on initial load
  useEffect(() => {
    dispatch(checkAuth());
  }, [dispatch]);

  return (
    <Router>
      <Routes>
        {/* Public route for login */}
        <Route path="/login" element={<Login />} />

        {/* Protected routes under DashboardLayout */}
        <Route
          path="/"
          element={isAuthenticated ? <DashboardLayout /> : <Navigate to="/login" replace />}
        >
          {/* Default route for authenticated users - shows employee list */}
          <Route index element={<EmployeeList />} />
          {/* Route for employee details, uses a dynamic ID parameter */}
          <Route path="employees/:employeeId" element={<EmployeeDetails />} />
        </Route>

        {/* Redirect any unmatched routes to login if not authenticated, or to dashboard if authenticated */}
        <Route
          path="*"
          element={isAuthenticated ? <Navigate to="/" replace /> : <Navigate to="/login" replace />}
        />
      </Routes>
    </Router>
  );
}

export default App;
