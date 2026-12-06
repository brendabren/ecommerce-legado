const { ObjectId } = require('mongodb');
const { QUEUES, connectRabbit, connectMongo, publish } = require('../shared/config');

async function start() {
  const { channel } = await connectRabbit();
  const { db } = await connectMongo();
  const compras = db.collection('compras');

  const stream = compras.watch([{ $match: { operationType: 'insert' } }]);

  stream.on('change', change => {
    const compra = change.fullDocument;
    const compraId = compra._id.toString();
    console.log(`[Gerenciador] Nova compra detectada: ${compraId}`);

    publish(channel, QUEUES.EMAIL, {
      compraId,
      para: compra.email,
      assunto: 'Confirmação da compra',
      corpo: `Recebemos sua compra no valor de R$ ${Number(compra.valor).toFixed(2)}.`
    });

    publish(channel, QUEUES.PAGAMENTO, {
      compraId,
      email: compra.email,
      valor: compra.valor,
      itens: compra.itens,
      endereco: compra.endereco
    });
  });

  channel.consume(QUEUES.PAGAMENTO_DLQ, async msg => {
    if (!msg) return;
    const compra = JSON.parse(msg.content.toString());

    await compras.updateOne(
      { _id: new ObjectId(compra.compraId) },
      { $set: { status: 'PAGAMENTO_RECUSADO' } }
    );
    console.log(`[Gerenciador] Compra ${compra.compraId} atualizada: PAGAMENTO_RECUSADO`);

    publish(channel, QUEUES.EMAIL, {
      compraId: compra.compraId,
      para: compra.email,
      assunto: 'Pagamento recusado',
      corpo: 'Não foi possível processar o pagamento da sua compra.'
    });

    channel.ack(msg);
  });

  channel.consume(QUEUES.COMPRA_CONCLUIDA, async msg => {
    if (!msg) return;
    const compra = JSON.parse(msg.content.toString());

    await compras.updateOne(
      { _id: new ObjectId(compra.compraId) },
      { $set: { status: 'CONCLUIDA' } }
    );
    console.log(`[Gerenciador] Compra ${compra.compraId} atualizada: CONCLUIDA`);

    channel.ack(msg);
  });

  console.log('[Gerenciador] Aguardando eventos do MongoDB e das filas');
}

start();