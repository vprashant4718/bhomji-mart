import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { executeIntelligentSearch, getFastSearchSuggestions } from '../src/services/searchService.js';
import { initCatalogSearchMetadata } from '../src/services/catalogSearchInit.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const MONGO_URI =
  process.env.MONGO_URI || 'mongodb://localhost:27017/bhomji_mart';

const TEST_CASES = [
  { query: 'amulbuter', expectedMatch: 'Butter' },
  { query: 'amul butter', expectedMatch: 'Butter' },
  { query: 'mlik', expectedMatch: 'Milk' },
  { query: 'brad', expectedMatch: 'Bread' },
  { query: 'suger', expectedMatch: 'Sugar' },
  { query: 'basmathi rice', expectedMatch: 'Basmati Rice' },
  { query: 'maggie', expectedMatch: 'Maggi' },
  { query: 'cok', expectedMatch: 'Coca-Cola' },
  { query: 'aata', expectedMatch: 'Atta' },
  { query: 'dhoodh', expectedMatch: 'Milk' },
  { query: 'chawal', expectedMatch: 'Rice' },
  { query: 'tel', expectedMatch: 'Oil' },
  { query: 'namkeen', expectedMatch: 'Bhujia' },
  { query: 'surfexel', expectedMatch: 'Surf Excel' },
];

async function runTests() {
  console.log('Connecting to MongoDB...');
  await mongoose.connect(MONGO_URI);
  console.log('Connected! Initializing catalog search metadata...');
  await initCatalogSearchMetadata();

  console.log('\n========================================');
  console.log('BHOMJI MART — INTELLIGENT SEARCH TEST SUITE');
  console.log('========================================\n');

  let passed = 0;
  let failed = 0;

  for (const tc of TEST_CASES) {
    const start = Date.now();
    const result = await executeIntelligentSearch({
      query: tc.query,
      page: 1,
      limit: 5,
    });
    const elapsed = Date.now() - start;

    const topProduct = result.products[0];
    const topName = topProduct ? topProduct.name : 'NO RESULTS';
    const topBrand = topProduct?.brand || 'N/A';
    const isMatch = topName.toLowerCase().includes(tc.expectedMatch.toLowerCase()) ||
      (topProduct?.searchKeywords || []).some((kw: string) => kw.toLowerCase().includes(tc.expectedMatch.toLowerCase()));

    const status = isMatch ? '✅ PASS' : '❌ FAIL';
    if (isMatch) passed++;
    else failed++;

    console.log(`${status} [Query: "${tc.query}"] -> Top Hit: "${topName}" (${topBrand}) in ${elapsed}ms`);
    if (result.correctedQuery && result.correctedQuery !== tc.query) {
      console.log(`   ↳ Corrected query: "${result.correctedQuery}"`);
    }
    if (result.didYouMean) {
      console.log(`   ↳ Did you mean: "${result.didYouMean}"`);
    }
  }

  console.log('\n--- Autocomplete Suggestions Test ---');
  const suggestCases = ['amul', 'doodh', 'aata', 'sug'];
  for (const q of suggestCases) {
    const res = await getFastSearchSuggestions(q, 3);
    console.log(`Dropdown for "${q}": ${res.suggestions.length} products found:`,
      res.suggestions.map(s => s.name).join(', ')
    );
  }

  console.log(`\n========================================`);
  console.log(`SUMMARY: ${passed}/${TEST_CASES.length} PASSED (${failed} failed)`);
  console.log(`========================================\n`);

  await mongoose.disconnect();
  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
