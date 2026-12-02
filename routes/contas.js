const crypto = require("crypto");
const { promisify } = require("util");
const express = require("express");
const { Op } = require("sequelize");
const Conta = require("../models/conta.Model");
const Livro = require("../models/livro.model");
const { verificarAdmin } = require("../middlewares/auth");

const router = express.Router();
const scrypt = promisify(crypto.scrypt);

async function hashSenha(senha) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = await scrypt(senha, salt, 64);
  return `${salt}:${hash.toString("hex")}`;
}

async function verificarSenha(senhaDigitada, senhaSalva) {
  if (senhaSalva && senhaSalva.includes(":")) {
    const [salt, hashOriginal] = senhaSalva.split(":");
    const hashBuffer = await scrypt(senhaDigitada, salt, 64);
    const hashOriginalBuffer = Buffer.from(hashOriginal, "hex");

    if (hashBuffer.length !== hashOriginalBuffer.length) {
      return false;
    }
    return crypto.timingSafeEqual(hashBuffer, hashOriginalBuffer);
  }
  return senhaDigitada === senhaSalva;
}

router.get("/login", (req, res) => {
  if (req.session && req.session.usuario) {
    return res.redirect("/");
  }
  res.render("livros/loginConta");
});

router.post("/login", async (req, res) => {
  const email = (req.body.email || "").trim().toLowerCase();
  const senha = req.body.senha || "";

  if (!email || !senha) {
    return res.status(400).render("livros/loginConta", {
      erro: "Informe seu e-mail e senha para entrar.",
    });

    router.post("/logout", (req, res) => {
      req.session.destroy(() => res.redirect("/login"));
    });

    router.get("/minha", (req, res) => {
      const usuario = req.session && req.session.usuario;
      if (!usuario || usuario.tipo !== "usuario") {
        return res.status(403).render("login/acessoNegado", {
          mensagem: "Acesso exclusivo para usuários.",
        });
      }
      res.render("livros/minhaConta", { usuario });
    });
  }

  try {
    const conta = await Conta.findOne({ where: { email } });
    if (conta && (await verificarSenha(senha, conta.senha))) {
      req.session.usuario = {
        id: conta.id,
        nome: conta.nome,
        email: conta.email,
        tipo: "usuario",
      };
      return res.redirect("/");
    }

    return res.status(401).render("livros/loginConta", {
      erro: "E-mail ou senha inválidos.",
    });
  } catch (erro) {
    console.error("Erro ao realizar login da conta:", erro);
    return res.status(500).render("livros/loginConta", {
      erro: "Erro interno ao processar o login.",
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
    if (existente) {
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
    if (existente) {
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

router.post("/delete", async (req, res) => {
  try {
    const usuario = req.session && req.session.usuario;
    if (!usuario) {
      return res.redirect("/login");
    }

    const id = usuario.tipo === "admin" ? req.body.id : usuario.id;
    if (!id) {
      return res.status(400).send("Conta inválida.");
    }

    await Livro.destroy({ where: { contaId: id } });
    await Conta.destroy({ where: { id } });

    if (usuario.tipo === "usuario") {
      req.session.destroy(() => res.redirect("/login"));
      return;
    }
    res.redirect("/contas");
  } catch (erro) {
    console.error("Erro ao excluir conta:", erro);
    res.status(500).send("Não foi possível excluir a conta.");
  }
});

module.exports = router;
