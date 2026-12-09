require("dotenv").config({ quiet: true });
const express = require("express");
const cors = require("cors");
const path = require("path");
const crypto = require("crypto");
const session = require("express-session");
const passport = require("./config/passport");
const connectPgSimple = require("connect-pg-simple");
const { Pool } = require("pg");
const methodOverride = require("method-override");
const { engine } = require("express-handlebars");
const livrosRotas = require("./routes/livrosrotas");
const adminRotas = require("./routes/admin");
const contasRotas = require("./routes/contas");
const extrasRotas = require("./routes/extras");
const authRotas = require("./routes/auth");
const { sequelize, Administrador, Conta, Livro } = require("./models/index");
const authMiddleware = require("./middlewares/auth");
const verificarLogin =
  typeof authMiddleware === "function"
    ? authMiddleware
    : authMiddleware.verificarLogin ||
      authMiddleware.isAuthenticated ||
      ((req, res, next) => next());

const app = express();

if (process.env.NODE_ENV === "production" && !process.env.SESSION_SECRET) {
  throw new Error(
    "Defina SESSION_SECRET para iniciar a aplicação em produção.",
  );
}

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.use(cors());
app.use(methodOverride("_method"));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

const sessionOptions = {
  name: "doacoes.sid",
  secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex"),
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 8 * 60 * 60 * 1000,
  },
};

if (process.env.NODE_ENV !== "test" && sequelize.getDialect() === "postgres") {
  const sessionPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    max: 5,
  });
  const PgSessionStore = connectPgSimple(session);
  sessionOptions.store = new PgSessionStore({
    pool: sessionPool,
    tableName: "user_sessions",
    createTableIfMissing: true,
  });
}

app.use(session(sessionOptions));

app.use(passport.initialize());
app.use(passport.session());
app.use((req, res, next) => {
  if (req.user && !req.session.usuario) {
    req.session.usuario = req.user;
  }
  next();
});

app.engine(
  "handlebars",
  engine({
    defaultLayout: false,
    helpers: {
      eq: (valor1, valor2) => String(valor1) === String(valor2),
    },
  }),
);
app.set("view engine", "handlebars");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/livros", async (req, res) => {
  try {
    const livros = await Livro.findAll({ raw: true });
    res.json(livros);
  } catch (erro) {
    console.error("Erro na API de livros:", erro);
    res.status(500).json({ erro: "Erro ao buscar livros" });
  }
});

app.use("/", authRotas);

app.get("/", verificarLogin, async (req, res) => {
  const usuario = req.session.usuario;
  const isAdmin = usuario.tipo === "admin";
  const isUsuario = usuario.tipo === "usuario";
  const totalContas = isAdmin ? await Conta.count() : 0;
  const totalLivros = isAdmin
    ? await Livro.count({ where: { status: "Pendente" } })
    : 0;

  res.render("livros/home", {
    usuario,
    isAdmin,
    isUsuario,
    totalContas,
    totalLivros,
  });
});

app.use("/admin", verificarLogin, authMiddleware.verificarAdmin, adminRotas);
app.use("/contas", contasRotas);
app.use("/livros", verificarLogin, livrosRotas);
app.use("/extras", verificarLogin, authMiddleware.verificarAdmin, extrasRotas);

const PORT = process.env.PORT || 3000;

async function conectarBD() {
  await sequelize.sync();
  if (typeof Administrador.bootstrapFromEnvironment === "function") {
    await Administrador.bootstrapFromEnvironment();
  }
  const banco = sequelize.getDialect() === "postgres" ? "Supabase/PostgreSQL" : "SQLite local";
  console.log(`Conexão com o banco de dados (${banco}) estabelecida com sucesso!`);
  app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  conectarBD().catch((erro) => {
    console.error("Erro ao iniciar a aplicação:", erro);
    process.exitCode = 1;
  });
}

module.exports = { app, conectarBD };
