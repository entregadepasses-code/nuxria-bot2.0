import { startBot, client } from "./bot.js";
import { startDashboard } from "./dashboard.js";

const PORT = parseInt(process.env.PORT || "3000", 10);

// Start Discord bot
startBot();

// Start web dashboard (pass client after a short delay so it's initialized)
setTimeout(() => {
  startDashboard(PORT, client);
}, 2000);
