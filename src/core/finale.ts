// Message de fin des jeux à jetons : le plus riche gagne, une égalité en tête est annoncée comme telle.

export type Finale = { result: 'victoire' | 'defaite' | 'egalite'; text: string };

/** En duo, `result` vaut « victoire » dès qu'il y a un seul gagnant, quel qu'il soit. */
export function chipsFinale(players: { name: string; human: boolean; chips: number }[], duo: boolean): Finale {
  const chips = Math.max(...players.map((p) => p.chips));
  const top = players.filter((p) => p.chips === chips);
  const names = top.map((p) => p.name);
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} et ${names[names.length - 1]}` : names[0];

  if (!duo && !top.some((p) => p.human)) {
    return { result: 'defaite', text: `Défaite : ${list} ${top.length > 1 ? 'finissent' : 'finit'} avec ${chips} jetons.` };
  }
  if (top.length > 1) return { result: 'egalite', text: `Égalité en tête : ${list}, avec ${chips} jetons chacun.` };
  return { result: 'victoire', text: duo ? `${list} gagne avec ${chips} jetons.` : `Victoire avec ${chips} jetons !` };
}
