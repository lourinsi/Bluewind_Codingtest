import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from 'axios';

const initialState = {
    divisions: [],
    status: 'idle', // 'idle' | 'loading' | 'succeeded' | 'failed'
    error: null,
};

// Helper to get JWT token from localStorage
const getToken = () => {
    return localStorage.getItem('token');
};

// Async Thunk to fetch all divisions
const fetchDivisions = createAsyncThunk(
    'divisions/fetchDivisions', // Changed slice name
    async (_, { rejectWithValue }) => {
        try {
            const token = getToken();
            if (!token) {
                return rejectWithValue("No authentication token found.");
            }
            const response = await axios.get(
                'http://localhost:3000/api/divisions',
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );
            return response.data; // Should be an array of division names
        } catch (error) {
            console.error("Error fetching divisions:", error.response?.data || error.message);
            return rejectWithValue(error.response?.data?.message || error.message);
        }
    }
);

const divisionSlice = createSlice({
    name: "divisions", // Changed slice name
    initialState,
    reducers: {
        // Add any synchronous reducers for divisions here if needed
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchDivisions.pending, (state) => {
                state.status = 'loading';
            })
            .addCase(fetchDivisions.fulfilled, (state, action) => {
                state.status = 'succeeded';
                state.divisions = action.payload;
            })
            .addCase(fetchDivisions.rejected, (state, action) => {
                state.status = 'failed';
                state.error = action.payload || action.error.message;
                state.divisions = [];
            });
    },
});

export { fetchDivisions }; // Export the thunk
export default divisionSlice.reducer;
