const sequelize = require("../config/bd");
const Administrador = require("./administrador.Model");
const Conta = require("./conta.Model");
const Perfil = require("./perfil.Model");
const Categoria = require("./categoria.Model");
const Livro = require("./livro.Model");
const Doacao = require("./doacao.Model");
const Tag = require("./tag.Model");

Conta.hasOne(Perfil, { foreignKey: "contaId", onDelete: "CASCADE" });
Perfil.belongsTo(Conta, { foreignKey: "contaId" });

Categoria.hasMany(Livro, { foreignKey: "categoriaId" });
Livro.belongsTo(Categoria, { foreignKey: "categoriaId" });

Conta.hasMany(Doacao, { foreignKey: "contaId" });
Doacao.belongsTo(Conta, { foreignKey: "contaId" });

Conta.hasMany(Livro, { foreignKey: "contaId", onDelete: "CASCADE" });
Livro.belongsTo(Conta, { foreignKey: "contaId" });

Livro.hasMany(Doacao, { foreignKey: "livroId" });
Doacao.belongsTo(Livro, { foreignKey: "livroId" });

Livro.belongsToMany(Tag, { through: "LivroTags", foreignKey: "livroId" });
Tag.belongsToMany(Livro, { through: "LivroTags", foreignKey: "tagId" });

module.exports = {
  sequelize,
  Administrador,
  Conta,
  Perfil,
  Categoria,
  Livro,
  Doacao,
  Tag,
};
