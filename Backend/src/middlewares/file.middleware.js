const multer = require('multer');

const upload = multer({
    storage: multer.memoryStorage(), // Store files in memory
    limits: {
        fileSize: 5 * 1024 * 1024, // Limit file size to 5MB
    },
    fileFilter: (req, file, cb) => {
        // The resume parser only understands PDF; reject anything else early with a clear error.
        if (file.mimetype === 'application/pdf') {
            return cb(null, true);
        }
        const err = new Error('Only PDF files are supported for the resume upload.');
        err.statusCode = 400;
        cb(err);
    },
});

module.exports = upload;
