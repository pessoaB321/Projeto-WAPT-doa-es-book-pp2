function verificarLogin(req, res, next) {
  if (!req.session || !req.session.usuario) {
    return res.redirect("/login");
  }

  res.locals.usuarioLogado = req.session.usuario;
  next();
}

function verificarAdmin(req, res, next) {
  if (!req.session || !req.session.usuario) {
    return res.redirect("/login");
  }

  if (req.session.usuario.tipo !== "admin") {
    return res.status(403).render("login/acessoNegado", {
      mensagem:
        "Acesso negado! Apenas administradores podem acessar esta área.",
    });
  }

  next();
}

function verificarUsuario(req, res, next) {
  if (!req.session || !req.session.usuario) {
    return res.redirect("/login");
  }

  if (req.session.usuario.tipo !== "usuario") {
    return res.status(403).render("login/acessoNegado", {
      mensagem:
        "Acesso negado! Apenas usuários podem acessar esta área.",
    });
  }

  res.locals.usuarioLogado = req.session.usuario;
  next();
}

module.exports = { verificarLogin, verificarAdmin, verificarUsuario };
