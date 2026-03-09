const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const PROTO_PATH = path.join(__dirname, 'todo.proto');

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const todoProto = grpc.loadPackageDefinition(packageDefinition).todo;

const todos = [];

function create(call, callback) {
  const todo = {
    id: uuidv4(),
    title: call.request.title,
    completed: false,
  };
  todos.push(todo);
  callback(null, { todo });
}

function read(call, callback) {
  callback(null, { todos });
}

function update(call, callback) {
  const { id, title, completed } = call.request;
  const todoIndex = todos.findIndex((t) => t.id === id);
  if (todoIndex !== -1) {
    todos[todoIndex] = { id, title, completed };
    callback(null, { todo: todos[todoIndex] });
  } else {
    callback({
      code: grpc.status.NOT_FOUND,
      details: 'Todo not found',
    });
  }
}

function del(call, callback) {
  const { id } = call.request;
  const todoIndex = todos.findIndex((t) => t.id === id);
  if (todoIndex !== -1) {
    todos.splice(todoIndex, 1);
    callback(null, { success: true });
  } else {
    callback({
      code: grpc.status.NOT_FOUND,
      details: 'Todo not found',
    });
  }
}

function main() {
  const server = new grpc.Server();
  server.addService(todoProto.TodoService.service, {
    Create: create,
    Read: read,
    Update: update,
    Delete: del,
  });
  server.bindAsync('0.0.0.0:50051', grpc.ServerCredentials.createInsecure(), (err, port) => {
    if (err) {
      console.error(err);
      return;
    }
    console.log(`Server running at http://0.0.0.0:${port}`);
    server.start();
  });
}

main();
