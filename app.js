const express = require("express");
const cors = require("cors");
const extrasRotas = require("./routes/extras");
const { sequelize, Administrador, Livro } = require("./models/index");
const path = require("path");
const session = require("express-session");
const methodOverride = require("method-override");
const { engine } = require("express-handlebars");
const livrosRotas = require("./routes/livrosrotas");
const adminRotas = require("./routes/admin");
const contasRotas = require("./routes/contas");
const authRotas = require("./routes/auth");
const { verificarLogin, verificarAdmin } = require("./middlewares/auth");

const app = express();
app.use(cors());
app.get("/api/livros", async (req, res) => {
  try {
    const livros = await Livro.findAll({ raw: true });
    res.json(livros);
  } catch (erro) {
    res.status(500).json({ erro: "Erro ao buscar livros" });
  }
});

app.use(methodOverride("_method"));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(
  session({
    secret: process.env.SESSION_SECRET || "wapt-doacoes-book-chave-secreta",
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 2 },
  }),
);

app.engine("handlebars", engine({ defaultLayout: false }));
app.set("view engine", "handlebars");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));

app.use("/", authRotas);

app.get("/", verificarLogin, (req, res) => {
  res.render("livros/home");
});

app.use("/livros", verificarLogin, livrosRotas);
app.use("/extras", verificarLogin, extrasRotas);
app.use("/admin", verificarLogin, verificarAdmin, adminRotas);
app.use("/contas", verificarLogin, verificarAdmin, contasRotas);

const PORT = process.env.PORT || 3000;

async function conectarBD() {
  try {
    await sequelize.sync({ alter: true });
    console.log(
      "Conexão com o banco de dados (Supabase/PostgreSQL) estabelecida com sucesso!",
    );

    const adminEmail = process.env.ADMIN_EMAIL || "adm@gmail.com";
    const adminExiste = await Administrador.findOne({
      where: { email: adminEmail },
    });

    if (!adminExiste) {
      await Administrador.create({
        nome: process.env.ADMIN_NAME || "adm",
        email: adminEmail,
        senha: process.env.ADMIN_PASSWORD || "conhecimento",
        cargo: "Administrador",
        status: "Ativo",
      });
      console.log(`Admin inicial criado: ${adminEmail}`);
    }

    const totalAdmins = await Administrador.count();
    if (totalAdmins === 0) {
      await Administrador.create({
        nome: "Administrador Padrão",
        email: "admin@doacoesbook.com",
        senha: "123456",
        cargo: "Administrador",
        status: "Ativo",
      });
      console.log(
        "Admin inicial criado: admin@doacoesbook.com | senha: 123456",
      );
    }

    app.listen(PORT, () => {
      console.log(`Servidor rodando em http://localhost:${PORT}`);
    });
  } catch (erro) {
    console.error("Erro ao conectar:", erro);
  }
}

if (require.main === module) {
  conectarBD();
}

module.exports = { app, conectarBD };
