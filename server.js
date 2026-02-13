const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const connectDB = require('./config/db');
const fileRoutes = require('./routes/fileRoutes');

dotenv.config();
connectDB();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Create uploads folder if it doesn't exist
const fs = require('fs');
if (!fs.existsSync('uploads')) {
    fs.mkdirSync('uploads');
}

// Serve static files from uploads folder
app.use('/uploads', express.static('uploads'));

// Routes
app.use('/api', fileRoutes);

// Home route
app.get('/', (req, res) => {
    res.send(`
        <h1>SYNTECXHUB File Upload API</h1>
        <p>CREATE IT THINK IS LOVE</p>
        <h2>Available Endpoints:</h2>
        <ul>
            <li><strong>POST /api/upload</strong> - Upload single file (use form-data with key 'file')</li>
            <li><strong>POST /api/upload-multiple</strong> - Upload multiple files (use form-data with key 'files')</li>
            <li><strong>GET /api/files</strong> - Get all files metadata</li>
            <li><strong>GET /api/file/:id</strong> - View/download file</li>
            <li><strong>DELETE /api/file/:id</strong> - Delete file</li>
        </ul>
        <h3>Test File Upload:</h3>
        <form action="/api/upload" method="post" enctype="multipart/form-data">
            <input type="file" name="file" accept="image/*" />
            <button type="submit">Upload Image</button>
        </form>
    `);
});

// Error handling middleware
app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: 'File too large. Max size is 5MB' });
        }
    }
    console.error(err);
    res.status(500).json({ error: err.message || 'Something went wrong!' });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Visit http://localhost:${PORT} to test the API`);
});