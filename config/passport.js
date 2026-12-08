const passport = require("passport");
const LocalStrategy = require("passport-local").Strategy;
const { Administrador, Conta } = require("../models");
const { verificarSenha } = require("../utils/senha");

passport.use(
  "local",
  new LocalStrategy(
    {
      usernameField: "email",
      passwordField: "senha",
    },
    async (email, senha, done) => {
      try {
        const emailNormalizado = email.trim().toLowerCase();
        const [administrador, conta] = await Promise.all([
          Administrador.findOne({ where: { email: emailNormalizado } }),
          Conta.findOne({ where: { email: emailNormalizado } }),
        ]);

        if (administrador && conta) {
          return done(null, false);
        }

        const usuario = administrador || conta;
        const tipo = administrador ? "admin" : "usuario";
        if (
          !usuario ||
          (administrador && administrador.status !== "Ativo") ||
          !(await verificarSenha(senha, usuario.senha))
        ) {
          return done(null, false);
        }

        return done(null, {
          id: usuario.id,
          nome: usuario.nome,
          email: usuario.email,
          tipo,
        });
      } catch (erro) {
        return done(erro);
      }
    },
  ),
);

passport.serializeUser((usuario, done) => {
  done(null, { id: usuario.id, tipo: usuario.tipo });
});

passport.deserializeUser(async (identidade, done) => {
  try {
    if (
      !identidade ||
      !Number.isInteger(Number(identidade.id)) ||
      !["admin", "usuario"].includes(identidade.tipo)
    ) {
      return done(null, false);
    }

    const Modelo =
      identidade.tipo === "admin" ? Administrador : Conta;
    const conta = await Modelo.findByPk(identidade.id);

    if (!conta || (identidade.tipo === "admin" && conta.status !== "Ativo")) {
      return done(null, false);
    }

    return done(null, {
      id: conta.id,
      nome: conta.nome,
      email: conta.email,
      tipo: identidade.tipo,
    });
  } catch (erro) {
    return done(erro);
  }
});

module.exports = passport;
