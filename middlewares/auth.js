function estaLogado(req) {
  return (
    (typeof req.isAuthenticated === "function" && req.isAuthenticated()) ||
    Boolean(req.session && req.session.usuario)
  );
}

function obterUsuario(req) {
  return req.user || (req.session && req.session.usuario) || null;
}

function autenticado(req, res, next) {
  if (estaLogado(req)) {
    return next();
  }
  return res.redirect("/login");
}

function verificarLogin(req, res, next) {
  return autenticado(req, res, next);
}

function naoAutenticado(req, res, next) {
  if (estaLogado(req)) {
    return res.redirect("/");
  }
  return next();
}

function verificarAdmin(req, res, next) {
  const usuario = obterUsuario(req);
  if (!usuario) {
    return res.redirect("/login");
  }

  if (usuario.tipo !== "admin") {
    return res.status(403).render("login/acessoNegado", {
      mensagem: "Acesso exclusivo para administradores.",
    });
  }

  return next();
}

function verificarUsuario(req, res, next) {
  const usuario = obterUsuario(req);
  if (!usuario) {
    return res.redirect("/login");
  }

  if (usuario.tipo !== "usuario") {
    return res.status(403).render("login/acessoNegado", {
      mensagem: "Acesso exclusivo para usuários.",
    });
  }

  return next();
}

module.exports = {
  autenticado,
  verificarLogin,
  naoAutenticado,
  verificarAdmin,
  verificarUsuario,
};
