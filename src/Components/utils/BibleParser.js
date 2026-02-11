// Comprehensive Bible book names mapping
const BIBLE_BOOKS = {
  // Old Testament
  'genesis': ['genesis', 'gen', 'ge'],
  'exodus': ['exodus', 'exod', 'exo', 'ex'],
  'leviticus': ['leviticus', 'lev', 'le'],
  'numbers': ['numbers', 'num', 'nu'],
  'deuteronomy': ['deuteronomy', 'deut', 'dt'],
  'joshua': ['joshua', 'josh', 'jos'],
  'judges': ['judges', 'judg', 'jdg'],
  'ruth': ['ruth', 'ru'],
  '1 samuel': ['1 samuel', '1 sam', '1sa', 'i samuel', 'i sam'],
  '2 samuel': ['2 samuel', '2 sam', '2sa', 'ii samuel', 'ii sam'],
  '1 kings': ['1 kings', '1 ki', '1kg', 'i kings', 'i ki'],
  '2 kings': ['2 kings', '2 ki', '2kg', 'ii kings', 'ii ki'],
  '1 chronicles': ['1 chronicles', '1 chron', '1ch', 'i chronicles', 'i chron'],
  '2 chronicles': ['2 chronicles', '2 chron', '2ch', 'ii chronicles', 'ii chron'],
  'ezra': ['ezra', 'ezr'],
  'nehemiah': ['nehemiah', 'neh'],
  'esther': ['esther', 'est'],
  'job': ['job', 'jb'],
  'psalms': ['psalms', 'psalm', 'ps', 'psa'],
  'proverbs': ['proverbs', 'prov', 'pr'],
  'ecclesiastes': ['ecclesiastes', 'eccles', 'ec'],
  'song of solomon': ['song of solomon', 'song', 'ss'],
  'isaiah': ['isaiah', 'isa', 'is'],
  'jeremiah': ['jeremiah', 'jer', 'je'],
  'lamentations': ['lamentations', 'lam', 'la'],
  'ezekiel': ['ezekiel', 'ezek', 'eze'],
  'daniel': ['daniel', 'dan', 'da'],
  'hosea': ['hosea', 'hos', 'ho'],
  'joel': ['joel', 'joe'],
  'amos': ['amos', 'am'],
  'obadiah': ['obadiah', 'obad', 'ob'],
  'jonah': ['jonah', 'jon'],
  'micah': ['micah', 'mic'],
  'nahum': ['nahum', 'nah', 'na'],
  'habakkuk': ['habakkuk', 'hab', 'hb'],
  'zephaniah': ['zephaniah', 'zeph', 'zep'],
  'haggai': ['haggai', 'hag', 'hg'],
  'zechariah': ['zechariah', 'zech', 'zec'],
  'malachi': ['malachi', 'mal'],
  
  // New Testament
  'matthew': ['matthew', 'matt', 'mt'],
  'mark': ['mark', 'mk'],
  'luke': ['luke', 'lk'],
  'john': ['john', 'jn'],
  'acts': ['acts', 'ac'],
  'romans': ['romans', 'rom', 'ro'],
  '1 corinthians': ['1 corinthians', '1 cor', '1co', 'i corinthians', 'i cor'],
  '2 corinthians': ['2 corinthians', '2 cor', '2co', 'ii corinthians', 'ii cor'],
  'galatians': ['galatians', 'gal', 'ga'],
  'ephesians': ['ephesians', 'eph'],
  'philippians': ['philippians', 'phil', 'php'],
  'colossians': ['colossians', 'col'],
  '1 thessalonians': ['1 thessalonians', '1 thess', '1th', 'i thessalonians', 'i thess'],
  '2 thessalonians': ['2 thessalonians', '2 thess', '2th', 'ii thessalonians', 'ii thess'],
  '1 timothy': ['1 timothy', '1 tim', '1ti', 'i timothy', 'i tim'],
  '2 timothy': ['2 timothy', '2 tim', '2ti', 'ii timothy', 'ii tim'],
  'titus': ['titus', 'tit', 'ti'],
  'philemon': ['philemon', 'phlm', 'phm'],
  'hebrews': ['hebrews', 'heb'],
  'james': ['james', 'jas', 'jm'],
  '1 peter': ['1 peter', '1 pet', '1pe', 'i peter', 'i pet'],
  '2 peter': ['2 peter', '2 pet', '2pe', 'ii peter', 'ii pet'],
  '1 john': ['1 john', '1 jn', '1jo', 'i john', 'i jn'],
  '2 john': ['2 john', '2 jn', '2jo', 'ii john', 'ii jn'],
  '3 john': ['3 john', '3 jn', '3jo', 'iii john', 'iii jn'],
  'jude': ['jude', 'jud'],
  'revelation': ['revelation', 'rev', 're']
};

// Create reverse lookup for finding canonical names
const createBookLookup = () => {
  const lookup = {};
  Object.entries(BIBLE_BOOKS).forEach(([canonical, variations]) => {
    variations.forEach(variation => {
      lookup[variation.toLowerCase()] = canonical;
    });
  });
  return lookup;
};

const BOOK_LOOKUP = createBookLookup();

// List of Bible books that start with a number (1, 2, or 3)
const NUMBERED_BOOKS = [
  '1 samuel', '2 samuel',
  '1 kings', '2 kings',
  '1 chronicles', '2 chronicles',
  '1 corinthians', '2 corinthians',
  '1 thessalonians', '2 thessalonians',
  '1 timothy', '2 timothy',
  '1 peter', '2 peter',
  '1 john', '2 john', '3 john'
];

// Parse Bible references with support for complex patterns
export const parseBibleReferences = (text) => {
  const references = [];

  // Split by semicolons for multiple distinct references
  const parts = text.split(';');
  let lastBook = '';
  let lastChapter = '';

  parts.forEach(part => {
    const trimmedPart = part.trim();
    if (!trimmedPart) return;

    // Check if this part starts with a numbered book (e.g., "1 Corinthians" or "2 Timothy")
    // This takes precedence over treating the number as a chapter reference
    const startsWithNumberedBook = NUMBERED_BOOKS.some(book => {
      const bookPattern = new RegExp(`^${book.replace(/\s+/g, '\\s+')}\\b`, 'i');
      return bookPattern.test(trimmedPart);
    });

    // Pattern to match: [Book] [Chapter]:[Verses]
    // Handles: "Genesis 1:1", "1:2-5", "2", "Psalms 23:1,4,6"
    const fullReferencePattern = /^(\d*\s*[a-zA-Z]+(?:\s+[a-zA-Z]+)*)\s+(\d+):(.+)$/;
    const chapterOnlyPattern = /^(\d*\s*[a-zA-Z]+(?:\s+[a-zA-Z]+)*)\s+(\d+)$/;
    const verseOnlyPattern = /^(\d+):(.+)$/;
    const chapterVerseOnlyPattern = /^(\d+)$/;

    let match;

    if ((match = fullReferencePattern.exec(trimmedPart))) {
      // Full reference: "Genesis 1:1-3" or "1 Corinthians 5:6"
      const bookName = match[1].trim().toLowerCase();
      const chapter = match[2];
      const verses = match[3];

      const canonicalBook = BOOK_LOOKUP[bookName];
      if (canonicalBook) {
        lastBook = canonicalBook;
        lastChapter = chapter;
        references.push({
          original: trimmedPart,
          book: canonicalBook,
          chapter: parseInt(chapter),
          verses: verses
        });
      }
    } else if ((match = chapterOnlyPattern.exec(trimmedPart))) {
      // Chapter only: "Genesis 1" or "1 Samuel 10"
      const bookName = match[1].trim().toLowerCase();
      const chapter = match[2];

      const canonicalBook = BOOK_LOOKUP[bookName];
      if (canonicalBook) {
        lastBook = canonicalBook;
        lastChapter = chapter;
        references.push({
          original: trimmedPart,
          book: canonicalBook,
          chapter: parseInt(chapter),
          verses: null
        });
      }
    } else if (!startsWithNumberedBook && (match = verseOnlyPattern.exec(trimmedPart))) {
      // Verse reference with implicit book: "1:2-5"
      // Only if it doesn't start with a numbered book name
      if (lastBook) {
        const chapter = match[1];
        const verses = match[2];
        lastChapter = chapter;
        references.push({
          original: `${lastBook} ${trimmedPart}`,
          book: lastBook,
          chapter: parseInt(chapter),
          verses: verses
        });
      }
    } else if (!startsWithNumberedBook && (match = chapterVerseOnlyPattern.exec(trimmedPart))) {
      // Just chapter number with implicit book: "90:2" becomes "Psalms 90:2"
      // Only if it doesn't start with a numbered book name
      if (lastBook && lastChapter) {
        // This is likely a verse reference in the same chapter
        references.push({
          original: `${lastBook} ${lastChapter}:${trimmedPart}`,
          book: lastBook,
          chapter: parseInt(lastChapter),
          verses: trimmedPart
        });
      } else if (lastBook) {
        // This is likely a chapter reference
        lastChapter = trimmedPart;
        references.push({
          original: `${lastBook} ${trimmedPart}`,
          book: lastBook,
          chapter: parseInt(trimmedPart),
          verses: null
        });
      }
    }
  });
  
  return references;
};

// Find Bible references in text
export const findBibleReferences = (text) => {
  const results = [];
  
  // Pattern to match potential Bible references
  // This is more permissive to catch various formats
  const referencePattern = /\b(?:\d+\s+)?[A-Za-z]+(?:\s+[A-Za-z]+)*\s+\d+(?::\d+(?:[-,]\d+)*)*(?:\s*;\s*\d+(?::\d+(?:[-,]\d+)*)*)*\b/g;
  
  let match;
  while ((match = referencePattern.exec(text)) !== null) {
    const potentialRef = match[0];
    const parsedRefs = parseBibleReferences(potentialRef);
    
    if (parsedRefs.length > 0) {
      results.push({
        text: potentialRef,
        start: match.index,
        end: match.index + potentialRef.length,
        references: parsedRefs
      });
    }
  }
  
  return results;
};

// Extract all unique scripture references from lesson content
export const extractAllScriptureReferences = (lessonData) => {
  const allReferences = new Set();
  
  // Check all content fields for Bible references
  const contentFields = [
    lessonData.memory_verse,
    lessonData.introduction,
    lessonData.section_1,
    lessonData.section_2,
    lessonData.section_3,
    lessonData.section_4,
    lessonData.section_5,
    lessonData.questions_for_review
  ];
  
  // Add explicit scripture references
  if (lessonData.scripture_references && Array.isArray(lessonData.scripture_references)) {
    lessonData.scripture_references.forEach(ref => {
      if (ref && ref.trim()) {
        allReferences.add(ref.trim());
      }
    });
  }
  
  // Find references in all content fields
  contentFields.forEach(content => {
    if (content && typeof content === 'string') {
      const foundRefs = findBibleReferences(content);
      foundRefs.forEach(refMatch => {
        allReferences.add(refMatch.text.trim());
      });
    }
  });
  
  return Array.from(allReferences);
};