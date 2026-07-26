import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  EmbedBuilder,
} from "discord.js";
import db from "../db.js";

export const data = new SlashCommandBuilder()
  .setName("ticket")
  .setDescription("Abre um ticket de suporte")
  .addStringOption((option) =>
    option
      .setName("motivo")
      .setDescription("Descreva o motivo do seu ticket")
      .setRequired(true)
  );

export async function execute(interaction) {
  const motivo = interaction.options.getString("motivo");
  const guild = interaction.guild;
  const user = interaction.user;

  await db.add("stats.comandosUsados", 1);

  if (!guild) {
    return await interaction.reply({
      content: "Este comando só pode ser usado em um servidor.",
      ephemeral: true,
    });
  }

  const channelName = `nuxria-ticket-${user.username
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")}`;

  // Check if ticket already open
  const existing = guild.channels.cache.find(
    (ch) => ch.name === channelName
  );
  if (existing) {
    return await interaction.reply({
      content: `Você já tem um ticket aberto: <#${existing.id}>`,
      ephemeral: true,
    });
  }

  // Find staff role (tries common names)
  const staffRole =
    guild.roles.cache.find(
      (r) =>
        r.name.toLowerCase().includes("staff") ||
        r.name.toLowerCase().includes("mod") ||
        r.name.toLowerCase().includes("admin")
    ) || null;

  const permissionOverwrites = [
    {
      id: guild.roles.everyone.id,
      deny: [PermissionFlagsBits.ViewChannel],
    },
    {
      id: user.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
      ],
    },
  ];

  if (staffRole) {
    permissionOverwrites.push({
      id: staffRole.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.ManageMessages,
      ],
    });
  }

  try {
    const channel = await guild.channels.create({
      name: channelName,
      type: ChannelType.GuildText,
      permissionOverwrites,
      topic: `Ticket de ${user.tag} | Motivo: ${motivo}`,
    });

    const embed = new EmbedBuilder()
      .setColor("#FFD700")
      .setTitle("🎫 Ticket Aberto")
      .setDescription(
        `Olá <@${user.id}>! Seu ticket foi criado com sucesso.\n\n**Motivo:** ${motivo}\n\nAguarde, a staff irá te atender em breve.`
      )
      .setFooter({ text: "NUXRIA BOT" })
      .setTimestamp();

    await channel.send({ embeds: [embed] });

    await interaction.reply({
      content: `✅ Ticket criado! Acesse: <#${channel.id}>`,
      ephemeral: true,
    });
  } catch (err) {
    console.error("Erro ao criar ticket:", err);
    await interaction.reply({
      content:
        "❌ Não foi possível criar o ticket. Verifique as permissões do bot.",
      ephemeral: true,
    });
  }
}
