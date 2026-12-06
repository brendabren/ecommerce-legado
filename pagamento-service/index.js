const { QUEUES, connectRabbit, publish } = require('../shared/config');

async function start() {
  const { channel } = await connectRabbit();

  channel.consume(QUEUES.PAGAMENTO, msg => {
    if (!msg) return;
    const compra = JSON.parse(msg.content.toString());

    if (Number(compra.valor) < 0) {
      console.log(`[Pagamento] Valor negativo na compra ${compra.compraId}. Enviando para a DLQ`);
      channel.nack(msg, false, false);
      return;
    }

    console.log(`[Pagamento] Pagamento aprovado da compra ${compra.compraId}`);

    publish(channel, QUEUES.EMAIL, {
      compraId: compra.compraId,
      para: compra.email,
      assunto: 'Pagamento aprovado',
      corpo: `O pagamento de R$ ${Number(compra.valor).toFixed(2)} foi aprovado.`
    });

    publish(channel, QUEUES.FISCAL, {
      compraId: compra.compraId,
      email: compra.email,
      valor: compra.valor
    });

    publish(channel, QUEUES.ESTOQUE, {
      compraId: compra.compraId,
      itens: compra.itens
    });

    publish(channel, QUEUES.ENTREGA, {
      compraId: compra.compraId,
      email: compra.email,
      endereco: compra.endereco
    });

    channel.ack(msg);
  });

  console.log('[Pagamento] Aguardando mensagens em fila.pagamento');
}

start();