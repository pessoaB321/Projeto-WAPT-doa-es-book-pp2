const express = require("express");
const router = express.Router();
const {
  Categoria,
  Tag,
  Perfil,
  Doacao,
  Conta,
  Livro,
} = require("../models/index");

router.get("/categorias", async (req, res) => {
  const categorias = await Categoria.findAll({ raw: true });
  res.render("extras/categorias", { categorias });
});

router.post("/categorias/novo", async (req, res) => {
  await Categoria.create({
    nome: req.body.nome,
    descricao: req.body.descricao,
  });
  res.redirect("/extras/categorias");
});

router.post("/categorias/editar/:id", async (req, res) => {
  await Categoria.update(
    { nome: req.body.nome, descricao: req.body.descricao },
    { where: { id: req.params.id } },
  );
  res.redirect("/extras/categorias");
});

router.post("/categorias/delete", async (req, res) => {
  await Categoria.destroy({ where: { id: req.body.id } });
  res.redirect("/extras/categorias");
});

// --- TAGS (N-N) ---
router.get("/tags", async (req, res) => {
  const tags = await Tag.findAll({ raw: true });
  res.render("extras/tags", { tags });
});

router.post("/tags/novo", async (req, res) => {
  await Tag.create({ nome: req.body.nome });
  res.redirect("/extras/tags");
});

router.post("/tags/editar/:id", async (req, res) => {
  await Tag.update({ nome: req.body.nome }, { where: { id: req.params.id } });
  res.redirect("/extras/tags");
});

router.post("/tags/delete", async (req, res) => {
  await Tag.destroy({ where: { id: req.body.id } });
  res.redirect("/extras/tags");
});

// --- PERFIS (1-1) ---
router.get("/perfis", async (req, res) => {
  const perfis = await Perfil.findAll({
    include: [Conta],
    raw: true,
    nest: true,
  });
  const contas = await Conta.findAll({ raw: true });
  res.render("extras/perfis", { perfis, contas });
});

router.post("/perfis/novo", async (req, res) => {
  await Perfil.create({
    contaId: req.body.contaId,
    telefone: req.body.telefone,
    cidade: req.body.cidade,
    biografia: req.body.biografia,
  });
  res.redirect("/extras/perfis");
});

router.post("/perfis/editar/:id", async (req, res) => {
  await Perfil.update(
    {
      telefone: req.body.telefone,
      cidade: req.body.cidade,
      biografia: req.body.biografia,
    },
    { where: { id: req.params.id } },
  );
  res.redirect("/extras/perfis");
});

router.post("/perfis/delete", async (req, res) => {
  await Perfil.destroy({ where: { id: req.body.id } });
  res.redirect("/extras/perfis");
});

// --- DOAÇÕES (1-N) ---
router.get("/doacoes", async (req, res) => {
  const doacoes = await Doacao.findAll({
    include: [Conta, Livro],
    raw: true,
    nest: true,
  });
  const contas = await Conta.findAll({ raw: true });
  const livros = await Livro.findAll({ raw: true });
  res.render("extras/doacoes", { doacoes, contas, livros });
});

router.post("/doacoes/novo", async (req, res) => {
  await Doacao.create({
    contaId: req.body.contaId,
    livroId: req.body.livroId,
    observacao: req.body.observacao,
    status: req.body.status,
  });
  res.redirect("/extras/doacoes");
});

router.post("/doacoes/editar/:id", async (req, res) => {
  await Doacao.update(
    { observacao: req.body.observacao, status: req.body.status },
    { where: { id: req.params.id } },
  );
  res.redirect("/extras/doacoes");
});

router.post("/doacoes/delete", async (req, res) => {
  await Doacao.destroy({ where: { id: req.body.id } });
  res.redirect("/extras/doacoes");
});

module.exports = router;
