// Entry point: `npm start`
const config = require('./config');
const { createApp } = require('./app');
const { pool } = require('./db');

const app = createApp();
const server = app.listen(config.port, () => {
  console.log(`The VAT Consultant is running on http://localhost:${config.port} (${config.env})`);
});

function shutdown(signal) {
  console.log(`${signal} received, shutting down…`);
  server.close(() => pool.end().then(() => process.exit(0)));
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
