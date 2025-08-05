import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from 'axios';

const initialState = {
    employees: [], // For the list view
    currentEmployeeDetails: null, // To hold details of the currently viewed employee
    status: 'idle', // 'idle' | 'loading' | 'succeeded' | 'failed'
    error: null,
    searchQuery: '', // To store the current search query globally
    pagination: {
        totalItems: 0,
        currentPage: 1,
        itemsPerPage: 10,
        totalPages: 1
    }
};

// Helper to get JWT token from localStorage
const getToken = () => {
    return localStorage.getItem('token');
};

// Async Thunk to fetch employees (for the list)
const fetchEmployees = createAsyncThunk(
    'employees/fetchEmployees',
    async (params = {}, { rejectWithValue }) => {
        try {
            const token = getToken();
            if (!token) {
                return rejectWithValue("No authentication token found.");
            }

            const pageToFetch = params.page || 1;
            const limitToFetch = params.limit || 10;
            const searchToFetch = params.search || '';

            const queryParams = new URLSearchParams();
            if (searchToFetch) queryParams.append('search', searchToFetch);
            queryParams.append('page', pageToFetch);
            queryParams.append('limit', limitToFetch);

            const response = await axios.get(
                `http://localhost:3000/api/employees?${queryParams.toString()}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );
            return response.data;
        } catch (error) {
            console.error("Error fetching employees:", error.response?.data || error.message);
            return rejectWithValue(error.response?.data?.message || error.message);
        }
    }
);

// Async Thunk to fetch a single employee by ID (for details page)
const fetchEmployeeById = createAsyncThunk(
    'employees/fetchEmployeeById',
    async (employeeId, { rejectWithValue }) => {
        try {
            const token = getToken();
            if (!token) {
                return rejectWithValue("No authentication token found.");
            }
            const response = await axios.get(
                `http://localhost:3000/api/employees/${employeeId}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );
            return response.data;
        } catch (error) {
            console.error(`Error fetching employee with ID ${employeeId}:`, error.response?.data || error.message);
            if (error.response && error.response.status === 404) {
                return rejectWithValue("Employee not found.");
            }
            return rejectWithValue(error.response?.data?.message || error.message);
        }
    }
);

// Async Thunk to add a new employee
const addNewEmployee = createAsyncThunk(
    'employees/addNewEmployee',
    async (employeeData, { rejectWithValue }) => {
        try {
            const token = getToken();
            if (!token) {
                return rejectWithValue("No authentication token found.");
            }
            const response = await axios.post(
                'http://localhost:3000/api/employees',
                employeeData,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );
            return response.data;
        } catch (error) {
            console.error("Error adding employee:", error.response?.data || error.message);
            return rejectWithValue(error.response?.data?.message || error.message);
        }
    }
);

// Async Thunk to update an employee
const updateEmployee = createAsyncThunk(
    'employees/updateEmployee',
    async ({ id, employeeData }, { rejectWithValue }) => {
        try {
            const token = getToken();
            if (!token) {
                return rejectWithValue("No authentication token found.");
            }
            const response = await axios.put(
                `http://localhost:3000/api/employees/${id}`,
                employeeData,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );
            return response.data;
        } catch (error) {
            console.error("Error updating employee:", error.response?.data || error.message);
            return rejectWithValue(error.response?.data?.message || error.message);
        }
    }
);

// Async Thunk to delete an employee (soft delete)
const deleteEmployee = createAsyncThunk(
    'employees/deleteEmployee',
    async (employeeId, { rejectWithValue }) => {
        try {
            const token = getToken();
            if (!token) {
                return rejectWithValue("No authentication token found.");
            }
            await axios.delete(
                `http://localhost:3000/api/employees/${employeeId}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );
            return employeeId;
        } catch (error) {
            console.error("Error deleting employee:", error.response?.data || error.message);
            return rejectWithValue(error.response?.data?.message || error.message);
        }
    }
);


const employeeSlice = createSlice({
    name: "employees",
    initialState,
    reducers: {
        resetEmployees: (state) => {
            state.employees = [];
            state.pagination.currentPage = 1;
            state.pagination.totalItems = 0;
            state.pagination.totalPages = 1;
            state.status = 'idle';
            state.error = null;
            state.searchQuery = '';
        },
        clearCurrentEmployee: (state) => {
            state.currentEmployeeDetails = null;
            state.status = 'idle';
            state.error = null;
        },
        setSearchQuery: (state, action) => {
            state.searchQuery = action.payload;
        },
    },
    extraReducers: (builder) => {
        builder
            // --- Fetch Employees (List) ---
            .addCase(fetchEmployees.pending, (state) => {
                state.status = 'loading';
                state.error = null;
            })
            .addCase(fetchEmployees.fulfilled, (state, action) => {
                state.status = 'succeeded';
                state.employees = action.payload.data;
                state.pagination = action.payload.pagination;
            })
            .addCase(fetchEmployees.rejected, (state, action) => {
                state.status = 'failed';
                state.error = action.payload || action.error.message;
                state.employees = [];
            })
            // --- Fetch Employee by ID (Details) ---
            .addCase(fetchEmployeeById.pending, (state) => {
                state.status = 'loading';
                state.error = null;
                state.currentEmployeeDetails = null;
            })
            .addCase(fetchEmployeeById.fulfilled, (state, action) => {
                state.status = 'succeeded';
                state.currentEmployeeDetails = action.payload;
            })
            .addCase(fetchEmployeeById.rejected, (state, action) => {
                state.status = 'failed';
                state.error = action.payload || action.error.message;
                state.currentEmployeeDetails = null;
            })
            // --- Add New Employee ---
            .addCase(addNewEmployee.pending, (state) => {
                state.status = 'loading';
                state.error = null;
            })
            .addCase(addNewEmployee.fulfilled, (state, action) => {
                state.status = 'succeeded';
            })
            .addCase(addNewEmployee.rejected, (state, action) => {
                state.status = 'failed';
                state.error = action.payload || action.error.message;
            })
            // --- Update Employee ---
            .addCase(updateEmployee.pending, (state) => {
                state.status = 'loading';
                state.error = null;
            })
            .addCase(updateEmployee.fulfilled, (state, action) => {
                state.status = 'succeeded';
                // NEW: If the updated employee is the one currently being viewed, update its details
                if (state.currentEmployeeDetails && state.currentEmployeeDetails.id === action.payload.id) {
                    state.currentEmployeeDetails = action.payload;
                }
            })
            .addCase(updateEmployee.rejected, (state, action) => {
                state.status = 'failed';
                state.error = action.payload || action.error.message;
            })
            // --- Delete Employee (Soft Delete) ---
            .addCase(deleteEmployee.pending, (state) => {
                state.status = 'loading';
                state.error = null;
            })
            .addCase(deleteEmployee.fulfilled, (state, action) => {
                state.status = 'succeeded';
            })
            .addCase(deleteEmployee.rejected, (state, action) => {
                state.status = 'failed';
                state.error = action.payload || action.error.message;
            });
    },
});

export const { resetEmployees, clearCurrentEmployee, setSearchQuery } = employeeSlice.actions;
export { fetchEmployees, fetchEmployeeById, addNewEmployee, updateEmployee, deleteEmployee };

export default employeeSlice.reducer;
