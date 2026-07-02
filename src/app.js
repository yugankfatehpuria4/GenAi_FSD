const express = require('express');
const cookieParser = require('cookie-parser');
const authRouter = require('./routes/auth.routes');

const app = express();

app.use(express.json());
app.use(cookieParser());

app.get('/.well-known/appspecific/com.chrome.devtools.json', (req, res) => {
  res.status(204).end();
});

app.get('/', (req, res) => {
  res.json({ message: 'GenAi_FSD API is running' });
});

app.use('/api/auth', authRouter);
app.use('/', authRouter);

module.exports = app;
