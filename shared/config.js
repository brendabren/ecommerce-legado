const amqp = require('amqplib');
const { MongoClient } = require('mongodb');

const RABBIT_URL = 'amqp://guest:guest@localhost:5672';
const MONGO_URL = 'mongodb://localhost:27017/?directConnection=true';
const DB_NAME = 'ecommerce';

const QUEUES = {
  PAGAMENTO: 'fila.pagamento',
  PAGAMENTO_DLQ: 'fila.pagamento.dlq',
  ESTOQUE: 'fila.estoque',
  ENTREGA: 'fila.entrega',
  FISCAL: 'fila.fiscal',
  EMAIL: 'fila.email',
  COMPRA_CONCLUIDA: 'fila.compra.concluida'
};

async function connectRabbit() {
  const connection = await amqp.connect(RABBIT_URL);
  const channel = await connection.createChannel();

  await channel.assertQueue(QUEUES.PAGAMENTO_DLQ, { durable: true });
  await channel.assertQueue(QUEUES.PAGAMENTO, {
    durable: true,
    arguments: {
      'x-dead-letter-exchange': '',
      'x-dead-letter-routing-key': QUEUES.PAGAMENTO_DLQ
    }
  });

  for (const q of [
    QUEUES.ESTOQUE,
    QUEUES.ENTREGA,
    QUEUES.FISCAL,
    QUEUES.EMAIL,
    QUEUES.COMPRA_CONCLUIDA
  ]) {
    await channel.assertQueue(q, { durable: true });
  }

  return { connection, channel };
}

async function connectMongo() {
  const client = new MongoClient(MONGO_URL);
  await client.connect();
  return { client, db: client.db(DB_NAME) };
}

function publish(channel, queue, payload) {
  channel.sendToQueue(queue, Buffer.from(JSON.stringify(payload)), {
    persistent: true
  });
}

module.exports = { QUEUES, connectRabbit, connectMongo, publish };