const { Telegraf } = require("telegraf");
const KeyValueStore = require("./kv.store");
const { message } = require("telegraf/filters");

const bot = new Telegraf("8345226206:AAFnfwOvzbt2ly_7glFKowpsy9wHK9vH0_Y");

const store_react = new KeyValueStore("./data_react.json");

// Initialize (load existing data if any)
store_react.init().then(() => {
  console.log("Data loaded!");
});

const GROUP_A_ID = -5034711920; // group source_learn_eat
const GROUP_B_ID = -5026153743; // public group

// command → file message_id in Group B
const FILE_MAP = {
  send_file_1: 123,
  send_file_2: 456,
};
/**
 * ======================
 * SAFE ASYNC WRAPPER
 * ======================
 */
const safeAsync = (fn) => async (ctx, next) => {
  try {
    await fn(ctx, next);
  } catch (err) {
    console.error("❌ Handler error:", err?.description || err);
    try {
      if (ctx?.answerCbQuery) {
        await ctx.answerCbQuery("⚠️ Something went wrong", {
          show_alert: true,
        });
      }
    } catch (_) {}
  }
};

/**
 * ======================
 * /react COMMAND
 * ======================
 */
bot.command(
  "react",
  safeAsync(async (ctx) => {
    if (ctx.chat.type === "private") {
      return ctx.reply("❌ Use this command inside the group.");
    }

    let entries;
    try {
      entries = await store_react.entries();
    } catch (err) {
      console.error("Store read failed:", err);
      return ctx.reply("⚠️ Unable to load chapters.");
    }

    if (!entries || Object.keys(entries).length === 0) {
      return ctx.reply("📭 No chapters uploaded yet.");
    }

    const inlineKeyboard = Object.entries(entries).map(([chapterKey, meta]) => [
      {
        text: `📘 ${chapterKey.toUpperCase()}`,
        callback_data: `chapter|${chapterKey}|${meta.messageId}`,
      },
    ]);

    await ctx.reply("📚 *Choose a chapter:*", {
      parse_mode: "Markdown",
      reply_markup: {
        inline_keyboard: inlineKeyboard,
      },
    });
  })
);

/**
 * ======================
 * CALLBACK HANDLER
 * ======================
 */
bot.on(
  "callback_query",
  safeAsync(async (ctx) => {
    const data = ctx.callbackQuery?.data;
    if (!data || !data.startsWith("chapter|")) return;

    const [, chapterKey, messageId] = data.split("|");

    if (!chapterKey || !messageId) {
      return ctx.answerCbQuery("❌ Invalid selection", {
        show_alert: true,
      });
    }

    try {
      await ctx.telegram.copyMessage(
        GROUP_B_ID, // target group
        GROUP_A_ID, // source group
        Number(messageId),
        {
          caption: chapterKey,
          parse_mode: undefined,
        }
      );
    } catch (err) {
      console.error("copyMessage failed:", err?.description || err);
      return ctx.answerCbQuery("❌ File not available", {
        show_alert: true,
      });
    }

    await ctx.answerCbQuery(`✅ Sent ${chapterKey.toUpperCase()}`);
  })
);

/**
 * ======================
 * MESSAGE LISTENER
 * ======================
 * Captures uploads using caption:
 * $$upload$$<type>$$<course>$$<fileKey>
 */
bot.on(
  "message",
  safeAsync(async (ctx) => {
    const msg = ctx.message;
    if (!msg) return;

    console.log("Chat ID:", ctx.chat.id);

    const caption = msg.caption;

    if (typeof caption === "string" && caption.includes("$$upload$$")) {
      const parts = caption.split("$$");

      if (parts.length >= 4) {
        const [, type, course, fileKey] = parts;

        if (course === "react" && fileKey) {
          store_react.set(fileKey, {
            messageId: msg.message_id,
            upload_by: msg.from?.username || "unknown",
          });

          try {
            await store_react.save();
            console.log(`✅ Stored ${fileKey}`);
          } catch (err) {
            console.error("Store save failed:", err);
          }
        }
      }
    }

    if (ctx.chat.id === GROUP_B_ID) {
      console.log("Source group message:", msg.message_id);
    }
  })
);

// bot.on("text", async (ctx) => {
//   if (ctx.chat.id !== GROUP_A_ID) return;
//   const text = ctx.message.text.trim();
//   console.log(text);
//   if (!FILE_MAP[text]) return;

//   const user = ctx.from;
//   const mention = user.username
//     ? `@${user.username}`
//     : `[${user.first_name}](tg://user?id=${user.id})`;

//   // forward file
//   await ctx.telegram.forwardMessage(GROUP_A_ID, GROUP_B_ID, FILE_MAP[text]);

//   // mention requester
//   await ctx.reply(`📎 File requested by ${mention}`, {
//     parse_mode: "Markdown",
//   });
// });

bot.launch();

console.log("Bot started");
