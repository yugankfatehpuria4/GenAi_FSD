const mongoose = require('mongoose');
const config = require('./env');

async function connectToDB() {
    try {
        await mongoose.connect(config.mongoUri);
        console.log('Connected to MongoDB');
    } catch (error) {
        console.error('MongoDB connection error:', error.message);
        // Without a database the app cannot function — exit so the platform can restart it.
        process.exit(1);
    }
}

module.exports = connectToDB;
