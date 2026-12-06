const express = require('express');
const path = require('path');
const { ObjectId } = require('mongodb');
const { connectMongo } = require('../shared/config');

const PRODUTOS_URL = 'http://localhost:3001';
const CEP_URL = 'http://localhost:3002';

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/produtos', async (req, res) => {
  try {
    const resposta = await fetch(`${PRODUTOS_URL}/produtos`);
    res.json(await resposta.json());
  } catch (e) {
    res.status(502).json({ erro: 'Serviço de produtos indisponível' });
  }
});

app.get('/api/cep/:cep', async (req, res) => {
  try {
    const resposta = await fetch(`${CEP_URL}/cep/${req.params.cep}`);
    res.status(resposta.status).json(await resposta.json());
  } catch (e) {
    res.status(502).json({ erro: 'Serviço de CEP indisponível' });
  }
});

async function start() {
  const { db } = await connectMongo();
  const compras = db.collection('compras');

  app.post('/api/compras', async (req, res) => {
    try {
      const { email, itens, endereco, pagamento } = req.body;

      const resposta = await fetch(`${PRODUTOS_URL}/produtos`);
      const produtos = await resposta.json();

      const total = itens.reduce((soma, item) => {
        const produto = produtos.find(p => p.id === item.id);
        return soma + (produto ? produto.preco * item.quantidade : 0);
      }, 0);

      const valorInformado = pagamento && pagamento.valor !== '' && pagamento.valor !== undefined
        ? Number(pagamento.valor)
        : total;

      const resultado = await compras.insertOne({
        email,
        itens,
        endereco,
        valor: valorInformado,
        total,
        status: 'EM_PROCESSAMENTO',
        criadaEm: new Date()
      });

      res.status(201).json({ compraId: resultado.insertedId.toString(), status: 'EM_PROCESSAMENTO' });
    } catch (e) {
      res.status(500).json({ erro: 'Falha ao registrar a compra' });
    }
  });

  app.get('/api/compras/:id', async (req, res) => {
    try {
      const compra = await compras.findOne({ _id: new ObjectId(req.params.id) });
      if (!compra) return res.status(404).json({ erro: 'Compra não encontrada' });
      res.json({ compraId: req.params.id, status: compra.status });
    } catch (e) {
      res.status(400).json({ erro: 'ID inválido' });
    }
  });

  app.listen(3000, () => console.log('[Loja Web] http://localhost:3000'));
}

start();