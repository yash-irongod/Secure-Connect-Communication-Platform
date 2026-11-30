const EventEmitter = require('events');

const appEvents = new EventEmitter();

appEvents.on('userRegistered', ({ username, email }) => {
  console.log(`[event] New user registered: ${username} (${email})`);
});

appEvents.on('noteCreated', ({ username, noteId }) => {
  console.log(`[event] Note created by ${username}: ${noteId}`);
});

appEvents.on('chatMessage', ({ username, room, message }) => {
  console.log(`[${room}] ${username}: ${message}`);
});

module.exports = appEvents;
