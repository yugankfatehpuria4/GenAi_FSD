const config = require('../config/env');

// ─────────────────────────────────────────────────────────────────────────────
// Resume-PDF job queue.
//
// WHY THIS EXISTS
// Compiling LaTeX with Tectonic uses execSync, which blocks the Node event loop
// for the whole compile (seconds). In a single-threaded runtime that freezes
// EVERY other request. Moving the work onto a BullMQ worker keeps the API
// process responsive under concurrent load.
//
// GRACEFUL DEGRADATION
// Redis is optional. If REDIS_URL is not set (local dev, or a free host with no
// Redis add-on) the queue is disabled and callers fall back to an inline compile,
// so the app still works everywhere — just without the concurrency benefit.
// ─────────────────────────────────────────────────────────────────────────────

const QUEUE_NAME = 'resume-pdf';

let queue = null;
let queueEvents = null;
let enabled = false;

if (config.redisUrl) {
    try {
        const { Queue, QueueEvents } = require('bullmq');
        const connection = buildConnection();
        queue = new Queue(QUEUE_NAME, { connection });
        queueEvents = new QueueEvents(QUEUE_NAME, { connection: buildConnection() });
        enabled = true;
        console.log('[queue] Resume PDF queue enabled (Redis connected)');
    } catch (err) {
        console.warn('[queue] Failed to initialise BullMQ, falling back to inline compile:', err.message);
        enabled = false;
    }
} else if (config.nodeEnv !== 'test') {
    console.log('[queue] REDIS_URL not set — resume PDFs will compile inline');
}

// BullMQ requires maxRetriesPerRequest: null on the ioredis connection.
function buildConnection() {
    const IORedis = require('ioredis');
    return new IORedis(config.redisUrl, { maxRetriesPerRequest: null });
}

/**
 * Enqueue a resume-PDF compile job.
 * @returns {Promise<{ jobId: string }>}
 */
async function enqueueResumePdf(payload) {
    if (!enabled) throw new Error('Queue is not enabled');
    const job = await queue.add('compile', payload, {
        attempts: 2,
        backoff: { type: 'exponential', delay: 2000 },
        removeOnComplete: { age: 3600, count: 100 },
        removeOnFail: { age: 86400 },
    });
    return { jobId: job.id };
}

/**
 * Look up a job's current state, and its PDF (base64) once completed.
 */
async function getResumePdfJob(jobId) {
    if (!enabled) throw new Error('Queue is not enabled');
    const job = await queue.getJob(jobId);
    if (!job) return null;

    const state = await job.getState();
    return {
        jobId: job.id,
        state, // waiting | active | completed | failed | delayed
        progress: job.progress || 0,
        failedReason: job.failedReason,
        // Carried from the enqueue payload so callers can verify ownership.
        userId: job.data?.userId,
        // returnvalue holds { pdfBase64 } once the worker finishes.
        result: state === 'completed' ? job.returnvalue : null,
    };
}

async function closeQueue() {
    if (queue) await queue.close();
    if (queueEvents) await queueEvents.close();
}

module.exports = {
    QUEUE_NAME,
    isQueueEnabled: () => enabled,
    enqueueResumePdf,
    getResumePdfJob,
    closeQueue,
    buildConnection,
};
