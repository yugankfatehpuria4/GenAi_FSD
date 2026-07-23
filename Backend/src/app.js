const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const config = require('./config/env');
const authRouter = require('./routes/auth.routes');
const interviewRouter = require('./routes/interview.routes');
const mockRouter = require('./routes/mock.routes');
const { notFound, errorHandler } = require('./middlewares/error.middleware');

const app = express();

// Behind a proxy (Render/Railway) so secure cookies and rate-limit IPs work correctly.
app.set('trust proxy', 1);

app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(cors({
    origin: config.clientOrigins,
    credentials: true,
}));

app.get('/.well-known/appspecific/com.chrome.devtools.json', (req, res) => {
    res.status(204).end();
});

app.get('/', (req, res) => {
    res.json({ message: 'GenAi_FSD API is running' });
});

app.use('/api/auth', authRouter);
app.use('/api/interview', interviewRouter);
app.use('/api/mock', mockRouter);

// 404 + central error handler must come last.
app.use(notFound);
app.use(errorHandler);

module.exports = app;
