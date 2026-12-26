// The 64 districts as equal squares, each about where it lies on the map: [column, row]. A small district is then as easy to see and touch as a big one.
export const COLUMNS = 9;
export const SQUARES: Record<string, [number, number]> = {
  panchagarh: [1, 0],
  thakurgaon: [0, 1], nilphamari: [1, 1], lalmonirhat: [2, 1],
  dinajpur: [1, 2], rangpur: [2, 2], kurigram: [3, 2],
  joypurhat: [2, 3], gaibandha: [3, 3], sherpur: [4, 3],
  chapainawabganj: [0, 4], naogaon: [2, 4], bogura: [3, 4], jamalpur: [4, 4], mymensingh: [5, 4], netrokona: [6, 4], sunamganj: [7, 4], sylhet: [8, 4],
  rajshahi: [1, 5], natore: [2, 5], sirajganj: [3, 5], tangail: [4, 5], gazipur: [5, 5], kishoreganj: [6, 5], habiganj: [7, 5], moulvibazar: [8, 5],
  meherpur: [0, 6], kushtia: [1, 6], pabna: [2, 6], rajbari: [3, 6], manikganj: [4, 6], dhaka: [5, 6], narsingdi: [6, 6], brahmanbaria: [7, 6],
  chuadanga: [1, 7], jhenaidah: [2, 7], magura: [3, 7], faridpur: [4, 7], munshiganj: [5, 7], narayanganj: [6, 7], cumilla: [7, 7],
  jashore: [2, 8], narail: [3, 8], madaripur: [4, 8], shariatpur: [5, 8], chandpur: [6, 8], feni: [7, 8], khagrachhari: [8, 8],
  satkhira: [2, 9], khulna: [3, 9], gopalganj: [4, 9], barishal: [5, 9], lakshmipur: [6, 9], noakhali: [7, 9], rangamati: [8, 9],
  bagerhat: [3, 10], pirojpur: [4, 10], jhalokathi: [5, 10], bhola: [6, 10], chattogram: [7, 10], bandarban: [8, 10],
  barguna: [4, 11], patuakhali: [5, 11], "coxs-bazar": [7, 11],
};

export const STEPS = 5;
/** Which of the five shades each value gets, 0 the lowest. One strange price at either end does not take the colour from the rest. */
export function shades(values: number[]): number[] {
  const sorted = [...values].sort((a, b) => a - b), cut = Math.floor(sorted.length * 0.05);
  const low = sorted[cut], high = sorted.at(-1 - cut)!;
  return values.map((v) => high === low ? 2 : Math.max(0, Math.min(STEPS - 1, Math.floor(((v - low) / (high - low)) * STEPS))));
}
