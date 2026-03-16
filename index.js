require('dotenv').config();
const { Client, GatewayIntentBits, AttachmentBuilder, EmbedBuilder } = require('discord.js');
const axios = require('axios');
const cheerio = require('cheerio');

// Configurar Intents do Bot (necessário para ler mensagens no servidor)
const client = new Client({ 
    intents: [
        GatewayIntentBits.Guilds, 
        GatewayIntentBits.GuildMessages, 
        GatewayIntentBits.MessageContent
    ] 
});

const PREFIX = '!';

client.once('ready', () => {
    console.log(`✅ Bot logado com sucesso como ${client.user.tag}`);
    console.log(`Use o comando no Discord: ${PREFIX}buscar <ID_DO_ITEM>`);
});

client.on('messageCreate', async message => {
    // Evita que o bot responda a si mesmo ou a mensagens sem prefixo
    if (message.author.bot || !message.content.startsWith(PREFIX)) return;

    const args = message.content.slice(PREFIX.length).trim().split(/ +/);
    const command = args.shift().toLowerCase();

    if (command === 'buscar') {
        if (!args.length) {
            return message.reply(`🔍 Por favor, informe o ID do item. Exemplo: \`${PREFIX}buscar 909\``);
        }

        const itemId = args[0];
        const loadingMsg = await message.reply(`🔍 Buscando informações para o ID **${itemId}**... (Isso pode levar alguns segundos)`);

        const url = `https://truemmo.com.br/?module=vending&action=index&search=${itemId}`;
        const headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36"
        };

        try {
            const { data } = await axios.get(url, { headers });
            const $ = cheerio.load(data);

            // --- 1. Processar Lojas Abertas ---
            const lojas = [];
            const openshopsCard = $('.mkt-card--openshops');
            
            if (openshopsCard.length > 0) {
                openshopsCard.find('table tbody tr').each((i, row) => {
                    const cols = $(row).find('td');
                    if (cols.length >= 6) {
                        const shopNameTag = $(cols[0]).find('.mkt-shopname');
                        const shopName = shopNameTag.length ? shopNameTag.text().trim() : "Loja Oculta";
                        const price = $(cols[3]).text().trim();
                        const qty = $(cols[4]).text().trim();
                        const currency = $(cols[5]).text().trim();
                        
                        lojas.push(`🏪 **${shopName}** - Qtd: ${qty} - Preço: **${price}** ${currency}`);
                    }
                });
            }

            // --- 2. Processar Histórico de Venda (Zeny e Truecoins) ---
            const combined_history = [];

            const historyCard = $('.mkt-card--history');
            if (historyCard.length > 0) {
                const boxes = historyCard.find('.mkt-history-box');
                boxes.each((i, box) => {
                    const titleTag = $(box).find('.mkt-history-box-title span').first();
                    const currencyType = titleTag.length ? titleTag.text().trim() : "UNKNOWN";
                    
                    if (currencyType.toUpperCase() === 'ZENY' || currencyType.toUpperCase() === 'TRUE POINTS') {
                        const rows = $(box).find('table tbody tr').toArray();
                        rows.forEach(row => {
                            const cols = $(row).find('td');
                            if (cols.length >= 4) {
                                const dateStr = $(cols[0]).text().trim();
                                const priceStr = $(cols[2]).text().trim().replace(/,/g, '');
                                
                                const priceUnitNum = parseFloat(priceStr);
                                
                                if (!isNaN(priceUnitNum)) {
                                    const parts = dateStr.split(' ');
                                    if(parts.length === 2 && parts[0].includes('/') && parts[1].includes(':')) {
                                        const [day, month] = parts[0].split('/');
                                        const [hour, min] = parts[1].split(':');
                                        const type = currencyType.toUpperCase() === 'ZENY' ? 'ZENY' : 'TC';
                                        
                                        combined_history.push({
                                            dateStr,
                                            sortKey: `${month}${day}${hour}${min}`,
                                            type,
                                            price: priceUnitNum
                                        });
                                    }
                                }
                            }
                        });
                    }
                });
            }

            combined_history.sort((a,b) => a.sortKey.localeCompare(b.sortKey));
            
            const allLabels = [...new Set(combined_history.map(x => x.dateStr))];
            
            const prices_zeny = allLabels.map(label => {
                const b = combined_history.find(x => x.dateStr === label && x.type === 'ZENY');
                return b ? b.price : null;
            });
            const prices_tc = allLabels.map(label => {
                const b = combined_history.find(x => x.dateStr === label && x.type === 'TC');
                return b ? b.price : null;
            });
            
            const dates_tc = combined_history.filter(x => x.type === 'TC').map(x => x.dateStr);
            const raw_prices_tc = combined_history.filter(x => x.type === 'TC').map(x => x.price);

            // --- 3. Montar a Resposta ---
            const embed = new EmbedBuilder()
                .setTitle(`Resultados para o Item ID: ${itemId}`)
                .setColor(0x0099FF)
                .setURL(url);

            if (lojas.length > 0) {
                let lojasStr = lojas.slice(0, 10).join('\n'); // Limite de 10 pra evitar embeds muito grandes
                if (lojas.length > 10) {
                    lojasStr += '\n*... e outras lojas.*';
                }
                embed.addFields({ name: "💰 Lojas Abertas", value: lojasStr });
            } else {
                embed.addFields({ name: "💰 Lojas Abertas", value: "Nenhuma lojinha vendendo esse item agora." });
            }

            let fileAttachment = null;

            if (allLabels.length > 0) {
                const datasets = [];
                const yAxes = [];

                if (prices_zeny.some(p => p !== null)) {
                    datasets.push({
                        label: 'Zeny',
                        data: prices_zeny,
                        borderColor: 'rgba(30, 144, 255, 1)',
                        backgroundColor: 'rgba(30, 144, 255, 0.2)',
                        fill: false,
                        yAxisID: 'yZeny',
                        spanGaps: true,
                        tension: 0.1,
                        pointRadius: 5
                    });
                    yAxes.push({
                        id: 'yZeny',
                        type: 'linear',
                        position: 'left',
                        ticks: { fontColor: 'rgba(30, 144, 255, 1)' }
                    });
                }

                if (prices_tc.some(p => p !== null)) {
                    datasets.push({
                        label: 'Truecoins',
                        data: prices_tc,
                        borderColor: 'rgba(255, 159, 64, 1)',
                        backgroundColor: 'rgba(255, 159, 64, 0.2)',
                        fill: false,
                        yAxisID: 'yTC',
                        spanGaps: true,
                        tension: 0.1,
                        pointRadius: 5
                    });
                    const tcAxis = {
                        id: 'yTC',
                        type: 'linear',
                        position: 'right',
                        ticks: { fontColor: 'rgba(255, 159, 64, 1)' }
                    };
                    if (prices_zeny.some(p => p !== null)) {
                        tcAxis.gridLines = { drawOnChartArea: false };
                    }
                    yAxes.push(tcAxis);
                }

                const chartConfig = {
                    type: 'line',
                    data: {
                        labels: allLabels,
                        datasets: datasets
                    },
                    options: {
                        title: {
                            display: true,
                            text: `Histórico de Preços (${itemId})`,
                            fontSize: 18
                        },
                        scales: {
                            xAxes: [{ ticks: { autoSkip: true, maxTicksLimit: 15 } }],
                            yAxes: yAxes
                        }
                    }
                };

                try {
                    const chartResponse = await axios.post('https://quickchart.io/chart', {
                        chart: chartConfig,
                        width: 800,
                        height: 400,
                        backgroundColor: 'white',
                        format: 'png'
                    }, { responseType: 'arraybuffer' });

                    fileAttachment = new AttachmentBuilder(Buffer.from(chartResponse.data, 'binary'), { name: 'chart.png' });
                    embed.setImage('attachment://chart.png');
                } catch (err) {
                    console.error("Erro ao gerar gráfico pela API do QuickChart:", err.message);
                    embed.addFields({ name: "📈 Histórico", value: "Erro temporário ao gerar o gráfico de linhas." });
                }
            } else {
                embed.addFields({ name: "📈 Histórico", value: "Nenhum histórico disponível para gerar gráfico." });
            }

            if (dates_tc.length > 0) {
                const histLines = [];
                const startIndex = Math.max(0, dates_tc.length - 10);
                for(let i = dates_tc.length - 1; i >= startIndex; i--) {
                    histLines.push(`\`${dates_tc[i]}\` - **${raw_prices_tc[i]}** TC`);
                }
                embed.addFields({ name: "🪙 Histórico Recente (Truecoins)", value: histLines.join('\n') });
            }

            // --- 4. Enviar e Limpar ---
            if (fileAttachment) {
                await message.reply({ embeds: [embed], files: [fileAttachment] });
            } else {
                await message.reply({ embeds: [embed] });
            }

            // Ao final exclui o aviso temporário...
            await loadingMsg.delete().catch(() => {});

        } catch (error) {
            console.error("Erro no scraping do site:", error);
            await loadingMsg.edit("❌ Ocorreu um erro ao acessar o site da API/Loja.").catch(() => {});
        }
    }
});

if (!process.env.DISCORD_TOKEN || process.env.DISCORD_TOKEN === 'coloque_seu_token_do_discord_aqui') {
    console.log("🔴 ERRO: Por favor, insira o seu token do Discord dentro do arquivo .env como DISCORD_TOKEN=...");
} else {
    // Liga o bot
    client.login(process.env.DISCORD_TOKEN).catch(err => {
        console.log("🔴 ERRO NO LOGIN: Verifique se o seu Token do .env está correto!");
        console.error(err);
    });
}
