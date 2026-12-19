// Every section in home-screen order, grouped under headings.
import { CORE } from "./core.mjs";
import { ACCT } from "./acct.mjs";
import { ADV } from "./adv.mjs";
import { EV } from "./ev.mjs";
import { DCF } from "./dcf.mjs";
import { MERGER } from "./merger.mjs";
import { LBO } from "./lbo.mjs";
import { TMAY, BEHAV, WHY } from "./fit.mjs";
import { TEASERS } from "./teasers.mjs";
import { CASES } from "./cases.mjs";
import { SIZING } from "./sizing.mjs";
import { DRILLS } from "./drills.mjs";

export const GROUPS = [
  { id: "found", title: "Foundations" },
  { id: "val", title: "Valuation" },
  { id: "deals", title: "Deals" },
  { id: "fit", title: "Fit & brain teasers" },
  { id: "cons", title: "Consulting" },
];
export const SECTIONS = [CORE, ACCT, ADV, EV, DCF, MERGER, LBO, TMAY, BEHAV, WHY, TEASERS, CASES, SIZING, DRILLS];
