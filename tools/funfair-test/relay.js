// node relay.js [port] : a small message relay on this machine, for the tests that need one. Needs `npm i aedes ws` somewhere NODE_PATH can see.
const port = +process.argv[2] || 9001, http = require('http').createServer(), { WebSocketServer, createWebSocketStream } = require('ws');
(async () => { const { Aedes } = require('aedes'), a = Aedes.createBroker ? await Aedes.createBroker() : new Aedes(); new WebSocketServer({ server: http }).on('connection', (ws, q) => a.handle(createWebSocketStream(ws), q)); http.listen(port, () => console.log('relay on ' + port)); })();
