const mongoose = require('mongoose');

const technicalQuestionsSchema = new mongoose.Schema({
    question: {
        type: String,
        required: [true, 'Question is required'],
    },
    intention: {
        type: String,
        required: [true, 'Intention is required'],
    },
    answer: {
        type: String,
        required: [true, 'Answer is required'],
    }
},{
    _id: false // Prevents Mongoose from creating an _id field for subdocuments
});

const behavioralQuestionsSchema = new mongoose.Schema({
    question: {
        type: String,
        required: [true, 'Question is required'],
    },
    intention: {
        type: String,
        required: [true, 'Intention is required'],
    },
    answer: {
        type: String,
        required: [true, 'Answer is required'],
    }
},{
    _id: false // Prevents Mongoose from creating an _id field for subdocuments
})

const skillGapsSchema = new mongoose.Schema({
    skill: {
        type: String,
        required: [true, 'Skill is required'],
    },
    severity: {
        type: String,
        enum: ['low', 'medium', 'high'],
        required: [true, 'Severity is required'],
    }
},{
    _id: false // Prevents Mongoose from creating an _id field for subdocuments
})

const preparationPlanSchema = new mongoose.Schema({
    day: {
        type: Number,
        required: [true, 'Day is required'],
    },
    focus: {
        type: String,
        required: [true, 'Focus is required'],
    },
    tasks: [{
        type: String,
        required: [true, 'Tasks are required'],
    }]
})

const interviewReportSchema = new mongoose.Schema({
    jobDescription: {
        type: String,
        required: [true, 'Job description is required'],
    },
    resume : {
        type: String,
        required: [true, 'Resume is required'],
    },
    selfDescription: {
        type: String,
        required: [true, 'Self description is required'],
    },
    matchScore: {
        type: Number,
        min: [0, 'Match score must be at least 0'],
        max: [100, 'Match score cannot exceed 100'],
        required: [true, 'Match score is required'],
    },
    technicalQuestions: [technicalQuestionsSchema],
    behavioralQuestions: [behavioralQuestionsSchema],
    skillGaps: [skillGapsSchema],
    preparationPlan: [preparationPlanSchema],
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'users',
    },
    title: {
        type: String,
        required: [true, 'Title is required'],
    }
}, {
    timestamps: true,
});

const interviewReportModel = mongoose.model('InterviewReport', interviewReportSchema);
module.exports = interviewReportModel;