require('dotenv').config({ quiet: true });

const express = require("express");
const path = require("path");
const crypto = require('crypto');
const session = require('express-session');
const connectPgSimple = require('connect-pg-simple');
const { Pool } = require('pg');
const methodOverride = require("method-override");
const { engine } = require("express-handlebars");
const livrosRotas = require("./routes/livrosrotas");
const adminRotas = require("./routes/admin");
const contasRotas = require("./routes/contas");
const sequelize = require("./config/bd");
const Administrador = require('./models/administrador.Model');
const Conta = require('./models/conta.Model');
const { denyAdminDonation } = require('./middleware/adminAuth');

const app = express();

if (process.env.NODE_ENV === 'production' && !process.env.SESSION_SECRET) {
  throw new Error('Defina SESSION_SECRET para iniciar a aplicação em produção.');
}

if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

app.use(methodOverride("_method"));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

const sessionOptions = {
  name: 'doacoes.sid',
  secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 8 * 60 * 60 * 1000
  }
};

if (process.env.NODE_ENV !== 'test' && process.env.DATABASE_URL) {
  const sessionPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: true },
    max: 5
  });
  const PgSessionStore = connectPgSimple(session);
  sessionOptions.store = new PgSessionStore({
    pool: sessionPool,
    tableName: 'user_sessions',
    createTableIfMissing: true
  });
}

app.use(session(sessionOptions));

app.engine("handlebars", engine({ defaultLayout: false }));
app.set("view engine", "handlebars");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));

app.use("/admin", adminRotas);
app.use("/contas", contasRotas);

app.get("/", async (req, res) => {
  let usuario = null;
  if (req.session.userId) {
    const conta = await Conta.findByPk(req.session.userId, {
      attributes: ['id', 'nome', 'email']
    });

    if (conta) {
      usuario = conta.get({ plain: true });
    } else {
      delete req.session.userId;
    }
  }

  res.render("livros/home", { usuario });
});

app.use("/livros", denyAdminDonation, livrosRotas);

const PORT = process.env.PORT || 3000;

async function conectarBD() {
  await sequelize.sync();
  await Administrador.bootstrapFromEnvironment();
  console.log("Conexão com o banco de dados estabelecida com sucesso!");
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
