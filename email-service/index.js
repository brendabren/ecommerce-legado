const { QUEUES, connectRabbit } = require('../shared/config');

async function start() {
  const { channel } = await connectRabbit();

  channel.consume(QUEUES.EMAIL, msg => {
    if (!msg) return;
    const email = JSON.parse(msg.content.toString());

    console.log('----------------------------------------');
    console.log(`[Email] Compra: ${email.compraId}`);
    console.log(`[Email] Para: ${email.para}`);
    console.log(`[Email] Assunto: ${email.assunto}`);
    console.log(`[Email] Corpo: ${email.corpo}`);

    channel.ack(msg);
  });

  console.log('[Email] Aguardando mensagens em fila.email');
}

start();