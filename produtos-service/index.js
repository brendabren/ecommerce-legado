const express = require('express');
const path = require('path');
const { QUEUES, connectRabbit, publish } = require('../shared/config');

const produtos = require(path.join(__dirname, '..', 'data', 'produtos.json'));

const app = express();

app.get('/produtos', (req, res) => {
  res.json(produtos);
});

app.get('/produtos/:id', (req, res) => {
  const produto = produtos.find(p => p.id === Number(req.params.id));
  if (!produto) return res.status(404).json({ erro: 'Produto não encontrado' });
  res.json(produto);
});

async function start() {
  const { channel } = await connectRabbit();

  channel.consume(QUEUES.ESTOQUE, msg => {
    if (!msg) return;
    const compra = JSON.parse(msg.content.toString());

    for (const item of compra.itens) {
      const produto = produtos.find(p => p.id === item.id);
      if (produto) produto.estoque -= item.quantidade;
    }

    console.log(`[Produtos] Estoque baixado da compra ${compra.compraId}`);
    publish(channel, QUEUES.COMPRA_CONCLUIDA, {
      compraId: compra.compraId,
      status: 'CONCLUIDA'
    });

    channel.ack(msg);
  });

  app.listen(3001, () => console.log('[Produtos] http://localhost:3001'));
}

start();