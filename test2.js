const axios = require('axios');
const cheerio = require('cheerio');

async function test() {
    const { data } = await axios.get('https://truemmo.com.br/?module=vending&action=index&search=644', {
        headers: { "User-Agent": "Mozilla/5.0" }
    });
    const $ = cheerio.load(data);
    $('.mkt-history-box').each((i, box) => {
        const title = $(box).find('.mkt-history-box-title span').first().text().trim();
        console.log(`--- ${title} ---`);
        const headers = [];
        $(box).find('table thead th').each((_, th) => {
            headers.push($(th).text().trim());
        });
        console.log(`Headers: ${headers.join(' | ')}`);
        
        const rows = $(box).find('table tbody tr').toArray();
        rows.slice(0, 3).forEach(row => {
            const cols = $(row).find('td');
            if(cols.length >= 4) {
               console.log(`0: ${$(cols[0]).text().trim()} | 1: ${$(cols[1]).text().trim()} | 2: ${$(cols[2]).text().trim()} | 3: ${$(cols[3]).text().trim()}`);
            }
        });
    });
}
test();
