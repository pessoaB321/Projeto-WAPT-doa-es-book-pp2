// routes/livrosrotas.js
const express = require("express");
const router = express.Router();
const Livro = require("../models/livro.model");

router.get("/doar", async (req, res) => {
  try {
    const livros = await Livro.findAll({ raw: true });
    res.render("livros/doar", { livros });
  } catch (erro) {
    console.error("Erro ao listar livros:", erro);
    res.status(500).send("Erro ao carregar os livros.");
  }
});

router.get("/doar/recibo/:id", async (req, res) => {
  try {
    const livro = await Livro.findByPk(req.params.id, { raw: true });

    if (!livro) {
      return res.status(404).send("Doação não encontrada.");
    }

    const recibo = {
      ...livro,
      dataDoacao: livro.dataDoacao
        ? new Intl.DateTimeFormat("pt-BR", {
            dateStyle: "long",
            timeStyle: "short",
          }).format(new Date(livro.dataDoacao))
        : "Não registrada",
    };

    res.render("livros/recibo", { livro: recibo });
  } catch (erro) {
    console.error("Erro ao carregar recibo:", erro);
    res.status(500).send("Erro ao carregar o recibo.");
  }
});

router.post("/doar/add", async (req, res) => {
  const { titulo, autor, estadoConservacao } = req.body;

  try {
    const novoLivro = await Livro.create({
      titulo,
      autor,
      estadoConservacao,
      dataDoacao: new Date(),
    });

    res.redirect(`/livros/doar/recibo/${novoLivro.id}`);
  } catch (erro) {
    console.error("Erro ao cadastrar doação:", erro);
    res.status(500).send("Não foi possível registrar a doação.");
  }
});

router.post("/doar/remove", async (req, res) => {
  const { id } = req.body;

  try {
    await Livro.destroy({ where: { id } });
    res.redirect("/livros/doar");
  } catch (erro) {
    console.error("Erro ao remover doação:", erro);
    res.status(500).send("Não foi possível remover a doação.");
  }
});

module.exports = router;
