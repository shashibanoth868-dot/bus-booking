const app = require('./app');
const db = require('./data/db');

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`BUS360 API running on http://localhost:${PORT} (database: ${db.kind}, demo seed data)`);
});
