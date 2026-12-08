const express = require("express");
const { Op } = require("sequelize");
const { Administrador, Conta, Livro } = require("../models");
const { hashSenha } = require("../utils/senha");

const router = express.Router();
const cargosPermitidos = new Set([
  "Administrador Mestre",
  "Bibliotecário",
  "Funcionário do IFPE",
]);
const statusPermitidos = new Set(["Ativo", "Desligado"]);

function getFotoValue(body) {
  if (typeof body.foto === "string") {
    const foto = body.foto.trim();
    return foto || null;
  }

  return null;
}

async function emailDisponivel(email, idAtual = null) {
  const where = { email };

  if (idAtual) {
    where.id = { [Op.ne]: idAtual };
  }

  const [administrador, conta] = await Promise.all([
    Administrador.findOne({ where }),
    Conta.findOne({ where: { email } }),
  ]);
  return !administrador && !conta;
}

router.get("/", async (req, res) => {
  const termo = (req.query.busca || "").toString().trim();
  const where = termo
    ? {
        [Op.or]: [
          { nome: { [Op.like]: `%${termo}%` } },
          { email: { [Op.like]: `%${termo}%` } },
        ],
      }
    : undefined;

  const [administradores, contasTotal, livrosPendentes] = await Promise.all([
    Administrador.findAll({
      raw: true,
      attributes: { exclude: ["senha"] },
      where,
    }),
    Conta.count(),
    Livro.count({ where: { status: "Pendente" } }),
  ]);

  res.render("livros/adm", {
    administradores,
    termo,
    currentAdmin: req.user,
    contasTotal,
    livrosPendentes,
  });
});

router.get("/novo", (req, res) => {
  res.render("livros/configADM");
});

router.post("/novo", async (req, res) => {
  const nome = (req.body.nome || "").trim();
  const email = (req.body.email || "").trim().toLowerCase();
  const senha = (req.body.senha || "").trim();
  const cargo = req.body.cargo || "Bibliotecário";
  const status = req.body.status || "Ativo";
  const foto = getFotoValue(req.body);

  if (
    !nome ||
    !email.includes("@") ||
    senha.length < 6 ||
    !cargosPermitidos.has(cargo) ||
    !statusPermitidos.has(status)
  ) {
    return res.status(400).render("livros/configADM", {
      erro: "Informe dados válidos e uma senha com pelo menos 6 caracteres.",
    });
  }

  try {
    if (!(await emailDisponivel(email))) {
      return res.status(400).render("livros/configADM", {
        erro: "Este e-mail já está cadastrado para outro administrador.",
      });
    }

    await Administrador.create({
      nome,
      email,
      senha: await hashSenha(senha),
      cargo,
      status,
      foto,
    });
    return res.redirect("/admin");
  } catch (erro) {
    console.error("Erro ao cadastrar administrador:", erro);
    return res.status(500).render("livros/configADM", {
      erro: "Não foi possível cadastrar o administrador.",
    });
  }
});

router.get("/editar/:id", async (req, res) => {
  const administrador = await Administrador.findByPk(req.params.id, {
    raw: true,
    attributes: { exclude: ["senha"] },
  });

  if (!administrador) {
    return res.status(404).send("Administrador não encontrado.");
  }

  return res.render("livros/configADM", {
    administrador,
    editando: true,
  });
});

router.post("/editar/:id", async (req, res) => {
  const { id } = req.params;
  const nome = (req.body.nome || "").trim();
  const email = (req.body.email || "").trim().toLowerCase();
  const senha = (req.body.senha || "").trim();
  const cargo = req.body.cargo || "Bibliotecário";
  const status = req.body.status || "Ativo";
  const foto = getFotoValue(req.body);
  const administradorAtual = {
    id,
    nome,
    email,
    cargo,
    status,
    foto,
  };

  if (
    !nome ||
    !email.includes("@") ||
    (senha && senha.length < 6) ||
    !cargosPermitidos.has(cargo) ||
    !statusPermitidos.has(status)
  ) {
    return res.status(400).render("livros/configADM", {
      erro: "Informe dados válidos; a nova senha deve ter pelo menos 6 caracteres.",
      administrador: administradorAtual,
      editando: true,
    });
  }

  if (String(req.user.id) === String(id) && status !== "Ativo") {
    return res.status(400).render("livros/configADM", {
      erro: "Não é possível desativar o administrador da sessão atual.",
      administrador: administradorAtual,
      editando: true,
    });
  }

  try {
    if (!(await emailDisponivel(email, id))) {
      return res.status(400).render("livros/configADM", {
        erro: "Este e-mail já está cadastrado para outro administrador.",
        administrador: administradorAtual,
        editando: true,
      });
    }

    const dados = { nome, email, cargo, status, foto };
    if (senha) {
      dados.senha = await hashSenha(senha);
    }

    const [atualizados] = await Administrador.update(dados, {
      where: { id },
    });

    if (!atualizados) {
      return res.status(404).send("Administrador não encontrado.");
    }

    return res.redirect("/admin");
  } catch (erro) {
    console.error("Erro ao editar administrador:", erro);
    return res.status(500).render("livros/configADM", {
      erro: "Não foi possível editar o administrador.",
      administrador: administradorAtual,
      editando: true,
    });
  }
});

router.post("/delete", async (req, res) => {
  const { id } = req.body;

  if (String(req.user.id) === String(id)) {
    return res.status(400).send("Não é possível excluir o administrador da sessão atual.");
  }

  try {
    const administrador = await Administrador.findByPk(id);
    if (!administrador) {
      return res.status(404).send("Administrador não encontrado.");
    }

    if (
      administrador.status === "Ativo" &&
      (await Administrador.count({ where: { status: "Ativo" } })) <= 1
    ) {
      return res.status(400).send("Não é possível excluir o último administrador ativo.");
    }

    await administrador.destroy();
    return res.redirect("/admin");
  } catch (erro) {
    console.error("Erro ao excluir administrador:", erro);
    return res.status(500).send("Não foi possível excluir o administrador.");
  }
});

module.exports = router;
