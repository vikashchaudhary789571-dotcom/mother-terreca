const mongoose = require('mongoose');

const counterSchema = new mongoose.Schema({
    _id: { type: String, required: true }, // e.g., 'appuser_uniqueID', 'provider_uniqueID'
    alphabets: { type: String, default: 'AAA' },
    seq: { type: Number, default: 0 }
});

module.exports = mongoose.model('Counter', counterSchema);
