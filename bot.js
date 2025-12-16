const TelegramBot = require('node-telegram-bot-api');
const path = require('path');

// Replace with your actual bot token
const token = 'YOUR_TELEGRAM_BOT_TOKEN';
const bot = new TelegramBot(token, { polling: true });

// Command to send a file
bot.onText(/\/sendfile/, (msg) => {
    const chatId = msg.chat.id;

    // Specify the file you want to send
    const filePath = path.join(__dirname, 'path/to/your/file.ext'); // Change to your file path

    // Send the file
    bot.sendDocument(chatId, filePath, { caption: "Here is your requested file!" })
        .then(() => {
            console.log('File sent successfully');
        })
        .catch((error) => {
            console.error('Error sending file:', error);
        });
});

// Log when the bot starts
console.log('Bot is up and running...');
