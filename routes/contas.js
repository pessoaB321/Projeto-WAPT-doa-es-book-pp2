const express = require("express");
const { Op } = require("sequelize");
const Conta = require("../models/conta.Model");
const Administrador = require("../models/administrador.Model");
const Livro = require("../models/livro.model");
const {
  verificarAdmin,
  verificarLogin,
  verificarUsuario,
} = require("../middlewares/auth");
const { hashSenha, verificarSenha } = require("../utils/senha");

const router = express.Router();

router.get("/minha", verificarUsuario, (req, res) => {
  res.render("livros/minhaConta", { usuario: req.user });
});

router.get("/minha/configuracoes", verificarUsuario, async (req, res) => {
  const conta = await Conta.findByPk(req.user.id, {
    raw: true,
    attributes: ["id", "nome", "email"],
  });

  if (!conta) {
    return res.status(404).send("Conta não encontrada.");
  }

  return res.render("livros/configMinhaConta", { conta });
});

router.post("/minha/configuracoes", verificarUsuario, async (req, res) => {
  const nome = (req.body.nome || "").trim();
  const email = (req.body.email || "").trim().toLowerCase();
  const senhaAtual = req.body.senhaAtual || "";
  const novaSenha = req.body.novaSenha || "";
  const contaForm = { id: req.user.id, nome, email };

  if (!nome || !email.includes("@") || !senhaAtual) {
    return res.status(400).render("livros/configMinhaConta", {
      conta: contaForm,
      erro: "Preencha nome, e-mail e senha atual.",
    });
  }

  if (novaSenha && novaSenha.length < 6) {
    return res.status(400).render("livros/configMinhaConta", {
      conta: contaForm,
      erro: "A nova senha deve ter pelo menos 6 caracteres.",
    });
  }

  try {
    const conta = await Conta.findByPk(req.user.id);
    if (!conta) {
      return res.status(404).send("Conta não encontrada.");
    }

    if (!(await verificarSenha(senhaAtual, conta.senha))) {
      return res.status(401).render("livros/configMinhaConta", {
        conta: contaForm,
        erro: "A senha atual está incorreta.",
      });
    }

    const emailExistente = await Conta.findOne({
      where: { email, id: { [Op.ne]: req.user.id } },
    });
    const emailDeAdministrador = await Administrador.findOne({
      where: { email },
    });
    if (emailExistente || emailDeAdministrador) {
      return res.status(409).render("livros/configMinhaConta", {
        conta: contaForm,
        erro: "Este e-mail já está cadastrado em outra conta.",
      });
    }

    const dados = { nome, email };
    if (novaSenha) {
      dados.senha = await hashSenha(novaSenha);
    }

    const [atualizadas] = await Conta.update(dados, {
      where: { id: req.user.id },
    });
    if (!atualizadas) {
      return res.status(404).send("Conta não encontrada.");
    }

    return res.redirect("/contas/minha");
  } catch (erro) {
    console.error("Erro ao atualizar configurações da conta:", erro);
    return res.status(500).render("livros/configMinhaConta", {
      conta: contaForm,
      erro: "Não foi possível atualizar as configurações da conta.",
    });
  }
});

router.get("/", verificarAdmin, async (req, res) => {
  const termo = (req.query.busca || "").toString().trim();
  const where = termo
    ? {
        [Op.or]: [
          { nome: { [Op.like]: `%${termo}%` } },
          { email: { [Op.like]: `%${termo}%` } },
        ],
      }
    : undefined;

  const contas = await Conta.findAll({
    raw: true,
    attributes: ["id", "nome", "email", "createdAt"],
    where,
  });

  res.render("livros/contas", { contas, termo });
});

router.get("/novo", (req, res) => {
  res.render("livros/configConta");
});

router.post("/novo", async (req, res) => {
  const nome = (req.body.nome || "").trim();
  const email = (req.body.email || "").trim().toLowerCase();
  const senha = req.body.senha || "";

  if (!nome || !email || !senha) {
    return res.status(400).render("livros/configConta", {
      erro: "Preencha nome, e-mail e senha para cadastrar a conta.",
      conta: { nome, email },
    });
  }

  if (senha.length < 6) {
    return res.status(400).render("livros/configConta", {
      erro: "A senha deve ter pelo menos 6 caracteres.",
      conta: { nome, email },
    });
  }

  try {
    const existente = await Conta.findOne({ where: { email } });
    const administradorExistente = await Administrador.findOne({
      where: { email },
    });
    if (existente || administradorExistente) {
      return res.status(400).render("livros/configConta", {
        erro: "Este e-mail já está cadastrado.",
        conta: { nome, email },
      });
    }

    await Conta.create({ nome, email, senha: await hashSenha(senha) });
    res.redirect("/contas/login");
  } catch (erro) {
    console.error("Erro ao cadastrar conta:", erro);
    res.status(500).render("livros/configConta", {
      erro: "Não foi possível cadastrar a conta. Verifique os dados informados.",
      conta: { nome, email },
    });
  }
});

router.get("/editar/:id", verificarAdmin, async (req, res) => {
  const conta = await Conta.findByPk(req.params.id, {
    raw: true,
    attributes: ["id", "nome", "email"],
  });

  if (!conta) {
    return res.status(404).send("Conta não encontrada.");
  }

  res.render("livros/configConta", { conta, editando: true });
});

router.post("/editar/:id", verificarAdmin, async (req, res) => {
  const { id } = req.params;
  const nome = (req.body.nome || "").trim();
  const email = (req.body.email || "").trim().toLowerCase();
  const senha = req.body.senha || "";
  const conta = { id, nome, email };

  if (!nome || !email || (senha && senha.length < 6)) {
    return res.status(400).render("livros/configConta", {
      erro:
        !nome || !email
          ? "Preencha nome e e-mail para editar a conta."
          : "A nova senha deve ter pelo menos 6 caracteres.",
      conta,
      editando: true,
    });
  }

  try {
    const existente = await Conta.findOne({
      where: { email, id: { [Op.ne]: id } },
    });
    const administradorExistente = await Administrador.findOne({
      where: { email },
    });
    if (existente || administradorExistente) {
      return res.status(400).render("livros/configConta", {
        erro: "Este e-mail já está cadastrado para outra conta.",
        conta,
        editando: true,
      });
    }

    const dados = { nome, email };
    if (senha) {
      dados.senha = await hashSenha(senha);
    }

    const [atualizadas] = await Conta.update(dados, { where: { id } });
    if (!atualizadas) {
      return res.status(404).send("Conta não encontrada.");
    }
    res.redirect("/contas");
  } catch (erro) {
    console.error("Erro ao editar conta:", erro);
    res.status(500).render("livros/configConta", {
      erro: "Não foi possível editar a conta. Verifique os dados informados.",
      conta,
      editando: true,
    });
  }
});

router.post("/delete", verificarLogin, async (req, res, next) => {
  try {
    const usuario = req.user;
    const id = usuario.tipo === "admin" ? req.body.id : usuario.id;
    if (!id) {
      return res.status(400).send("Conta inválida.");
    }

    await Livro.destroy({ where: { contaId: id } });
    await Conta.destroy({ where: { id } });

    if (usuario.tipo === "usuario") {
      return req.logout((erro) => {
        if (erro) {
          return next(erro);
        }

        req.session.destroy((erroAoEncerrarSessao) => {
          if (erroAoEncerrarSessao) {
            return next(erroAoEncerrarSessao);
          }

          res.clearCookie("doacoes.sid");
          return res.redirect("/login");
        });
      });
    }
    res.redirect("/contas");
  } catch (erro) {
    console.error("Erro ao excluir conta:", erro);
    res.status(500).send("Não foi possível excluir a conta.");
  }
});

module.exports = router;
