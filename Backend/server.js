require('dotenv').config();
const config = require('./src/config/env');
const app = require('./src/app');
const connectToDB = require('./src/config/database');

connectToDB();
app.listen(config.port, () => {
  console.log(`Server is running on port ${config.port} [${config.nodeEnv}]`);
});
