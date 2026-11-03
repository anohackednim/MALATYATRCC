import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pdf = require('pdf-parse');

async function extract() {
  const genelBuffer = fs.readFileSync('genel.pdf');
  const icBuffer = fs.readFileSync('ic.pdf');

  console.log("Parsing genel.pdf...");
  const genelData = await pdf(genelBuffer);
  fs.writeFileSync('genel_tuzuk.txt', genelData.text);

  console.log("Parsing ic.pdf...");
  const icData = await pdf(icBuffer);
  fs.writeFileSync('ic_tuzuk.txt', icData.text);

  console.log("Done extracting!");
}

extract().catch(console.error);
