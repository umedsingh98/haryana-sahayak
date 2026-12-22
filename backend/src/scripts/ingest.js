import {ingest} from '../services/ingest.js';ingest(process.argv[2]||'data/sources.js').catch(e=>{console.error(e);process.exit(1);});
