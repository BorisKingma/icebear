// Runs the browser proof and saves its pictures. Usage: node tools/shots.js <folder>
process.env.ICEBEAR_SHOTS = process.argv[2];
await import('../test/browser.test.js');
