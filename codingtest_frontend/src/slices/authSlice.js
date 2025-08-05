import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from 'axios';

const initialState = {
    token: null,
    isAuthenticated: false,
    status: 'idle', // 'idle' | 'loading' | 'succeeded' | 'failed'
    error: null
};

// This thunk will now handle the real login request to your backend
export const loginUser = createAsyncThunk(
    'auth/loginUser',
    async ({ username, password }, { rejectWithValue }) => {
        try {
            // Make the actual API call to your backend login endpoint
            const response = await axios.post('http://localhost:3000/api/login', { email: username, password });
            const accessToken = response.data.accessToken;

            localStorage.setItem('token', accessToken); // Store real token in local storage
            return accessToken;

        } catch (error) {
            // Handle API errors from the backend
            if (error.response && error.response.data.message) { // Backend sends 'message' for errors
                return rejectWithValue(error.response.data.message);
            }
            return rejectWithValue(error.message);
        }
    }
);

const authSlice = createSlice({
    name: "auth",
    initialState,
    reducers: {
        // This reducer checks for a token in localStorage when the app loads
        checkAuth: (state) => {
            const token = localStorage.getItem('token');
            if (token) {
                state.token = token;
                state.isAuthenticated = true;
            } else {
                state.token = null;
                state.isAuthenticated = false;
            }
        },
        // This reducer handles user logout
        logout: (state) => {
            localStorage.removeItem('token');
            state.token = null; 
            state.isAuthenticated = false;
            state.status = 'idle';
            state.error = null;
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(loginUser.pending, (state) => {
                state.status = 'loading';
                state.error = null;
            })
            .addCase(loginUser.fulfilled, (state, action) => {
                state.status = 'succeeded';
                state.token = action.payload;
                state.isAuthenticated = true;
                state.error = null;
            })
            .addCase(loginUser.rejected, (state, action) => {
                state.status = 'failed';
                state.error = action.payload; // Error message from rejectWithValue
                state.token = null;
                state.isAuthenticated = false;
            });
    },
});

export const { checkAuth, logout } = authSlice.actions;
export default authSlice.reducer;
