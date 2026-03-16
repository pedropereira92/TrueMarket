const moment = require('moment'); // Let's check if moment is available, or just do manual parsing.
const str = "11/02 07:17";
const parts = str.match(/(\d{2})\/(\d{2}) (\d{2}):(\d{2})/);
console.log(parts);
