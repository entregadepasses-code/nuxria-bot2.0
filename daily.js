import { SlashCommandBuilder, EmbedBuilder } from "discord.js";
import db from "../db.js";

const DAILY_AMOUNT = 100;
const COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24h

export const data = new SlashCommandBuilder()
  .setName("daily")
  .setDescription("Receba 100 coins diariamente");

export async function execute(interaction) {
  const userId = interaction.user.id;
  const key = `daily_${userId}`;
  const lastDaily = await db.get(key);
  const now = Date.now();

  await db.add("stats.comandosUsados", 1);

  if (lastDaily) {
    const diff = now - lastDaily;
    if (diff < COOLDOWN_MS) {
      const remaining = COOLDOWN_MS - diff;
      const hours = Math.floor(remaining / 3600000);
      const minutes = Math.floor((remaining % 3600000) / 60000);
      const seconds = Math.floor((remaining % 60000) / 1000);

      const embed = new EmbedBuilder()
        .setColor("#FF4444")
        .setTitle("⏰ Daily já coletado!")
        .setDescription(
          `Você já pegou seu daily hoje!\n\n**Próximo daily em:** ${hours}h ${minutes}m ${seconds}s`
        )
        .setFooter({ text: "NUXRIA BOT" })
        .setTimestamp();

      return await interaction.reply({ embeds: [embed], ephemeral: true });
    }
  }

  await db.set(key, now);
  await db.add(`coins_${userId}`, DAILY_AMOUNT);
  const newBalance = await db.get(`coins_${userId}`);

  const embed = new EmbedBuilder()
    .setColor("#FFD700")
    .setTitle("🎁 Daily Coletado!")
    .setDescription(
      `<@${userId}> recebeu **${DAILY_AMOUNT} coins**!\n\n**Saldo atual:** ${newBalance} coins`
    )
    .setFooter({ text: "NUXRIA BOT" })
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
}
