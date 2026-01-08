const {
  Client,
  GatewayIntentBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  Events
} = require("discord.js");

const sqlite3 = require("sqlite3").verbose();

const TOKEN = "MTQ1ODgxMjY4NjMyOTQ1MDY3MA.GpkNyg.M0CDzFpT1mNMfEFifvQ_yO6WDlqfSrS14XAtyw";
const CARGO_MEMBRO_ID = "1458241725360246891";
const CANAL_VERIFICACAO_ID = "1458785426767872225";

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

/* ===================== BANCO DE DADOS ===================== */
const db = new sqlite3.Database("./verificados.db");

db.run(`
  CREATE TABLE IF NOT EXISTS verificados (
    user_id TEXT PRIMARY KEY,
    username TEXT,
    account_created TEXT,
    verified_at TEXT,
    guild_id TEXT
  )
`);

/* ===================== BOT READY ===================== */
client.once(Events.ClientReady, () => {
  console.log(`🤖 Online como ${client.user.tag}`);
});

/* ===================== INTERAÇÕES ===================== */
client.on(Events.InteractionCreate, async interaction => {

  /* ===== BOTÃO ===== */
  if (interaction.isButton() && interaction.customId === "verificar") {

    if (interaction.member.roles.cache.has(CARGO_MEMBRO_ID)) {
      return interaction.reply({
        content: "❌ Você já está verificado.",
        ephemeral: true
      });
    }

    const num1 = Math.floor(Math.random() * 10) + 1;
    const num2 = Math.floor(Math.random() * 10) + 1;

    const modal = new ModalBuilder()
      .setCustomId(`captcha_${num1}_${num2}`)
      .setTitle("🔐 Verificação CAPTCHA");

    const input = new TextInputBuilder()
      .setCustomId("resposta")
      .setLabel(`Quanto é ${num1} + ${num2}?`)
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    modal.addComponents(
      new ActionRowBuilder().addComponents(input)
    );

    await interaction.showModal(modal);
  }

  /* ===== MODAL CAPTCHA ===== */
  if (interaction.isModalSubmit() && interaction.customId.startsWith("captcha_")) {
    const [, num1, num2] = interaction.customId.split("_");
    const resposta = interaction.fields.getTextInputValue("resposta");

    if (parseInt(resposta) !== parseInt(num1) + parseInt(num2)) {
      return interaction.reply({
        content: "❌ CAPTCHA incorreto. Tente novamente.",
        ephemeral: true
      });
    }

    const role = interaction.guild.roles.cache.get(CARGO_MEMBRO_ID);
    await interaction.member.roles.add(role);

    db.run(
      `INSERT OR REPLACE INTO verificados VALUES (?, ?, ?, ?, ?)`,
      [
        interaction.user.id,
        interaction.user.tag,
        interaction.user.createdAt.toISOString(),
        new Date().toISOString(),
        interaction.guild.id
      ]
    );

    await interaction.reply({
      content: "✅ Verificação concluída com sucesso!",
      ephemeral: true
    });
  }
});

/* ===================== COMANDO !verificar ===================== */
client.on(Events.MessageCreate, async message => {
  if (message.author.bot) return;
  if (!message.member.permissions.has("Administrator")) return;
  if (message.channel.id !== CANAL_VERIFICACAO_ID) return;
  if (message.content !== "!verificar") return;

  const embed = new EmbedBuilder()
    .setTitle("🔐 Verificação do Servidor")
    .setDescription("Clique no botão abaixo e resolva o CAPTCHA para liberar acesso.")
    .setColor("Green");

  const button = new ButtonBuilder()
    .setCustomId("verificar")
    .setLabel("✅ Verificar")
    .setStyle(ButtonStyle.Success);

  const row = new ActionRowBuilder().addComponents(button);

  await message.channel.send({
    embeds: [embed],
    components: [row]
  });
});

client.login(TOKEN);
