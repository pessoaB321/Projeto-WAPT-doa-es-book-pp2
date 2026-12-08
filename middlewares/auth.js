function autenticado(req, res, next) {
    if (req.isAuthenticated()) {
        return next();
    }

    res.redirect('/login');
}

function naoAutenticado(req, res, next) {
    if (req.isAuthenticated()) {
        return res.redirect('/');
    }

    next();
}

function verificarLogin(req, res, next) {
    return autenticado(req, res, next);
}

function verificarAdmin(req, res, next) {
    if (!req.isAuthenticated()) {
        return res.redirect('/login');
    }

    if (req.user.tipo !== 'admin') {
        return res.status(403).render('login/acessoNegado', {
            mensagem: 'Acesso exclusivo para administradores.'
        });
    }

    next();
}

function verificarUsuario(req, res, next) {
    if (!req.isAuthenticated()) {
        return res.redirect('/login');
    }

    if (req.user.tipo !== 'usuario') {
        return res.status(403).render('login/acessoNegado', {
            mensagem: 'Acesso exclusivo para usuários.'
        });
    }

    next();
}

module.exports = {
    autenticado,
    naoAutenticado,
    verificarLogin,
    verificarAdmin,
    verificarUsuario
};