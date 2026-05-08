export const RWF = (amount: number | string | null | undefined) => {
  const n = Number(amount ?? 0);
  return `${n.toLocaleString("en-US", { maximumFractionDigits: 0 })} RWF`;
};
