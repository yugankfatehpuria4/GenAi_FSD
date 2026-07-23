const mongoose = require('mongoose');
const blacklistTokenSchema = new mongoose.Schema({
    token: {
        type: String,
        required: [true, 'Token is required'],
        // Indexed for fast lookups on every authenticated request.
        // TTL: Mongo auto-deletes the document 24h after creation, matching JWT expiry,
        // so the collection never grows unbounded.
        index: { expires: '1d' },
    },
}, {
    timestamps: true,
});
const tokenBlacklistModel = mongoose.model('blacklistToken', blacklistTokenSchema);
module.exports = tokenBlacklistModel;
