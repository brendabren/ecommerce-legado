const { QUEUES, connectRabbit, publish } = require('../shared/config');

async function start() {
  const { channel } = await connectRabbit();

  channel.consume(QUEUES.ENTREGA, msg => {
    if (!msg) return;
    const compra = JSON.parse(msg.content.toString());

    const codigoRastreio = `BR${Date.now()}`;
    const prazoDias = 5;
    const endereco = compra.endereco || {};

    console.log(`[Entrega] Produtos da compra ${compra.compraId} disponibilizados. Rastreio: ${codigoRastreio}`);

    publish(channel, QUEUES.EMAIL, {
      compraId: compra.compraId,
      para: compra.email,
      assunto: 'Dados da entrega',
      corpo: `Código de rastreio: ${codigoRastreio}. Prazo: ${prazoDias} dias úteis. Destino: ${endereco.logradouro || ''}, ${endereco.bairro || ''}, ${endereco.cidade || ''}-${endereco.uf || ''}.`
    });

    channel.ack(msg);
  });

  console.log('[Entrega] Aguardando mensagens em fila.entrega');
}

start();