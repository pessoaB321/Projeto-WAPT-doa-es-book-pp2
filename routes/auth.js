// routes/auth.js
const crypto = require("crypto");
const { promisify } = require("util");
const express = require("express");
const router = express.Router();

const Administrador = require("../models/administrador.Model");
const Conta = require("../models/conta.Model");

const scrypt = promisify(crypto.scrypt);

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

router.get("/admin/login", (req, res) => {
  if (req.session && req.session.usuario) {
    if (req.session.usuario.tipo === "admin") {
      return res.redirect("/admin");
    }

    return res.status(403).render("login/acessoNegado", {
      mensagem: "Acesso exclusivo para administradores.",
    });
  }

  res.render("livros/loginADM");
});

router.post("/admin/login", async (req, res) => {
  const email = (req.body.email || "").trim().toLowerCase();
  const senha = (req.body.senha || "").trim();

  if (!email || !senha) {
    return res.status(400).render("livros/loginADM", {
      erro: "Informe seu e-mail e senha para entrar.",
      email,
    });
  }

  try {
    const admin = await Administrador.findOne({ where: { email } });
    if (!admin || !(await verificarSenha(senha, admin.senha))) {
      return res.status(401).render("livros/loginADM", {
        erro: "E-mail ou senha inválidos.",
        email,
      });
    }

    if (admin.status === "Inativo") {
      return res.status(403).render("livros/loginADM", {
        erro: "Esta conta de administrador está inativa.",
        email,
      });
    }

    req.session.usuario = {
      id: admin.id,
      nome: admin.nome,
      email: admin.email,
      tipo: "admin",
      cargo: admin.cargo || "Administrador",
    };
    return res.redirect("/admin");
  } catch (erro) {
    console.error("Erro ao realizar login administrativo:", erro);
    return res.status(500).render("livros/loginADM", {
      erro: "Erro interno ao processar o login.",
      email,
    });
  }
});

router.get("/login", (req, res) => {
  if (req.session && req.session.usuario) {
    return res.redirect("/");
  }
  res.render("login/login");
});

router.post("/login", async (req, res) => {
  const email = (req.body.email || "").trim().toLowerCase();
  const senha = (req.body.senha || "").trim();

  if (!email || !senha) {
    return res.status(400).render("login/login", {
      erro: "Informe seu e-mail e senha para entrar.",
      email,
    });
  }

  try {
    const admin = await Administrador.findOne({ where: { email } });
    if (admin) {
      if (admin.status === "Inativo") {
        return res.status(403).render("login/login", {
          erro: "Esta conta de administrador está inativa.",
          email,
        });
      }

      const senhaValida = await verificarSenha(senha, admin.senha);
      if (senhaValida) {
        req.session.usuario = {
          id: admin.id,
          nome: admin.nome,
          email: admin.email,
          tipo: "admin",
          cargo: admin.cargo || "Administrador",
        };
        return res.redirect("/");
      }
    }

    const conta = await Conta.findOne({ where: { email } });
    if (conta) {
      const senhaValida = await verificarSenha(senha, conta.senha);
      if (senhaValida) {
        req.session.usuario = {
          id: conta.id,
          nome: conta.nome,
          email: conta.email,
          tipo: "usuario",
        };
        return res.redirect("/");
      }
    }

    return res.status(401).render("login/login", {
      erro: "E-mail ou senha inválidos.",
      email,
    });
  } catch (erro) {
    console.error("Erro ao realizar login:", erro);
    return res.status(500).render("login/login", {
      erro: "Erro interno ao processar o login.",
      email,
    });
  }
});

router.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/login");
  });
});

module.exports = router;
