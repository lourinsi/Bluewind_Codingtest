import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from 'axios';

const initialState = {
    classes: [],
    status: 'idle', // 'idle' | 'loading' | 'succeeded' | 'failed'
    error: null,
};

// Helper to get JWT token from localStorage
const getToken = () => {
    return localStorage.getItem('token');
};

// Async Thunk to fetch all classes
const fetchClasses = createAsyncThunk(
    'classes/fetchClasses', // Changed slice name
    async (_, { rejectWithValue }) => {
        try {
            const token = getToken();
            if (!token) {
                return rejectWithValue("No authentication token found.");
            }
            const response = await axios.get(
                'http://localhost:3000/api/classes',
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );
            return response.data; // Should be an array of class names
        } catch (error) {
            console.error("Error fetching classes:", error.response?.data || error.message);
            return rejectWithValue(error.response?.data?.message || error.message);
        }
    }
);

const classSlice = createSlice({
    name: "classes", // Changed slice name
    initialState,
    reducers: {
        // Add any synchronous reducers for classes here if needed
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchClasses.pending, (state) => {
                state.status = 'loading';
            })
            .addCase(fetchClasses.fulfilled, (state, action) => {
                state.status = 'succeeded';
                state.classes = action.payload;
            })
            .addCase(fetchClasses.rejected, (state, action) => {
                state.status = 'failed';
                state.error = action.payload || action.error.message;
                state.classes = [];
            });
    },
});

export { fetchClasses }; // Export the thunk
export default classSlice.reducer;
