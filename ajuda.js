import { SlashCommandBuilder, EmbedBuilder } from "discord.js";
import db from "../db.js";

export const data = new SlashCommandBuilder()
  .setName("ajuda")
  .setDescription("Lista todos os comandos do NUXRIA BOT");

export async function execute(interaction) {
  await db.add("stats.comandosUsados", 1);

  const embed = new EmbedBuilder()
    .setColor("#FFD700")
    .setTitle("📋 Comandos do NUXRIA BOT")
    .addFields(
      {
        name: "🎮 Sistema de Filas",
        value:
          "`/fila` — Cria uma fila para Free Fire / CF\n**Tipos:** 1x1, 2x2, 3x3, 4x4\n**Modos:** mob (mobile), emu (emulador), misto",
      },
      {
        name: "💰 Sistema de Coins",
        value:
          "`/coins` — Veja seu saldo de coins\n`/daily` — Colete 100 coins por dia",
      },
      {
        name: "🎫 Sistema de Ticket",
        value: "`/ticket` — Abre um ticket de suporte com motivo",
      },
      {
        name: "❓ Outros",
        value: "`/ajuda` — Mostra esta mensagem",
      }
    )
    .setFooter({ text: "NUXRIA BOT" })
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
}
