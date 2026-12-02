// routes/livrosrotas.js
const express = require("express");
const router = express.Router();
const Livro = require("../models/livro.model");
const { verificarAdmin, verificarUsuario } = require("../middlewares/auth");

router.get("/doar", verificarUsuario, async (req, res) => {
  try {
    const livros = await Livro.findAll({
      where: { contaId: req.session.usuario.id },
      raw: true,
    });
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
    if (
      req.session.usuario.tipo !== "admin" &&
      livro.contaId !== req.session.usuario.id
    ) {
      return res.status(403).render("login/acessoNegado", {
        mensagem: "Você só pode ver seus próprios livros.",
      });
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

router.post("/doar/add", verificarUsuario, async (req, res) => {
  const { titulo, autor, estadoConservacao } = req.body;

  try {
    const novoLivro = await Livro.create({
      titulo,
      autor,
      estadoConservacao,
      dataDoacao: new Date(),
      contaId: req.session.usuario.id,
      status: "Pendente",
    });

    res.redirect(`/livros/doar/recibo/${novoLivro.id}`);
  } catch (erro) {
    console.error("Erro ao cadastrar doação:", erro);
    res.status(500).send("Não foi possível registrar a doação.");
  }
});

router.post("/doar/remove", verificarUsuario, async (req, res) => {
  const { id } = req.body;

  try {
    await Livro.destroy({
      where: { id, contaId: req.session.usuario.id },
    });
    res.redirect("/livros/doar");
  } catch (erro) {
    console.error("Erro ao remover doação:", erro);
    res.status(500).send("Não foi possível remover a doação.");
  }
});

router.get("/aprovacoes", verificarAdmin, async (req, res) => {
  const livros = await Livro.findAll({
    where: { status: "Pendente" },
    raw: true,
  });
  res.render("livros/aprovacoes", { livros });
});

router.post("/aprovacoes/:id", verificarAdmin, async (req, res) => {
  const decisao = req.body.decisao;
  if (!["Aprovado", "Rejeitado"].includes(decisao)) {
    return res.status(400).send("Decisão inválida.");
  }

  await Livro.update(
    { status: decisao },
    { where: { id: req.params.id, status: "Pendente" } },
  );
  res.redirect("/livros/aprovacoes");
});

module.exports = router;
