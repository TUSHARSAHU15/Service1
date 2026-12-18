/* Vercel serverless entry: one function serves the whole Express app */
const { app } = require('../server');
const db = require('../src/db');

module.exports = async function handler(req, res) {
  await db.initDb();
  return app(req, res);
};
