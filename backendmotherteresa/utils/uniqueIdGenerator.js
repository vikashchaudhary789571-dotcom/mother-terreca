const Counter = require('../models/Counter');
const mongoose = require('mongoose');

/**
 * Increment alphabet part: AAA -> AAB -> AAC ... AAZ -> ABA -> ... ZZZ -> AAA (wrap)
 */
const incrementAlphabet = (alphabets) => {
    const chars = alphabets.split('');
    for (let i = 2; i >= 0; i--) {
        if (chars[i] === 'Z') {
            chars[i] = 'A';
            if (i === 0) return 'AAA'; // wrap around
        } else {
            chars[i] = String.fromCharCode(chars[i].charCodeAt(0) + 1);
            break;
        }
    }
    return chars.join('');
};

// Model name mapping for seeding counters from existing data
const counterModelMap = {
    'provider_uniqueID': 'User',
    'appuser_uniqueID': 'AppUser'
};

/**
 * Generate unique ID
 * Uses atomic MongoDB operation (findOneAndUpdate) for thread safety
 * 
 * @param {string} counterName - Counter identifier (e.g., 'appuser_uniqueID', 'provider_uniqueID')
 * @param {number} digits - Number of digits (default 4)
 * @returns {string} Unique ID like AAA0001, AAA0002, etc.
 */
const generateUniqueID = async (counterName, digits = 4) => {
    const maxNumber = Math.pow(10, digits) - 1;
    try {
        // Seed counter from existing data on first use
        const existing = await Counter.findById(counterName);
        if (!existing) {
            const modelName = counterModelMap[counterName];
            let seedSeq = 0;
            let seedAlpha = 'AAA';
            if (modelName) {
                const Model = mongoose.model(modelName);
                // Match both AAA000001 (new no-dash) and AAA-0001/AAA-000001 (old with-dash) formats
                const lastDoc = await Model.findOne({
                    uniqueID: { $regex: /^[A-Z]{3}-?\d+$/ }
                }).sort({ uniqueID: -1 }).select('uniqueID');
                if (lastDoc && lastDoc.uniqueID) {
                    const code = lastDoc.uniqueID.replace('-', '');
                    seedAlpha = code.substring(0, 3);
                    seedSeq = parseInt(code.substring(3)) || 0;
                }
            }
            await Counter.findOneAndUpdate(
                { _id: counterName },
                { $setOnInsert: { alphabets: seedAlpha, seq: seedSeq } },
                { upsert: true }
            );
        }

        // Atomically increment the counter
        const counter = await Counter.findOneAndUpdate(
            { _id: counterName },
            { $inc: { seq: 1 } },
            { new: true }
        );

        let alphabets = counter.alphabets;
        let number = counter.seq;

        // If number exceeds max for digit count, increment alphabets and reset
        if (number > maxNumber) {
            const newAlphabets = incrementAlphabet(alphabets);
            await Counter.findOneAndUpdate(
                { _id: counterName },
                { alphabets: newAlphabets, seq: 1 },
                { new: true }
            );
            alphabets = newAlphabets;
            number = 1;
        }

        const formattedNumber = number.toString().padStart(digits, '0');
        return `${alphabets}${formattedNumber}`;
    } catch (error) {
        console.error(`Error generating unique ID for ${counterName}:`, error);
        const randomAlphabets = String.fromCharCode(65 + Math.floor(Math.random() * 26)) +
                                String.fromCharCode(65 + Math.floor(Math.random() * 26)) +
                                String.fromCharCode(65 + Math.floor(Math.random() * 26));
        const randomNumber = Math.floor(Math.pow(10, digits - 1) + Math.random() * (Math.pow(10, digits) - Math.pow(10, digits - 1)));
        return `${randomAlphabets}${randomNumber}`;
    }
};

module.exports = { generateUniqueID };
