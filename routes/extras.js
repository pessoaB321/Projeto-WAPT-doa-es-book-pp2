const express = require("express");
const router = express.Router();
const {
  Categoria,
  Tag,
  Perfil,
  Conta,
  Doacao,
  Livro,
} = require("../models/index");

router.get("/categorias", async (req, res) => {
  const categorias = await Categoria.findAll({ raw: true });
  res.render("extras/categorias", { categorias });
});

router.post("/categorias/novo", async (req, res) => {
  const { nome, descricao } = req.body;
  if (nome) {
    await Categoria.create({
      nome: nome.trim(),
      descricao: (descricao || "").trim(),
    });
  }
  res.redirect("/extras/categorias");
});

router.post("/categorias/editar/:id", async (req, res) => {
  const { nome, descricao } = req.body;
  await Categoria.update(
    { nome: nome.trim(), descricao: (descricao || "").trim() },
    { where: { id: req.params.id } },
  );
  res.redirect("/extras/categorias");
});

router.post("/categorias/delete", async (req, res) => {
  await Categoria.destroy({ where: { id: req.body.id } });
  res.redirect("/extras/categorias");
});

router.get("/tags", async (req, res) => {
  const tags = await Tag.findAll({ raw: true });
  res.render("extras/tags", { tags });
});

router.post("/tags/novo", async (req, res) => {
  const { nome } = req.body;
  if (nome) {
    await Tag.create({ nome: nome.trim() });
  }
  res.redirect("/extras/tags");
});

router.post("/tags/editar/:id", async (req, res) => {
  await Tag.update(
    { nome: req.body.nome.trim() },
    { where: { id: req.params.id } },
  );
  res.redirect("/extras/tags");
});

router.post("/tags/delete", async (req, res) => {
  await Tag.destroy({ where: { id: req.body.id } });
  res.redirect("/extras/tags");
});

router.get("/perfis", async (req, res) => {
  const perfis = await Perfil.findAll({ include: [Conta] });
  const contas = await Conta.findAll({ raw: true });
  const perfisFormatados = perfis.map((p) => p.get({ plain: true }));
  res.render("extras/perfis", { perfis: perfisFormatados, contas });
});

router.post("/perfis/novo", async (req, res) => {
  const { contaId, telefone, cidade, biografia } = req.body;
  if (contaId) {
    await Perfil.create({ contaId, telefone, cidade, biografia });
  }
  res.redirect("/extras/perfis");
});

router.post("/perfis/editar/:id", async (req, res) => {
  const { telefone, cidade, biografia } = req.body;
  await Perfil.update(
    { telefone, cidade, biografia },
    { where: { id: req.params.id } },
  );
  res.redirect("/extras/perfis");
});

router.post("/perfis/delete", async (req, res) => {
  await Perfil.destroy({ where: { id: req.body.id } });
  res.redirect("/extras/perfis");
});

router.get("/doacoes", async (req, res) => {
  const doacoes = await Doacao.findAll({ include: [Conta, Livro] });
  const contas = await Conta.findAll({ raw: true });
  const livros = await Livro.findAll({ raw: true });
  const doacoesFormatadas = doacoes.map((d) => d.get({ plain: true }));
  res.render("extras/doacoes", { doacoes: doacoesFormatadas, contas, livros });
});

router.post("/doacoes/novo", async (req, res) => {
  const { contaId, livroId, observacao, status } = req.body;
  if (contaId && livroId) {
    await Doacao.create({
      contaId,
      livroId,
      observacao,
      status: status || "Concluída",
    });
  }
  res.redirect("/extras/doacoes");
});

router.post("/doacoes/editar/:id", async (req, res) => {
  const { observacao, status } = req.body;
  await Doacao.update({ observacao, status }, { where: { id: req.params.id } });
  res.redirect("/extras/doacoes");
});

router.post("/doacoes/delete", async (req, res) => {
  await Doacao.destroy({ where: { id: req.body.id } });
  res.redirect("/extras/doacoes");
});

module.exports = router;
