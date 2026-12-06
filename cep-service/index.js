const express = require('express');
const path = require('path');

const enderecos = require(path.join(__dirname, '..', 'data', 'enderecos.json'));

const app = express();

app.get('/cep/:cep', (req, res) => {
  const cep = req.params.cep.replace(/\D/g, '');
  const endereco = enderecos.find(e => e.cep.replace(/\D/g, '') === cep);
  if (!endereco) return res.status(404).json({ erro: 'CEP não encontrado' });
  res.json(endereco);
});

app.listen(3002, () => console.log('[CEP] http://localhost:3002'));