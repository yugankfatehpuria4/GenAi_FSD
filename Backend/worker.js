// Standalone BullMQ worker process.
//
// Run alongside the API with:   npm run worker
// This is a SEPARATE process from the API, which is the whole point: the blocking
// Tectonic/LaTeX compile happens here, so the API's event loop never stalls.

require('dotenv').config();
const config = require('./src/config/env');

if (!config.redisUrl) {
    console.error('[worker] REDIS_URL is not set. The worker has nothing to connect to.');
    console.error('[worker] Set REDIS_URL, or run without a worker — the API will compile PDFs inline.');
    process.exit(1);
}

const { Worker } = require('bullmq');
const { QUEUE_NAME, buildConnection } = require('./src/services/pdf.queue');
const { generateResumePdf } = require('./src/services/ai.service');

const worker = new Worker(
    QUEUE_NAME,
    async (job) => {
        const { resume, selfDescription, jobDescription } = job.data;

        await job.updateProgress(20); // AI is rewriting the resume
        const pdfBuffer = await generateResumePdf({ resume, selfDescription, jobDescription });
        await job.updateProgress(100);

        // Job results travel through Redis as JSON, so the buffer is base64-encoded.
        return { pdfBase64: pdfBuffer.toString('base64') };
    },
    {
        connection: buildConnection(),
        concurrency: parseInt(process.env.WORKER_CONCURRENCY, 10) || 2,
    }
);

worker.on('completed', (job) => console.log(`[worker] Job ${job.id} completed`));
worker.on('failed', (job, err) => console.error(`[worker] Job ${job?.id} failed:`, err.message));

console.log(`[worker] Listening on queue "${QUEUE_NAME}"`);

const shutdown = async () => {
    console.log('[worker] Shutting down...');
    await worker.close();
    process.exit(0);
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
