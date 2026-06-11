const bcrypt = require('bcryptjs');

const saltRounds = 10;

const users = [
  { email: 'admin@heg.com', password: 'Password123!' },
  { email: 'supervisor@heg.com', password: 'Password123!' },
  { email: 'tecnico1@heg.com', password: 'Password123!' }
];

async function hashPasswords() {
  for (const user of users) {
    const hash = await bcrypt.hash(user.password, saltRounds);
    console.log(`${user.email} => ${hash}`);
  }
}

hashPasswords();