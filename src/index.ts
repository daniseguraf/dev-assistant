import { startCLI } from './chat/cli.js';

startCLI().catch((error: Error) => {
  console.error('Error while starting the application:', error.message);
  process.exit(1);
});
