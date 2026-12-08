const express = require("express");
const passport = require("../config/passport");
const { naoAutenticado } = require("../middlewares/auth");

const router = express.Router();

function login(req, res, next) {
  passport.authenticate("local", (erro, usuario) => {
    if (erro) {
      return next(erro);
    }

    if (!usuario) {
      return res.status(401).render("livros/loginConta", {
        erro: "E-mail ou senha inválidos.",
        email: (req.body.email || "").trim().toLowerCase(),
      });
    }

    req.login(usuario, (erroAoIniciarSessao) => {
      if (erroAoIniciarSessao) {
        return next(erroAoIniciarSessao);
      }

      return res.redirect(usuario.tipo === "admin" ? "/admin" : "/");
    });
  })(req, res, next);
}

router.get("/login", naoAutenticado, (req, res) => {
  res.render("livros/loginConta");
});

router.post("/login", login);

router.get("/contas/login", (req, res) => {
  res.redirect("/login");
});

router.post("/contas/login", (req, res) => {
  res.redirect(307, "/login");
});

router.get("/admin/login", (req, res) => {
  res.redirect("/login");
});

router.post("/admin/login", (req, res) => {
  res.redirect(307, "/login");
});

router.post("/logout", (req, res, next) => {
  req.logout((erro) => {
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
});

module.exports = router;
