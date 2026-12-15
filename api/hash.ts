// Makes the value for STAFF_HASH: npx tsx api/hash.ts "a long passcode"
import { hashPasscode } from './src/auth';

const passcode = process.argv[2] ?? '';
if (passcode.length < 10) {
  console.error('Please give a passcode of at least 10 characters.');
  process.exit(1);
}
console.log(await hashPasscode(passcode));
