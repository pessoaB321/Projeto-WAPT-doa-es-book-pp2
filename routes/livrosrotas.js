const express = require("express");
const router = express.Router();
const Livro = require("../models/livro.Model");

router.get("/doar", async (req, res) => {
  try {
    const livros = await Livro.findAll({ raw: true });
    res.render("livros/doar", { livros });
  } catch (erro) {
    console.error("Erro ao listar livros:", erro);
    res.status(500).send("Erro ao carregar os livros.");
  }
});

router.post("/doar/add", async (req, res) => {
  try {
    const { titulo, autor, estado, estadoConservacao } = req.body;
    const novoLivro = await Livro.create({
      titulo,
      autor,
      estadoConservacao: estadoConservacao || estado || "Bom",
      dataDoacao: new Date(),
    });
    res.redirect(`/livros/doar/recibo/${novoLivro.id}`);
  } catch (erro) {
    console.error("Erro ao cadastrar livro:", erro);
    res.status(500).send("Erro ao cadastrar livro.");
    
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
            dateStyle: "short",
            timeStyle: "short",
          }).format(new Date(livro.dataDoacao))
        : "Data não informada",
    };

    res.render("livros/recibo", { recibo });
  } catch (erro) {
    console.error("Erro ao gerar recibo:", erro);
    res.status(500).send("Erro ao gerar recibo.");
  }
});

router.post("/doar/remove", async (req, res) => {
  try {
    await Livro.destroy({ where: { id: req.body.id } });
    res.redirect("/livros/doar");
  } catch (erro) {
    console.error("Erro ao remover livro:", erro);
    res.status(500).send("Erro ao remover livro.");
  }
});

module.exports = router;
