// Usage:  npm run coord-login                 -> logins for ALL coordinators (test password)
//         npm run coord-login -- bit Pass123  -> login for one branch with your own password
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');
const Coordinator = require('../src/models/Coordinator');

const [, , branchArg, passArg] = process.argv;

(async () => {
  try {
    if (process.env.NODE_ENV === 'production' && !passArg) throw new Error('Give an explicit password in production');
    await connectDB();
    const filter = branchArg ? { branchCode: branchArg.toLowerCase() } : {};
    const list = await Coordinator.find(filter);
    if (!list.length) throw new Error('No matching coordinator found');

    const password = passArg || 'Test@1234'; // default is for local test data only
    if (password.length < 8 || password.length > 72) throw new Error('Password must be 8 to 72 characters');
    const passwordHash = await bcrypt.hash(password, 10);

    for (const c of list) {
      let u = await User.findOne({ role: 'coordinator', coordinatorRef: c._id }).select('+passwordHash');
      if (u) {
        u.passwordHash = passwordHash;
        u.isActive = true;
        await u.save();
      } else {
        await User.create({
          role: 'coordinator', name: c.name, email: c.email, branchCode: c.branchCode,
          coordinatorRef: c._id, passwordHash,
        });
      }
      console.log('Coordinator login ready:', c.email, '(' + c.branchCode + ')');
    }
  } catch (err) {
    console.error('Failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
