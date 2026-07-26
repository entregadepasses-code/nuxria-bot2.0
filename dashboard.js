import express from "express";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import db from "./db.js";
import { activeQueues } from "./commands/fila.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

export function startDashboard(port, client) {
  const app = express();
  app.set("view engine", "ejs");
  app.set("views", join(__dirname, "../views"));
  app.use(express.static(join(__dirname, "../public")));

  // Helper: dias online
  async function getDiasOnline() {
    const start = await db.get("stats.startTime");
    if (!start) return 0;
    return Math.floor((Date.now() - start) / (1000 * 60 * 60 * 24));
  }

  // Main dashboard
  app.get("/", async (req, res) => {
    try {
      const [grupos, usuarios, filasCriadas, comandosUsados, filasMob, filasEmu, filasMisto] =
        await Promise.all([
          db.get("stats.grupos"),
          db.get("stats.usuarios"),
          db.get("stats.filasCriadas"),
          db.get("stats.comandosUsados"),
          db.get("stats.filas_mob"),
          db.get("stats.filas_emu"),
          db.get("stats.filas_misto"),
        ]);

      const diasOnline = await getDiasOnline();
      const botOnline = client ? client.ws.status === 0 : false;

      // Top 10 coins
      const allKeys = await db.all();
      const coinEntries = allKeys
        .filter((e) => e.id.startsWith("coins_"))
        .map((e) => ({ userId: e.id.replace("coins_", ""), coins: e.value }))
        .sort((a, b) => b.coins - a.coins)
        .slice(0, 10);

      // Try to get usernames
      const topCoins = await Promise.all(
        coinEntries.map(async (entry) => {
          let username = `User ${entry.userId.slice(-4)}`;
          if (client) {
            try {
              const user = await client.users.fetch(entry.userId);
              username = user.username;
            } catch {}
          }
          return { username, coins: entry.coins };
        })
      );

      res.render("index", {
        stats: {
          grupos: grupos || 0,
          usuarios: usuarios || 0,
          diasOnline,
          filasCriadas: filasCriadas || 0,
          comandosUsados: comandosUsados || 0,
        },
        filasModos: {
          mob: filasMob || 0,
          emu: filasEmu || 0,
          misto: filasMisto || 0,
        },
        topCoins,
        botOnline,
      });
    } catch (err) {
      console.error("Dashboard error:", err);
      res.status(500).send("Erro ao carregar dashboard");
    }
  });

  // Active queues page
  app.get("/filas", async (req, res) => {
    const queues = Array.from(activeQueues.values()).map((q) => ({
      ...q,
      playersCount: q.players.length,
      playerNames: q.players.map((p) => p.tag || p.id).join(", ") || "—",
      createdAgo: Math.floor((Date.now() - q.createdAt) / 60000) + " min atrás",
    }));

    const botOnline = client ? client.ws.status === 0 : false;
    res.render("filas", { queues, botOnline });
  });

  // Keep-alive ping
  app.get("/ping", (req, res) => res.send("pong"));

  app.listen(port, () => {
    console.log(`🌐 Dashboard rodando na porta ${port}`);
  });
}
