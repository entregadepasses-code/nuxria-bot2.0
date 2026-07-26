import { SlashCommandBuilder, EmbedBuilder } from "discord.js";
import db from "../db.js";

export const data = new SlashCommandBuilder()
  .setName("coins")
  .setDescription("Mostra seu saldo de coins");

export async function execute(interaction) {
  const userId = interaction.user.id;
  const coins = (await db.get(`coins_${userId}`)) ?? 0;

  await db.add("stats.comandosUsados", 1);

  const embed = new EmbedBuilder()
    .setColor("#FFD700")
    .setTitle("💰 Seus Coins")
    .setDescription(`<@${userId}>, você tem **${coins} coins**!`)
    .setFooter({ text: "NUXRIA BOT" })
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
}
