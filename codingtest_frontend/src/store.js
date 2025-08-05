import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import employeeReducer from './slices/employeeSlice';
import divisionReducer from './slices/divisionSlice'; // Import new division reducer
import classReducer from './slices/classSlice';     // Import new class reducer

export const store = configureStore({
    reducer: {
        auth: authReducer,
        employees: employeeReducer,
        divisions: divisionReducer, // Add the divisions reducer here
        classes: classReducer,     // Add the classes reducer here
    }
});
