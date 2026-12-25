/** What a typed query finds an option by. */
export interface ComboboxOptionWords {
  readonly label: string;
  /** What else finds it, by the start of a word: a name in another language, a code. It is not drawn. */
  readonly keywords?: readonly string[];
}

/** The letters a Hangul syllable ends in (U+11A8 on), each written as the keys it is typed with. */
const FINALS = "ㄱ ㄲ ㄱㅅ ㄴ ㄴㅈ ㄴㅎ ㄷ ㄹ ㄹㄱ ㄹㅁ ㄹㅂ ㄹㅅ ㄹㅌ ㄹㅍ ㄹㅎ ㅁ ㅂ ㅂㅅ ㅅ ㅆ ㅇ ㅈ ㅊ ㅋ ㅌ ㅍ ㅎ".normalize("NFKD").split(" ");

/** The vowels typed with two keys. */
const VOWELS = new Map(["ㅘㅗㅏ", "ㅙㅗㅐ", "ㅚㅗㅣ", "ㅝㅜㅓ", "ㅞㅜㅔ", "ㅟㅜㅣ", "ㅢㅡㅣ"].map((one) => [...one.normalize("NFKD")]).map(([vowel, ...keys]) => [vowel, keys.join("")]));

/**
 * The form two texts are compared in: one width, one case and no accents, so 「ＪＰ」 finds JP and "cote" finds
 * Côte d'Ivoire. Hangul is written as the keys it is typed with, so a syllable not finished yet (「댛」 and 「대하」
 * on the way to 「대한」) finds what it is the start of: compared by syllables the list would empty between two keys.
 * Hiragana is read as katakana, which is what a Japanese keyboard shows until the word is converted.
 */
function folded(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u11a8-\u11c2]/g, (letter) => FINALS[letter.charCodeAt(0) - 0x11a8] ?? letter)
    .replace(/[\u1161-\u1175]/g, (letter) => VOWELS.get(letter) ?? letter)
    .replace(/[\u3041-\u3096]/g, (letter) => String.fromCharCode(letter.charCodeAt(0) + 0x60))
    .toLowerCase()
    .trim();
}

/**
 * The rows a list draws for a typed query. With nothing typed the options of `lead` stand first and `leadEnd` names
 * the last of them, which the list sets apart from the rest. A query keeps the options that hold it: one whose label
 * or keyword is the query itself first, so a code typed whole is the first row, then the labels that begin with it,
 * then the rest, each in the order of the list. Where the application gives a `search` of its own, a typed query draws
 * what that answers, in its order.
 */
export function comboboxRows<O extends ComboboxOptionWords & { readonly value: string }>(
  options: readonly O[],
  query: string,
  lead: readonly O["value"][] = [],
  search?: (query: string) => readonly O["value"][],
): { readonly rows: readonly O[]; readonly leadEnd: O["value"] | null } {
  const asked = folded(query);
  if (asked === "") {
    const first = lead.flatMap((value) => options.find((option) => option.value === value) ?? []);
    const rest = options.filter((option) => !first.includes(option));
    return { rows: [...first, ...rest], leadEnd: rest.length > 0 ? (first.at(-1)?.value ?? null) : null };
  }
  if (search) return { rows: search(query).flatMap((value) => options.find((option) => option.value === value) ?? []), leadEnd: null };
  const exact: O[] = [];
  const opening: O[] = [];
  const holding: O[] = [];
  for (const option of options) {
    const label = folded(option.label);
    const words = (option.keywords ?? []).map(folded);
    if (label === asked || words.includes(asked)) exact.push(option);
    else if (label.startsWith(asked)) opening.push(option);
    else if (label.includes(asked) || words.some((word) => ` ${word}`.includes(` ${asked}`))) holding.push(option);
  }
  return { rows: [...exact, ...opening, ...holding], leadEnd: null };
}
