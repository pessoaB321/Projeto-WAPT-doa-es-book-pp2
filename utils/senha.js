const crypto = require("crypto");
const { promisify } = require("util");

const scrypt = promisify(crypto.scrypt);

async function hashSenha(senha) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = await scrypt(senha, salt, 64);
  return `${salt}:${hash.toString("hex")}`;
}

async function verificarSenha(senhaDigitada, senhaArmazenada) {
  if (typeof senhaArmazenada === "string" && senhaArmazenada.includes(":")) {
    const [salt, hashOriginal] = senhaArmazenada.split(":");
    const hashCalculado = await scrypt(senhaDigitada, salt, 64);
    const hashOriginalBuffer = Buffer.from(hashOriginal, "hex");

    return (
      hashCalculado.length === hashOriginalBuffer.length &&
      crypto.timingSafeEqual(hashCalculado, hashOriginalBuffer)
    );
  }

  return senhaDigitada === senhaArmazenada;
}

module.exports = { hashSenha, verificarSenha };
