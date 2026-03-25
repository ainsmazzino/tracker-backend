const pool = require('./pool');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

async function seed() {
  try {
    // Run schema
    const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await pool.query(schema);
    console.log('Schema created successfully');

    // Hash passwords and insert hardcoded users
    const salt = await bcrypt.genSalt(10);
    const users = [
      { username: 'admin', password: await bcrypt.hash('726962', salt), role: 'admin' },
      { username: 'manager', password: await bcrypt.hash('manager123', salt), role: 'manager' },
      { username: 'user', password: await bcrypt.hash('user123', salt), role: 'user' }
    ];

    for (const u of users) {
      await pool.query(
        `INSERT INTO users (username, password, role)
         VALUES ($1, $2, $3)
         ON CONFLICT (username) DO UPDATE SET password = $2, role = $3`,
        [u.username, u.password, u.role]
      );
    }
    console.log('Users seeded successfully');
    console.log('\nLogin Credentials:');
    console.log('  Admin   -> username: admin,   password: 726962');
    console.log('  Manager -> username: manager, password: manager123');
    console.log('  User    -> username: user,    password: user123');

    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
}

seed();