#!/usr/bin/env node

/**
 * StaticGuard CLI - Password hash generator
 * Usage: npx staticguard-hash [password] [salt]
 */

import { createHash } from 'crypto';
import { stdin, stdout } from 'process';
import { createInterface } from 'readline';

async function hashPassword(password, salt = 'staticguard-default') {
  const text = password + salt;
  const hash = createHash('sha256').update(text).digest('hex');
  return hash;
}

async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    // Interactive mode
    const rl = createInterface({
      input: stdin,
      output: stdout
    });

    rl.question('Enter password: ', (password) => {
      rl.question('Enter salt (press Enter for default): ', async (salt) => {
        const finalSalt = salt || 'staticguard-default';
        const hash = await hashPassword(password, finalSalt);

        console.log('\n--- StaticGuard Configuration ---');
        console.log(`Password: ${password}`);
        console.log(`Salt: ${finalSalt}`);
        console.log(`Hash: ${hash}`);
        console.log('\nAdd this to your StaticGuard.init():');
        console.log(`  passwordHash: '${hash}',`);
        console.log(`  salt: '${finalSalt}',`);

        rl.close();
      });
    });
  } else {
    // CLI mode
    const password = args[0];
    const salt = args[1] || 'staticguard-default';
    const hash = await hashPassword(password, salt);

    console.log('\n--- StaticGuard Configuration ---');
    console.log(`Password: ${password}`);
    console.log(`Salt: ${salt}`);
    console.log(`Hash: ${hash}`);
    console.log('\nAdd this to your StaticGuard.init():');
    console.log(`  passwordHash: '${hash}',`);
    console.log(`  salt: '${salt}',`);
  }
}

main();
