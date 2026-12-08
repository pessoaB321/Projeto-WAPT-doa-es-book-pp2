const express = require("express");
const { Conta, Livro } = require("../models");
const { verificarLogin, verificarAdmin } = require("../middlewares/auth");
const adminRotas = require("./admin");
const contasRotas = require("./contas");
const extrasRotas = require("./extras");
const livrosRotas = require("./livrosrotas");

const router = express.Router();

router.get("/api/livros", async (req, res) => {
  try {
    const livros = await Livro.findAll({ raw: true });
    res.json(livros);
  } catch (erro) {
    console.error("Erro na API de livros:", erro);
    res.status(500).json({ erro: "Erro ao buscar livros" });
  }
});

router.get("/", verificarLogin, async (req, res) => {
  const usuario = req.user;
  const isAdmin = usuario.tipo === "admin";
  const isUsuario = usuario.tipo === "usuario";
  const totalContas = isAdmin ? await Conta.count() : 0;
  const totalLivros = isAdmin
    ? await Livro.count({ where: { status: "Pendente" } })
    : 0;

  res.render("livros/home", {
    usuario,
    isAdmin,
    isUsuario,
    totalContas,
    totalLivros,
  });
});

router.use("/admin", verificarLogin, verificarAdmin, adminRotas);
router.use("/contas", contasRotas);
router.use("/livros", verificarLogin, livrosRotas);
router.use("/extras", verificarLogin, verificarAdmin, extrasRotas);

module.exports = router;
