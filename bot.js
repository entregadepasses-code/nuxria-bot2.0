import {
  Client,
  GatewayIntentBits,
  Collection,
  REST,
  Routes,
} from "discord.js";
import db from "./db.js";
import * as filaCmd from "./commands/fila.js";
import * as coinsCmd from "./commands/coins.js";
import * as dailyCmd from "./commands/daily.js";
import * as ticketCmd from "./commands/ticket.js";
import * as ajudaCmd from "./commands/ajuda.js";

const TOKEN = process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;

if (!TOKEN || !CLIENT_ID) {
  throw new Error("TOKEN e CLIENT_ID são obrigatórios nas variáveis de ambiente.");
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
  ],
});

// Command collection
client.commands = new Collection();
const commands = [filaCmd, coinsCmd, dailyCmd, ticketCmd, ajudaCmd];
for (const cmd of commands) {
  client.commands.set(cmd.data.name, cmd);
}

// Register slash commands globally
async function deployCommands() {
  const rest = new REST().setToken(TOKEN);
  const commandData = commands.map((c) => c.data.toJSON());
  try {
    console.log("Registrando slash commands...");
    await rest.put(Routes.applicationCommands(CLIENT_ID), { body: commandData });
    console.log("Slash commands registrados com sucesso!");
  } catch (err) {
    console.error("Erro ao registrar commands:", err);
  }
}

client.once("ready", async () => {
  console.log(`✅ Bot online como ${client.user.tag}`);
  await db.set("stats.botOnline", true);

  // Track uptime start
  const existing = await db.get("stats.startTime");
  if (!existing) {
    await db.set("stats.startTime", Date.now());
  }

  await deployCommands();
});

client.on("guildCreate", async () => {
  const count = client.guilds.cache.size;
  await db.set("stats.grupos", count);
});

client.on("guildDelete", async () => {
  const count = client.guilds.cache.size;
  await db.set("stats.grupos", count);
});

client.on("interactionCreate", async (interaction) => {
  // Handle slash commands
  if (interaction.isChatInputCommand()) {
    const command = client.commands.get(interaction.commandName);
    if (!command) return;
    try {
      // Update server/user stats
      const count = client.guilds.cache.size;
      await db.set("stats.grupos", count);

      let userCount = 0;
      client.guilds.cache.forEach((g) => {
        userCount += g.memberCount;
      });
      await db.set("stats.usuarios", userCount);

      await command.execute(interaction);
    } catch (err) {
      console.error(`Erro no comando ${interaction.commandName}:`, err);
      const payload = {
        content: "❌ Ocorreu um erro ao executar o comando.",
        ephemeral: true,
      };
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(payload).catch(() => {});
      } else {
        await interaction.reply(payload).catch(() => {});
      }
    }
    return;
  }

  // Handle buttons (fila)
  if (interaction.isButton()) {
    if (interaction.customId.startsWith("fila_")) {
      await filaCmd.handleButton(interaction).catch(console.error);
    }
  }
});

export function startBot() {
  client.login(TOKEN).catch((err) => {
    console.error("Erro ao fazer login no Discord:", err.message);
    console.error("Bot offline — dashboard ainda disponível.");
    // Don't exit; let the dashboard keep running
  });
  return client;
}

export { client };
