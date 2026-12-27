import { Product, IProduct } from '../models/Product.js';
import { Category, ICategory } from '../models/Category.js';
import { enrichProductsList } from './promotionService.js';
import { escapeHtml } from '../utils/sanitize.js';

// ==========================================
// 1. INDIAN GROCERY SYNONYM & TRANSLITERATION DICTIONARY
// ==========================================
export const HINDI_HINGLISH_SYNONYMS: Record<string, string[]> = {
  // Dairy & Breakfast
  doodh: ['milk', 'amul'],
  dhoodh: ['milk', 'amul'],
  dhudh: ['milk', 'amul'],
  dud: ['milk', 'amul'],
  dood: ['milk', 'amul'],
  milk: ['doodh', 'toned milk', 'cow milk'],
  makkhan: ['butter', 'amul'],
  makhan: ['butter', 'amul'],
  maska: ['butter'],
  butter: ['makkhan', 'makhan', 'amul'],
  dahi: ['curd', 'yogurt'],
  curd: ['dahi', 'yogurt'],
  paneer: ['cottage cheese', 'malai paneer'],
  anda: ['egg', 'eggs'],
  ande: ['eggs', 'egg'],
  egg: ['anda', 'brown eggs'],
  eggs: ['ande', 'brown eggs'],
  pao: ['bread'],
  pav: ['bread'],
  bread: ['pao', 'pav', 'loaf', 'wheat bread'],

  // Staples, Flours, Grains, Pulses
  atta: ['aata', 'wheat flour', 'chakki atta'],
  aata: ['atta', 'wheat flour', 'chakki'],
  gehu: ['wheat', 'atta'],
  gehun: ['wheat', 'atta'],
  flour: ['atta', 'maida'],
  chawal: ['rice', 'basmati', 'pulao'],
  chaval: ['rice', 'basmati'],
  chaawal: ['rice', 'basmati'],
  rice: ['chawal', 'basmati'],
  basmati: ['basmathi', 'rice', 'india gate'],
  basmathi: ['basmati', 'rice'],
  dal: ['daal', 'toor dal', 'pulses', 'lentils'],
  daal: ['dal', 'toor dal', 'pulses', 'lentils'],
  toor: ['arhar', 'toor dal'],
  arhar: ['toor dal', 'dal'],
  moong: ['mung', 'moong dal'],
  chana: ['chickpeas', 'chhole', 'gram'],
  chole: ['chana', 'chickpeas'],
  chhole: ['chana', 'chickpeas'],
  besan: ['gram flour', 'chana flour'],
  chini: ['sugar', 'cheeni', 'madhur'],
  cheeni: ['sugar', 'chini', 'madhur'],
  shakar: ['sugar', 'jaggery'],
  sugar: ['chini', 'cheeni', 'madhur'],
  namak: ['salt', 'tata salt'],
  salt: ['namak', 'tata salt'],
  suji: ['semolina', 'rawa'],
  sooji: ['semolina', 'rawa'],
  rawa: ['suji', 'sooji', 'semolina'],

  // Oils, Ghee & Spices
  tel: ['oil', 'cooking oil', 'sunflower oil', 'mustard oil', 'fortune'],
  tail: ['oil', 'cooking oil'],
  oil: ['tel', 'sunflower oil', 'mustard oil', 'cooking oil'],
  ghee: ['desi ghee', 'bilona ghee'],
  sarso: ['mustard', 'kachi ghani'],
  sarson: ['mustard', 'kachi ghani'],
  mirch: ['chilli', 'mirchi', 'red chilli'],
  mirchi: ['chilli', 'green chilli'],
  haldi: ['turmeric'],
  dhaniya: ['coriander'],
  jeera: ['cumin'],
  zeera: ['cumin'],
  masala: ['spices', 'garam masala'],

  // Vegetables & Fruits
  aloo: ['potato', 'potatoes', 'batata'],
  alu: ['potato', 'potatoes'],
  batata: ['potato', 'potatoes'],
  potato: ['aloo', 'alu'],
  potatoes: ['aloo', 'alu'],
  pyaz: ['onion', 'onions', 'kanda'],
  pyaaz: ['onion', 'onions', 'kanda'],
  kanda: ['onion', 'onions'],
  onion: ['pyaz', 'pyaaz'],
  onions: ['pyaz', 'pyaaz'],
  tamatar: ['tomato', 'tomatoes'],
  tomato: ['tamatar'],
  tomatoes: ['tamatar'],
  adrak: ['ginger'],
  lahsun: ['garlic'],
  lehsun: ['garlic'],
  nimbu: ['lemon', 'lime'],
  lemon: ['nimbu'],
  kela: ['banana', 'bananas'],
  banana: ['kela'],
  bananas: ['kela'],
  seb: ['apple', 'apples'],
  apple: ['seb'],
  apples: ['seb'],

  // Snacks, Beverages & Instant Foods
  chai: ['tea', 'tata tea', 'black tea'],
  chaay: ['tea', 'tata tea'],
  tea: ['chai', 'tata tea', 'black tea'],
  coffee: ['nescafe', 'instant coffee'],
  colddrink: ['coca-cola', 'coke', 'soft drink', 'soda'],
  coke: ['coca-cola', 'cok', 'cold drink', 'soft drink'],
  cok: ['coca-cola', 'coke', 'soft drink'],
  cola: ['coca-cola', 'coke'],
  soda: ['cold drink', 'coca-cola', 'soft drink'],
  maggie: ['maggi', 'noodles', 'instant noodles'],
  maggi: ['maggie', 'noodles', 'instant noodles'],
  noodles: ['maggi', 'maggie', 'instant noodles'],
  biscuit: ['biscuits', 'cookies', 'britannia'],
  biscuits: ['biscuit', 'cookies', 'britannia'],
  biskoot: ['biscuit', 'biscuits'],
  namkeen: ['bhujia', 'sev', 'chips', 'snacks', 'haldiram'],
  bhujia: ['namkeen', 'sev', 'haldiram'],
  chips: ['lays', 'wafers', 'crisps'],
  chocolate: ['dairy milk', 'cadbury', 'silk'],

  // Cleaning & Household
  surf: ['surf excel', 'detergent', 'washing powder'],
  sabun: ['soap', 'detergent', 'surf excel'],
  surfexel: ['surf excel', 'detergent'],
  detergent: ['surf excel', 'washing powder'],
  dishwash: ['vim', 'dishwash gel'],
  cleaner: ['lizol', 'surface cleaner'],
};

// ==========================================
// 2. FUZZY STRING DISTANCE (DAMERAU-LEVENSHTEIN)
// ==========================================
export function damerauLevenshteinDistance(source: string, target: string): number {
  const s = source.toLowerCase().trim();
  const t = target.toLowerCase().trim();

  if (s === t) return 0;
  if (s.length === 0) return t.length;
  if (t.length === 0) return s.length;

  const d: number[][] = [];
  const sLen = s.length;
  const tLen = t.length;

  for (let i = 0; i <= sLen; i++) {
    d[i] = [i];
  }
  for (let j = 0; j <= tLen; j++) {
    d[0][j] = j;
  }

  for (let i = 1; i <= sLen; i++) {
    for (let j = 1; j <= tLen; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      d[i][j] = Math.min(
        d[i - 1][j] + 1, // deletion
        d[i][j - 1] + 1, // insertion
        d[i - 1][j - 1] + cost // substitution
      );

      // Transposition
      if (i > 1 && j > 1 && s[i - 1] === t[j - 2] && s[i - 2] === t[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }

  return d[sLen][tLen];
}

/**
 * Checks if query token fuzzily matches a candidate word with adaptive tolerance
 */
export function isFuzzyMatch(
  token: string,
  candidateWord: string
): { matches: boolean; distance: number } {
  const t = token.toLowerCase();
  const c = candidateWord.toLowerCase();

  if (t === c) return { matches: true, distance: 0 };
  if (c.startsWith(t)) return { matches: true, distance: 0 };

  const dist = damerauLevenshteinDistance(t, c);

  // Conservative rules:
  // length 2-3: maxEdits = 1 only if target is >= 3
  // length 4-6: maxEdits = 1
  // length >= 7: maxEdits = 2
  let maxAllowed = 1;
  if (t.length <= 3) {
    maxAllowed = 1;
  } else if (t.length >= 7) {
    maxAllowed = 2;
  }

  return {
    matches: dist <= maxAllowed && Math.abs(t.length - c.length) <= maxAllowed,
    distance: dist,
  };
}

// ==========================================
// 3. CANDIDATE TERM EXPANSION & CORRECTION
// ==========================================
export interface QueryAnalysis {
  originalQuery: string;
  normalizedQuery: string;
  cleanNoSpaces: string;
  tokens: string[];
  expandedTerms: string[];
  suggestedCorrection?: string;
}

export function analyzeSearchQuery(rawQuery: string): QueryAnalysis {
  const original = String(rawQuery || '').trim();
  const normalized = original
    .toLowerCase()
    .replace(/[^\w\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const cleanNoSpaces = normalized.replace(/[\s-]+/g, '');
  const tokens = normalized.split(/\s+/).filter(Boolean);

  const expandedSet = new Set<string>();
  expandedSet.add(normalized);

  let suggestedCorrection: string | undefined;

  // Space-missing checks (e.g. "amulbuter" -> "amul butter", "surfexel" -> "surf excel")
  if (cleanNoSpaces === 'amulbuter' || cleanNoSpaces === 'amulbutter') {
    suggestedCorrection = 'Amul Butter';
    expandedSet.add('amul butter');
    expandedSet.add('amul');
    expandedSet.add('butter');
  } else if (cleanNoSpaces === 'surfexel' || cleanNoSpaces === 'surfexcel') {
    suggestedCorrection = 'Surf Excel';
    expandedSet.add('surf excel');
    expandedSet.add('surf');
    expandedSet.add('detergent');
  } else if (cleanNoSpaces === 'basmathirice' || cleanNoSpaces === 'basmatirice') {
    suggestedCorrection = 'Basmati Rice';
    expandedSet.add('basmati rice');
    expandedSet.add('basmati');
    expandedSet.add('rice');
  }

  // Token-by-token synonym and transliteration expansion
  for (const token of tokens) {
    expandedSet.add(token);

    // Direct lookup in Hindi/Hinglish dictionary
    if (HINDI_HINGLISH_SYNONYMS[token]) {
      for (const syn of HINDI_HINGLISH_SYNONYMS[token]) {
        expandedSet.add(syn);
      }
      const englishDirectWords = new Set([
        'milk', 'butter', 'bread', 'eggs', 'egg', 'oil', 'sugar', 'salt', 'rice',
        'tea', 'coffee', 'chips', 'chocolate', 'soap', 'apple', 'banana', 'potato',
        'onion', 'tomato', 'water', 'juice', 'biscuit', 'noodles', 'flour', 'pulses',
      ]);
      if (!suggestedCorrection && !englishDirectWords.has(token) && HINDI_HINGLISH_SYNONYMS[token][0]) {
        // e.g. "dhoodh" -> suggest "Milk" (never auto-correct valid English words like "milk" -> "Doodh")
        const primary = HINDI_HINGLISH_SYNONYMS[token][0];
        suggestedCorrection = primary.charAt(0).toUpperCase() + primary.slice(1);
      }
    }

    // Fuzzy check against dictionary keys (e.g. "mlik" -> "milk", "suger" -> "sugar", "brad" -> "bread", "cok" -> "coke")
    for (const [key, synonyms] of Object.entries(HINDI_HINGLISH_SYNONYMS)) {
      const fuzzy = isFuzzyMatch(token, key);
      if (fuzzy.matches) {
        expandedSet.add(key);
        for (const s of synonyms) {
          expandedSet.add(s);
        }
        if (!suggestedCorrection) {
          const cap = key.charAt(0).toUpperCase() + key.slice(1);
          suggestedCorrection = cap;
        }
      }
    }
  }

  return {
    originalQuery: original,
    normalizedQuery: normalized,
    cleanNoSpaces,
    tokens,
    expandedTerms: Array.from(expandedSet),
    suggestedCorrection,
  };
}

// ==========================================
// 4. RELEVANCE SCORING ENGINE
// ==========================================
export interface ScoredProduct {
  product: IProduct;
  score: number;
  matchReasons: string[];
}

export function scoreProductForQuery(
  product: IProduct,
  categoryDoc: ICategory | null,
  analysis: QueryAnalysis
): ScoredProduct {
  let score = 0;
  const matchReasons: string[] = [];

  const prodName = product.name.toLowerCase();
  const prodNameClean = prodName.replace(/[\s-]+/g, '');
  const brand = (product.brand || '').toLowerCase();
  const desc = (product.description || '').toLowerCase();
  const keywords = (product.searchKeywords || []).map((k) => k.toLowerCase());
  const aliases = (product.aliases || []).map((a) => a.toLowerCase());
  const catName = categoryDoc ? categoryDoc.name.toLowerCase() : '';
  const catSlug = categoryDoc ? categoryDoc.slug.toLowerCase() : '';
  const catAliases = categoryDoc ? (categoryDoc.aliases || []).map((a) => a.toLowerCase()) : [];

  const nameWords = prodName.replace(/[^\w\s]/g, ' ').split(/\s+/).filter(Boolean);

  const { normalizedQuery, cleanNoSpaces, tokens, expandedTerms } = analysis;

  // 1. EXACT PRODUCT NAME MATCH (Highest priority)
  if (prodName === normalizedQuery) {
    score += 1500;
    matchReasons.push('Exact product name match');
  } else if (prodName.startsWith(normalizedQuery)) {
    score += 650;
    matchReasons.push('Product name starts with query');
  }

  // 2. SPACE-CONCATENATED EXACT MATCH (e.g. "amulbuter" matches "amulbutter" from Amul Butter)
  if (cleanNoSpaces.length >= 4) {
    if (prodNameClean.includes(cleanNoSpaces)) {
      score += 600;
      matchReasons.push('Concatenated name match');
    } else {
      // Fuzzy match without spaces (e.g. amulbuter vs amulbutter)
      const d = damerauLevenshteinDistance(cleanNoSpaces, prodNameClean.slice(0, cleanNoSpaces.length + 2));
      if (d <= 2) {
        score += 480 - d * 50;
        matchReasons.push('Typo-tolerant concatenated match');
      }
    }
  }

  // 3. EXACT BRAND MATCH & MULTI-WORD QUERY
  if (brand && normalizedQuery.includes(brand)) {
    score += 550;
    matchReasons.push(`Brand match: ${product.brand}`);
  }

  // 4. TOKEN MATCHES (Word-level check)
  let matchedTokensCount = 0;
  for (const token of tokens) {
    let tokenMatched = false;

    // Check exact word in product name
    if (nameWords.includes(token)) {
      score += 260;
      tokenMatched = true;
    } else if (nameWords.some((w) => w.startsWith(token))) {
      score += 180;
      tokenMatched = true;
    } else if (brand && (brand === token || brand.includes(token))) {
      score += 240;
      tokenMatched = true;
    } else if (keywords.some((k) => k === token || k.includes(token))) {
      score += 160;
      tokenMatched = true;
    } else if (aliases.some((a) => a === token || a.includes(token))) {
      score += 190;
      tokenMatched = true;
    } else if (catName.includes(token) || catSlug.includes(token) || catAliases.includes(token)) {
      score += 140;
      tokenMatched = true;
    }

    // Fuzzy word match in name or brand (e.g. "mlik" -> "milk", "suger" -> "sugar", "brad" -> "bread")
    if (!tokenMatched) {
      for (const word of nameWords) {
        const fuzzy = isFuzzyMatch(token, word);
        if (fuzzy.matches) {
          score += Math.max(100, 200 - fuzzy.distance * 50);
          matchReasons.push(`Fuzzy word match (${token} ~ ${word})`);
          tokenMatched = true;
          break;
        }
      }
    }

    if (!tokenMatched && brand) {
      const fuzzyBrand = isFuzzyMatch(token, brand);
      if (fuzzyBrand.matches) {
        score += Math.max(100, 220 - fuzzyBrand.distance * 50);
        matchReasons.push(`Fuzzy brand match (${token} ~ ${brand})`);
        tokenMatched = true;
      }
    }

    if (tokenMatched) {
      matchedTokensCount++;
    }
  }

  // If ALL tokens in query matched the product
  if (tokens.length > 1 && matchedTokensCount === tokens.length) {
    score += 350;
    matchReasons.push('All search terms matched');
  }

  // 5. EXPANDED TERMS & SYNONYMS (Hinglish / Indian terminology)
  for (const exp of expandedTerms) {
    if (exp === normalizedQuery) continue;

    if (nameWords.includes(exp)) {
      score += 220;
      matchReasons.push(`Synonym matched in title (${exp})`);
    } else if (keywords.includes(exp) || aliases.includes(exp)) {
      score += 180;
      matchReasons.push(`Synonym matched in keywords (${exp})`);
    } else if (catName.includes(exp) || catAliases.includes(exp)) {
      score += 130;
      matchReasons.push(`Synonym matched category (${exp})`);
    }
  }

  // 6. DESCRIPTION MATCH (lower weight)
  if (desc && tokens.some((t) => desc.includes(t))) {
    score += 50;
  }

  // 7. AVAILABILITY & POPULARITY MERCHANDISING ADJUSTMENTS
  if (score > 0) {
    // In-stock preference
    if (product.stockQuantity > 0) {
      score += 50;
    } else {
      score -= 30; // Out of stock items slightly deprioritized but never excluded if relevant
    }

    // Popularity tie-breaker (modest boost so relevance remains king)
    if (product.isPopular) {
      score += 25;
    }
    if (product.isDailyEssential) {
      score += 15;
    }
  }

  return {
    product,
    score,
    matchReasons,
  };
}

// ==========================================
// 5. SEARCH EXECUTION ENGINE
// ==========================================
export interface SearchExecutionOptions {
  query: string;
  category?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  sort?: string;
  page?: number;
  limit?: number;
}

export interface SearchExecutionResult {
  query: string;
  normalizedQuery: string;
  correctedQuery?: string;
  didYouMean?: string;
  products: any[];
  total: number;
  availableBrands: string[];
  availableCategories: { _id: string; name: string; slug: string; count: number }[];
  priceRange: { min: number; max: number };
  pagination: {
    page: number;
    limit: number;
    pages: number;
    total: number;
  };
}

export async function executeIntelligentSearch(
  options: SearchExecutionOptions
): Promise<SearchExecutionResult> {
  const {
    query: rawQuery,
    category,
    brand: filterBrand,
    minPrice,
    maxPrice,
    inStock,
    sort = 'relevance',
    page = 1,
    limit = 20,
  } = options;

  const analysis = analyzeSearchQuery(rawQuery);
  const { normalizedQuery, tokens, expandedTerms } = analysis;

  // 1. Fetch active categories for category-based scoring & filtering
  const allCategories = await Category.find({ isActive: true }).lean();
  const categoryMap = new Map<string, ICategory>();
  allCategories.forEach((c) => {
    categoryMap.set(c._id.toString(), c as unknown as ICategory);
    categoryMap.set(c.slug, c as unknown as ICategory);
  });

  // 2. Base MongoDB Query Filter
  const baseQuery: Record<string, any> = { isActive: true };

  // Category filter
  if (category) {
    const targetCat = categoryMap.get(category);
    if (targetCat) {
      baseQuery.category = targetCat._id;
    }
  }

  // In-stock filter
  if (inStock) {
    baseQuery.stockQuantity = { $gt: 0 };
  }

  // Price filtering
  if (typeof minPrice === 'number' || typeof maxPrice === 'number') {
    baseQuery.sellingPrice = {};
    if (typeof minPrice === 'number') baseQuery.sellingPrice.$gte = minPrice;
    if (typeof maxPrice === 'number') baseQuery.sellingPrice.$lte = maxPrice;
  }

  // Brand filter
  if (filterBrand) {
    baseQuery.brand = { $regex: new RegExp(`^${filterBrand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') };
  }

  // 3. Try MongoDB Atlas Search pipeline if configured on collection
  let candidateProducts: any[] = [];
  let atlasSearchSucceeded = false;

  if (normalizedQuery.length >= 2) {
    try {
      // Atlas Search pipeline definition
      const atlasPipeline: any[] = [
        {
          $search: {
            index: 'products_search',
            compound: {
              should: [
                {
                  autocomplete: {
                    query: normalizedQuery,
                    path: 'name',
                    fuzzy: { maxEdits: 1, prefixLength: 1 },
                  },
                },
                {
                  autocomplete: {
                    query: normalizedQuery,
                    path: 'brand',
                    fuzzy: { maxEdits: 1 },
                  },
                },
                {
                  text: {
                    query: expandedTerms.join(' '),
                    path: 'searchKeywords',
                    fuzzy: { maxEdits: 1 },
                  },
                },
                {
                  text: {
                    query: normalizedQuery,
                    path: 'name',
                    score: { boost: { value: 5 } },
                  },
                },
              ],
            },
          },
        },
        { $match: baseQuery },
        { $limit: 250 },
      ];

      candidateProducts = await Product.aggregate(atlasPipeline);
      if (candidateProducts && candidateProducts.length > 0) {
        atlasSearchSucceeded = true;
      }
    } catch {
      // Atlas Search index not created or offline; fallback smoothly
      atlasSearchSucceeded = false;
    }
  }

  // 4. Fallback: Intelligent In-Memory / Indexed Search Engine
  if (!atlasSearchSucceeded) {
    // Broad candidate query: get active products matching category/price
    // Since grocery catalogs typically range from 50 to 5,000 SKUs,
    // in-memory scoring with pre-filtered candidates is sub-15ms fast and 100% reliable
    candidateProducts = await Product.find(baseQuery)
      .populate('category', 'name slug icon aliases')
      .lean();
  } else {
    // Populate categories on Atlas candidates
    await Product.populate(candidateProducts, {
      path: 'category',
      select: 'name slug icon aliases',
    });
  }

  // 5. Score every candidate product
  const scoredList: ScoredProduct[] = [];

  for (const prod of candidateProducts) {
    const catId = typeof prod.category === 'object' && prod.category ? prod.category._id?.toString() : String(prod.category || '');
    const catDoc = categoryMap.get(catId) || null;

    if (!normalizedQuery) {
      // Empty search: default relevance is 100
      scoredList.push({ product: prod, score: 100, matchReasons: ['All products'] });
      continue;
    }

    const scored = scoreProductForQuery(prod as IProduct, catDoc, analysis);
    if (scored.score > 0) {
      scoredList.push(scored);
    }
  }

  // 6. Sort results
  if (sort === 'price-asc') {
    scoredList.sort((a, b) => a.product.sellingPrice - b.product.sellingPrice);
  } else if (sort === 'price-desc') {
    scoredList.sort((a, b) => b.product.sellingPrice - a.product.sellingPrice);
  } else if (sort === 'popular') {
    scoredList.sort((a, b) => (b.product.isPopular ? 1 : 0) - (a.product.isPopular ? 1 : 0) || b.score - a.score);
  } else {
    // Default: Sort strictly by computed relevance score!
    scoredList.sort((a, b) => b.score - a.score);
  }

  const total = scoredList.length;

  // 7. Dynamic Faceting & Filter Aggregation
  const brandsSet = new Set<string>();
  const catCountMap = new Map<string, { _id: string; name: string; slug: string; count: number }>();
  let minP = Infinity;
  let maxP = 0;

  for (const item of scoredList) {
    const p = item.product;
    if (p.brand && p.brand.trim()) {
      brandsSet.add(p.brand.trim());
    }
    if (p.sellingPrice < minP) minP = p.sellingPrice;
    if (p.sellingPrice > maxP) maxP = p.sellingPrice;

    if (p.category && typeof p.category === 'object') {
      const catObj = p.category as any;
      const cId = catObj._id ? catObj._id.toString() : '';
      if (cId) {
        const existing = catCountMap.get(cId);
        if (existing) {
          existing.count++;
        } else {
          catCountMap.set(cId, {
            _id: cId,
            name: catObj.name || 'Grocery',
            slug: catObj.slug || '',
            count: 1,
          });
        }
      }
    }
  }

  const availableBrands = Array.from(brandsSet).sort();
  const availableCategories = Array.from(catCountMap.values()).sort((a, b) => b.count - a.count);
  const priceRange = {
    min: minP === Infinity ? 0 : minP,
    max: maxP,
  };

  // 8. Pagination Slice
  const pageNum = Math.max(1, page);
  const limitNum = Math.min(100, Math.max(1, limit));
  const skip = (pageNum - 1) * limitNum;
  const paginatedRaw = scoredList.slice(skip, skip + limitNum).map((s) => s.product);

  // Enrich with active promotions (deals, badges, discounts)
  const enrichedProducts = await enrichProductsList(paginatedRaw);

  const totalPages = Math.ceil(total / limitNum) || 1;

  // 9. Determine Did You Mean / Corrected Query
  let didYouMean: string | undefined;
  let correctedQuery: string | undefined;

  if (analysis.suggestedCorrection && analysis.suggestedCorrection.toLowerCase() !== normalizedQuery) {
    correctedQuery = analysis.suggestedCorrection;
    didYouMean = analysis.suggestedCorrection;
  } else if (total > 0 && scoredList[0].score > 0) {
    // If top match has a distinct brand or product name and edit distance > 0
    const topProd = scoredList[0].product;
    const topNameWords = topProd.name.split(/\s+/);
    for (const t of tokens) {
      for (const w of topNameWords) {
        const f = isFuzzyMatch(t, w);
        if (f.matches && f.distance > 0) {
          didYouMean = topProd.name;
          break;
        }
      }
    }
  }

  return {
    query: rawQuery,
    normalizedQuery,
    correctedQuery,
    didYouMean,
    products: enrichedProducts,
    total,
    availableBrands,
    availableCategories,
    priceRange,
    pagination: {
      page: pageNum,
      limit: limitNum,
      pages: totalPages,
      total,
    },
  };
}

// ==========================================
// 6. FAST SEARCH SUGGESTIONS FOR DROPDOWN
// ==========================================
export interface SearchSuggestionItem {
  id: string;
  name: string;
  slug: string;
  brand?: string;
  image: string;
  sellingPrice: number;
  mrp: number;
  unit: string;
  inStock: boolean;
  categoryName?: string;
  categorySlug?: string;
  highlightedName: string; // HTML-safe highlighted substring
}

export interface SearchSuggestionsResult {
  query: string;
  correctedQuery?: string;
  suggestions: SearchSuggestionItem[];
  matchingCategories: { _id: string; name: string; slug: string }[];
  brandSuggestions: string[];
}

export async function getFastSearchSuggestions(
  rawQuery: string,
  limit: number = 6
): Promise<SearchSuggestionsResult> {
  const cleanQuery = String(rawQuery || '').trim();
  if (cleanQuery.length < 1) {
    return {
      query: cleanQuery,
      suggestions: [],
      matchingCategories: [],
      brandSuggestions: [],
    };
  }

  const result = await executeIntelligentSearch({
    query: cleanQuery,
    page: 1,
    limit: limit,
  });

  const suggestions: SearchSuggestionItem[] = result.products.map((p: any) => {
    // Highlight matching token in product name
    const name = p.name;
    const lowerName = name.toLowerCase();
    const queryTerm = cleanQuery.toLowerCase();
    let highlightedName = escapeHtml(name);

    const matchIdx = lowerName.indexOf(queryTerm);
    if (matchIdx !== -1) {
      const before = escapeHtml(name.slice(0, matchIdx));
      const match = escapeHtml(name.slice(matchIdx, matchIdx + queryTerm.length));
      const after = escapeHtml(name.slice(matchIdx + queryTerm.length));
      highlightedName = `${before}<mark class="bg-primary/20 text-primary font-bold rounded-xs px-0.5">${match}</mark>${after}`;
    }

    return {
      id: p._id ? p._id.toString() : '',
      name: p.name,
      slug: p.slug,
      brand: p.brand || '',
      image: p.images && p.images[0] ? p.images[0] : '/images/placeholder.png',
      sellingPrice: p.sellingPrice,
      mrp: p.mrp,
      unit: p.unit,
      inStock: p.stockQuantity > 0,
      categoryName: p.category && typeof p.category === 'object' ? p.category.name : undefined,
      categorySlug: p.category && typeof p.category === 'object' ? p.category.slug : undefined,
      highlightedName,
    };
  });

  return {
    query: cleanQuery,
    correctedQuery: result.correctedQuery || result.didYouMean,
    suggestions,
    matchingCategories: result.availableCategories.slice(0, 4).map((c) => ({
      _id: c._id,
      name: c.name,
      slug: c.slug,
    })),
    brandSuggestions: result.availableBrands.slice(0, 5),
  };
}

// ==========================================
// 7. TRENDING SEARCHES & CATEGORY SHORTCUTS
// ==========================================
export async function getTrendingSearches(): Promise<{
  trending: { label: string; query: string; icon?: string }[];
  popularCategories: { name: string; slug: string; icon?: string }[];
}> {
  const categories = await Category.find({ isActive: true })
    .sort({ displayOrder: 1 })
    .limit(8)
    .lean();

  const trending = [
    { label: 'Fresh Milk', query: 'milk', icon: 'egg_alt' },
    { label: 'Chakki Atta', query: 'atta', icon: 'grain' },
    { label: 'Amul Butter', query: 'amul butter', icon: 'bakery_dining' },
    { label: 'Basmati Rice', query: 'basmati rice', icon: 'rice_bowl' },
    { label: 'Maggi Noodles', query: 'maggi', icon: 'ramen_dining' },
    { label: 'Refined Oil', query: 'cooking oil', icon: 'soup_kitchen' },
    { label: 'Farm Potatoes', query: 'potato', icon: 'nutrition' },
    { label: 'Surf Excel', query: 'surf excel', icon: 'sanitizer' },
    { label: 'Tata Tea', query: 'tea', icon: 'local_cafe' },
    { label: 'Coca-Cola', query: 'coca cola', icon: 'sports_bar' },
  ];

  const popularCategories = categories.map((c) => ({
    name: c.name,
    slug: c.slug,
    icon: c.icon || 'storefront',
  }));

  return {
    trending,
    popularCategories,
  };
}
