#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { doctor, sampleInput } from '../src/index.js';
const [cmd, arg] = process.argv.slice(2);
if (cmd === 'demo' || !cmd) {
  console.log(JSON.stringify(doctor(sampleInput), null, 2));
} else if (cmd === 'doctor') {
  const input = arg ? JSON.parse(readFileSync(arg, 'utf8')) : sampleInput;
  const report = doctor(input);
  console.log(JSON.stringify(report, null, 2));
  process.exitCode = report.ok ? 0 : 1;
} else {
  console.error('Usage: medialab [demo|doctor <sample.json>]');
  process.exitCode = 2;
}
