const axios = require('axios');
const cheerio = require('cheerio');

async function test() {
    const { data } = await axios.get('https://truemmo.com.br/?module=vending&action=index&search=909', {
        headers: { "User-Agent": "Mozilla/5.0" }
    });
    const $ = cheerio.load(data);
    $('.mkt-history-box').each((i, box) => {
        const titleTag = $(box).find('.mkt-history-box-title span').first();
        const currencyType = titleTag.length ? titleTag.text().trim() : "UNKNOWN";
        const rows = $(box).find('table tbody tr').toArray().reverse();
        console.log(`--- ${currencyType} ---`);
        rows.forEach(row => {
            const cols = $(row).find('td');
            if (cols.length >= 4) {
                console.log($(cols[0]).text().trim(), $(cols[2]).text().trim());
            }
        });
    });
}

test();
