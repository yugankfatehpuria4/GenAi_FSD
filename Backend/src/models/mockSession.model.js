const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
    question: { type: String, required: true },
    category: { type: String, enum: ['technical', 'behavioral'], required: true },
    idealPoints: [{ type: String }],
}, { _id: false });

const answerSchema = new mongoose.Schema({
    questionIndex: { type: Number, required: true },
    transcript: { type: String, default: '' },
    score: { type: Number, min: 0, max: 100 },
    strengths: [{ type: String }],
    improvements: [{ type: String }],
    followUp: { type: String },
    modelAnswer: { type: String },
}, { _id: false, timestamps: true });

const mockSessionSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    role: { type: String, required: true },
    jobDescription: { type: String, default: '' },
    questions: [questionSchema],
    answers: [answerSchema],
    status: { type: String, enum: ['in_progress', 'completed'], default: 'in_progress' },
    overallScore: { type: Number, min: 0, max: 100 },
    summary: { type: String },
    keyStrengths: [{ type: String }],
    keyImprovements: [{ type: String }],
}, {
    timestamps: true,
});

const mockSessionModel = mongoose.model('MockSession', mockSessionSchema);
module.exports = mockSessionModel;
