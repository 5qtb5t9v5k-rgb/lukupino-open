// Suomen yksikkö ja monikko lukusanan perässä (11.12.2026): "1 poiminta",
// "2 poimintaa". Ennen sivuilla luki "1 poimintaa" ja "1 tallennusta".

/** Palvelimella renderöityihin sivuihin (Viikko, Asennus). */
export const kpl = (n: number, yks: string, mon: string): string => `${n} ${n === 1 ? yks : mon}`;

/** Sama selaimen skripteihin: kpl(1,'poiminta','poimintaa') → '1 poiminta'. */
export const KPL_JS = "function kpl(n,y,m){return n+' '+(n===1?y:m)}";
