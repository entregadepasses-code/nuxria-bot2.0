import {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from "discord.js";
import db from "../db.js";

// In-memory queue storage: messageId -> queue data
export const activeQueues = new Map();

const MAX_PLAYERS = {
  "1x1": 2,
  "2x2": 4,
  "3x3": 6,
  "4x4": 8,
};

const MODE_LABEL = {
  mob: "📱 Mobile",
  emu: "💻 Emulador",
  misto: "🔀 Misto",
};

function buildQueueEmbed(queue) {
  const filled = queue.players.length;
  const max = queue.maxPlayers;
  const playerList =
    queue.players.length > 0
      ? queue.players.map((p) => `<@${p.id}>`).join(", ")
      : "_Nenhum jogador ainda_";

  return new EmbedBuilder()
    .setColor("#FFD700")
    .setTitle(`🎮 Fila ${queue.tipo} — ${MODE_LABEL[queue.modo]}`)
    .addFields(
      { name: "Jogadores", value: `${filled}/${max}`, inline: true },
      { name: "Modo", value: MODE_LABEL[queue.modo], inline: true },
      { name: "Tipo", value: queue.tipo, inline: true },
      { name: "Na fila", value: playerList }
    )
    .setFooter({ text: "NUXRIA BOT • Clique para entrar ou sair" })
    .setTimestamp();
}

function buildQueueButtons(queueId) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`fila_entrar_${queueId}`)
      .setLabel("✅ Entrar")
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId(`fila_sair_${queueId}`)
      .setLabel("❌ Sair")
      .setStyle(ButtonStyle.Danger)
  );
}

export const data = new SlashCommandBuilder()
  .setName("fila")
  .setDescription("Cria uma fila para Free Fire / CF")
  .addStringOption((option) =>
    option
      .setName("tipo")
      .setDescription("Tipo da partida")
      .setRequired(true)
      .addChoices(
        { name: "1x1", value: "1x1" },
        { name: "2x2", value: "2x2" },
        { name: "3x3", value: "3x3" },
        { name: "4x4", value: "4x4" }
      )
  )
  .addStringOption((option) =>
    option
      .setName("modo")
      .setDescription("Modo de jogo")
      .setRequired(true)
      .addChoices(
        { name: "📱 Mobile", value: "mob" },
        { name: "💻 Emulador", value: "emu" },
        { name: "🔀 Misto", value: "misto" }
      )
  );

export async function execute(interaction) {
  const tipo = interaction.options.getString("tipo");
  const modo = interaction.options.getString("modo");
  const maxPlayers = MAX_PLAYERS[tipo];

  await db.add("stats.comandosUsados", 1);
  await db.add("stats.filasCriadas", 1);

  // Track mode stats
  await db.add(`stats.filas_${modo}`, 1);

  const queue = {
    tipo,
    modo,
    maxPlayers,
    players: [],
    channelId: interaction.channelId,
    guildId: interaction.guildId,
    createdAt: Date.now(),
  };

  // Send initial message
  await interaction.reply({
    embeds: [buildQueueEmbed(queue)],
    components: [buildQueueButtons("PLACEHOLDER")],
  });

  const msg = await interaction.fetchReply();
  const queueId = msg.id;
  queue.messageId = queueId;

  activeQueues.set(queueId, queue);

  // Update buttons with real messageId
  await msg.edit({
    embeds: [buildQueueEmbed(queue)],
    components: [buildQueueButtons(queueId)],
  });
}

export async function handleButton(interaction) {
  const [, action, queueId] = interaction.customId.split("_");
  const queue = activeQueues.get(queueId);

  if (!queue) {
    return await interaction.reply({
      content: "❌ Esta fila não existe mais.",
      ephemeral: true,
    });
  }

  const user = { id: interaction.user.id, tag: interaction.user.tag };
  const alreadyIn = queue.players.some((p) => p.id === user.id);

  if (action === "entrar") {
    if (alreadyIn) {
      return await interaction.reply({
        content: "⚠️ Você já está na fila!",
        ephemeral: true,
      });
    }
    if (queue.players.length >= queue.maxPlayers) {
      return await interaction.reply({
        content: "❌ A fila está cheia!",
        ephemeral: true,
      });
    }

    queue.players.push(user);
    await interaction.reply({
      content: `✅ Você entrou na fila **${queue.tipo} ${MODE_LABEL[queue.modo]}**! (${queue.players.length}/${queue.maxPlayers})`,
      ephemeral: true,
    });
  } else if (action === "sair") {
    if (!alreadyIn) {
      return await interaction.reply({
        content: "⚠️ Você não está na fila!",
        ephemeral: true,
      });
    }

    queue.players = queue.players.filter((p) => p.id !== user.id);
    await interaction.reply({
      content: `👋 Você saiu da fila **${queue.tipo} ${MODE_LABEL[queue.modo]}**.`,
      ephemeral: true,
    });
  }

  // Check if queue is full
  if (queue.players.length >= queue.maxPlayers) {
    const mentions = queue.players.map((p) => `<@${p.id}>`).join(" ");
    activeQueues.delete(queueId);

    try {
      const channel = await interaction.client.channels.fetch(queue.channelId);
      const msg = await channel.messages.fetch(queueId);

      await msg.delete();
      await channel.send(
        `🎮 **Fila ${queue.tipo} ${MODE_LABEL[queue.modo]} completa!** Partida iniciando!\n${mentions}`
      );
    } catch (err) {
      console.error("Erro ao finalizar fila:", err);
    }
    return;
  }

  // Update embed
  try {
    const channel = await interaction.client.channels.fetch(queue.channelId);
    const msg = await channel.messages.fetch(queueId);
    await msg.edit({
      embeds: [buildQueueEmbed(queue)],
      components: [buildQueueButtons(queueId)],
    });
  } catch (err) {
    console.error("Erro ao atualizar fila:", err);
  }
}
