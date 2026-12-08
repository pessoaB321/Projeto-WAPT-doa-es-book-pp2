const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  verificarAdmin,
  verificarLogin,
  verificarUsuario,
} = require("../middlewares/auth");
const { hashSenha, verificarSenha } = require("../utils/senha");

function respostaFake() {
  return {
    statusCode: 200,
    redirectedTo: null,
    status(codigo) {
      this.statusCode = codigo;
      return this;
    },
    redirect(caminho) {
      this.redirectedTo = caminho;
      return this;
    },
    render() {
      return this;
    },
  };
}

test("senhas são armazenadas em hash e verificadas", async () => {
  const hash = await hashSenha("senha-segura");

  assert.notEqual(hash, "senha-segura");
  assert.equal(await verificarSenha("senha-segura", hash), true);
  assert.equal(await verificarSenha("senha-incorreta", hash), false);
});

test("rotas autenticadas redirecionam usuários sem sessão", () => {
  const req = { isAuthenticated: () => false };
  const res = respostaFake();

  verificarLogin(req, res, () => assert.fail("next não deve ser chamado"));

  assert.equal(res.redirectedTo, "/login");
});

test("rotas administrativas bloqueiam usuários comuns", () => {
  const req = {
    isAuthenticated: () => true,
    user: { tipo: "usuario" },
  };
  const res = respostaFake();

  verificarAdmin(req, res, () => assert.fail("next não deve ser chamado"));

  assert.equal(res.statusCode, 403);
});

test("rotas de usuário permitem somente contas de usuário", () => {
  const adminReq = {
    isAuthenticated: () => true,
    user: { tipo: "admin" },
  };
  const adminRes = respostaFake();
  verificarUsuario(adminReq, adminRes, () =>
    assert.fail("administradores não devem acessar a rota de usuário"),
  );
  assert.equal(adminRes.statusCode, 403);

  const userReq = {
    isAuthenticated: () => true,
    user: { tipo: "usuario" },
  };
  let nextCalled = false;
  verificarUsuario(userReq, respostaFake(), () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
});
