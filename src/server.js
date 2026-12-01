require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const { ensureSlots } = require('./utils/slotGenerator');

const PORT = process.env.PORT || 3000;
const logSlotError = (e) => console.error('Slot generation failed:', e.message);

(async () => {
  try {
    await connectDB();
    await ensureSlots().catch(logSlotError);
    setInterval(() => ensureSlots().catch(logSlotError), 6 * 60 * 60 * 1000).unref();
    app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
  } catch (err) {
    console.error('Startup failed:', err.message);
    process.exit(1);
  }
})();
