const express = require('express');
const router = express.Router();
const upload = require('../middleware/uploadMiddleware');
const File = require('../models/FileModel');
const path = require('path');

// @route   POST /api/upload
// @desc    Upload single file
router.post('/upload', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        // Create file metadata in MongoDB
        const fileData = new File({
            filename: req.file.filename,
            originalName: req.file.originalname,
            path: req.file.path,
            size: req.file.size,
            mimetype: req.file.mimetype
        });

        await fileData.save();

        // Generate URL for the file
        const fileUrl = `${req.protocol}://${req.get('host')}/api/file/${fileData._id}`;

        res.status(201).json({
            success: true,
            message: 'File uploaded successfully',
            file: {
                id: fileData._id,
                filename: fileData.filename,
                originalName: fileData.originalName,
                size: fileData.size,
                url: fileUrl,
                uploadDate: fileData.uploadDate
            }
        });

    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ error: 'Error uploading file' });
    }
});

// @route   POST /api/upload-multiple
// @desc    Upload multiple files
router.post('/upload-multiple', upload.array('files', 5), async (req, res) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ error: 'No files uploaded' });
        }

        const uploadedFiles = [];

        for (const file of req.files) {
            const fileData = new File({
                filename: file.filename,
                originalName: file.originalname,
                path: file.path,
                size: file.size,
                mimetype: file.mimetype
            });

            await fileData.save();

            uploadedFiles.push({
                id: fileData._id,
                filename: fileData.filename,
                originalName: fileData.originalName,
                url: `${req.protocol}://${req.get('host')}/api/file/${fileData._id}`
            });
        }

        res.status(201).json({
            success: true,
            message: `${uploadedFiles.length} files uploaded successfully`,
            files: uploadedFiles
        });

    } catch (error) {
        console.error('Multiple upload error:', error);
        res.status(500).json({ error: 'Error uploading files' });
    }
});

// @route   GET /api/file/:id
// @desc    Get file by ID
router.get('/file/:id', async (req, res) => {
    try {
        const file = await File.findById(req.params.id);
        
        if (!file) {
            return res.status(404).json({ error: 'File not found' });
        }

        // Serve the file
        res.sendFile(path.resolve(file.path));

    } catch (error) {
        console.error('File retrieval error:', error);
        res.status(500).json({ error: 'Error retrieving file' });
    }
});

// @route   GET /api/files
// @desc    Get all files metadata
router.get('/files', async (req, res) => {
    try {
        const files = await File.find().sort({ uploadDate: -1 });
        
        const filesWithUrls = files.map(file => ({
            id: file._id,
            filename: file.filename,
            originalName: file.originalName,
            size: file.size,
            mimetype: file.mimetype,
            url: `${req.protocol}://${req.get('host')}/api/file/${file._id}`,
            uploadDate: file.uploadDate
        }));

        res.json({
            success: true,
            count: files.length,
            files: filesWithUrls
        });

    } catch (error) {
        console.error('Get files error:', error);
        res.status(500).json({ error: 'Error fetching files' });
    }
});

// @route   DELETE /api/file/:id
// @desc    Delete file
router.delete('/file/:id', async (req, res) => {
    try {
        const file = await File.findById(req.params.id);
        
        if (!file) {
            return res.status(404).json({ error: 'File not found' });
        }

        // Delete file from filesystem
        const fs = require('fs');
        fs.unlinkSync(file.path);

        // Delete from database
        await file.deleteOne();

        res.json({
            success: true,
            message: 'File deleted successfully'
        });

    } catch (error) {
        console.error('Delete error:', error);
        res.status(500).json({ error: 'Error deleting file' });
    }
});

module.exports = router;