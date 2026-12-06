const { QUEUES, connectRabbit, publish } = require('../shared/config');

async function start() {
  const { channel } = await connectRabbit();

  channel.consume(QUEUES.FISCAL, msg => {
    if (!msg) return;
    const compra = JSON.parse(msg.content.toString());

    const numeroNota = `NF-${Date.now()}`;
    console.log(`[Fiscal] Nota ${numeroNota} gerada para a compra ${compra.compraId}`);

    publish(channel, QUEUES.EMAIL, {
      compraId: compra.compraId,
      para: compra.email,
      assunto: 'Nota fiscal da sua compra',
      corpo: `Nota fiscal ${numeroNota}. Valor total: R$ ${Number(compra.valor).toFixed(2)}.`
    });

    channel.ack(msg);
  });

  console.log('[Fiscal] Aguardando mensagens em fila.fiscal');
}

start();