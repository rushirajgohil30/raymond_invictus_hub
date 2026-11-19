// Startup file for cPanel "Setup Node.js App" (Phusion Passenger).
// Passenger sets PORT; Next.js will listen on it.
const { createServer } = require("http");
const next = require("next");

const port = process.env.PORT || 3000;
const app = next({ dev: false });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  createServer((req, res) => handle(req, res)).listen(port, () => {
    console.log(`Raymond Invictus running on port ${port}`);
  });
});
