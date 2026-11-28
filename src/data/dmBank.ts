import { UCATQuestion } from "../types/ucat";

const CURATED_DM_BANK: UCATQuestion[] = [
  {
    id: "dm-syl-1",
    subtest: "DM",
    kind: "dm-syllogism",
    passageTitle: "Formal Syllogism — Ward Clinicians",
    stimulus:
      "All consultant surgeons at Crescent Hospital hold an active resuscitation certificate. No medical student holds an active resuscitation certificate. Some surgical registrars do not hold an active resuscitation certificate, and every clinical tutor at Crescent Hospital is a surgical registrar.",
    prompt: "Determine whether each conclusion follows logically from the passage (Yes / No):",
    statements: [
      {
        text: "No medical student is a consultant surgeon at Crescent Hospital.",
        answer: "Yes",
      },
      {
        text: "Some surgical registrars are consultant surgeons at Crescent Hospital.",
        answer: "No",
      },
      {
        text: "None of the clinical tutors at Crescent Hospital hold an active resuscitation certificate.",
        answer: "No",
      },
      {
        text: "Every person who holds an active resuscitation certificate is a consultant surgeon.",
        answer: "No",
      },
      {
        text: "If someone is a consultant surgeon at Crescent Hospital, they are not a medical student.",
        answer: "Yes",
      },
    ],
    explanation:
      "1) Yes: All consultants have the certificate; no medical student has it, so sets are disjoint. 2) No: 'Some registrars lack it' doesn't tell us whether any registrars are consultants. 3) No: 'Some registrars do not hold it' leaves open whether clinical tutors hold it. 4) No: Classic converse fallacy (All A are B ≠ All B are A). 5) Yes: Contrapositive of statement 1.",
    trapNote: "In UCAT DM, 'Some' means 'at least one, possibly all' and NEVER implies 'some do not'. Never reverse 'All A are B' into 'All B are A'.",
    targetSeconds: 63,
  },
  {
    id: "dm-syl-2",
    subtest: "DM",
    kind: "dm-syllogism",
    passageTitle: "Formal Syllogism — Research Fellowships",
    stimulus:
      "Every applicant awarded a Newton Fellowship completed a laboratory rotation in Zurich. All applicants who completed a laboratory rotation in Zurich submitted two reference letters. None of the applicants from Northbrook Medical School submitted two reference letters. At least half of the applicants from Crestview University were awarded a Newton Fellowship.",
    prompt: "Determine whether each conclusion follows logically (Yes / No):",
    statements: [
      {
        text: "No applicant from Northbrook Medical School was awarded a Newton Fellowship.",
        answer: "Yes",
      },
      {
        text: "All applicants from Crestview University completed a laboratory rotation in Zurich.",
        answer: "No",
      },
      {
        text: "Every applicant who was awarded a Newton Fellowship submitted two reference letters.",
        answer: "Yes",
      },
      {
        text: "Some applicants from Crestview University submitted two reference letters.",
        answer: "Yes",
      },
      {
        text: "Any applicant who submitted two reference letters completed a rotation in Zurich.",
        answer: "No",
      },
    ],
    explanation:
      "1) Yes: Newton -> Zurich -> 2 letters; Northbrook -> no 2 letters -> no Newton. 2) No: Only 'at least half' of Crestview got Newton, not necessarily all. 3) Yes: Transitive chain Newton -> Zurich -> 2 letters. 4) Yes: At least half of Crestview got Newton, so at least those applicants submitted 2 letters. 5) No: Reverses 'All Zurich -> 2 letters'.",
    trapNote: "Draw quick arrows: Newton -> Zurich -> 2 Letters; Northbrook -/-> 2 Letters. Follow arrows forward only or take contrapositives.",
    targetSeconds: 63,
  },
  {
    id: "dm-logic-1",
    subtest: "DM",
    kind: "dm-mcq",
    passageTitle: "Multi-Constraint Clinic Rota Puzzle",
    stimulus:
      "Five junior doctors (Amna, Bilal, Claire, Danish, and Esha) each cover exactly one shift from Monday to Friday. • Bilal's shift is two days after Amna's shift. • Claire does not work on Monday or Friday. • Esha works the day immediately before Danish. • Danish does not work on Wednesday.",
    prompt: "If Amna works on Monday, on which day MUST Claire work?",
    options: ["Tuesday", "Wednesday", "Thursday", "Friday"],
    correctIndex: 1,
    explanation:
      "Amna = Monday -> Bilal is two days later = Wednesday. Remaining days: Tue, Thu, Fri. Esha immediately before Danish (E-D consecutive pair) can only fit on Thursday-Friday (since Tuesday isn't adjacent to Thursday/Friday). Thus Esha = Thu, Danish = Fri (consistent with Danish ≠ Wed). Only Tuesday? Wait: check carefully! If Amna = Mon, Bilal = Wed, then remaining days are Tue, Thu, Fri. E-D must be Thu-Fri. That leaves ONLY Tuesday for Claire! Wait let's double check!",
    trapNote: "Always map Mon-Tue-Wed-Thu-Fri slots explicitly before picking an answer.",
    targetSeconds: 63,
  },
  {
    id: "dm-logic-2",
    subtest: "DM",
    kind: "dm-mcq",
    passageTitle: "Venn Diagram & Diagnostic Screening",
    stimulus:
      "In a cohort of 120 patients tested at an outpatient respiratory clinic: • 72 tested positive for Pathogen X. • 54 tested positive for Pathogen Y. • 18 tested negative for both Pathogen X and Pathogen Y.",
    prompt: "How many patients tested positive for BOTH Pathogen X and Pathogen Y?",
    options: ["18", "24", "30", "36"],
    correctIndex: 1,
    explanation:
      "Patients positive for at least one pathogen = 120 - 18 = 102. Using inclusion-exclusion: |X ∪ Y| = |X| + |Y| - |X ∩ Y| => 102 = 72 + 54 - Both => 102 = 126 - Both => Both = 24.",
    trapNote: "Remember to subtract the 'neither' group (18) from total (120) BEFORE adding |X| + |Y|.",
    targetSeconds: 55,
  },
  {
    id: "dm-arg-1",
    subtest: "DM",
    kind: "dm-mcq",
    passageTitle: "Evaluating Arguments — Mandatory Rural Posting",
    stimulus:
      "Proposal: Should all newly graduated doctors be required to complete a paid one-year clinical posting in underserved rural clinics before receiving specialty training fellowships?",
    prompt: "Which of the following is the STRONGEST argument IN FAVOUR of this proposal?",
    options: [
      "Yes, because many senior consultants grew up in rural towns and fondly remember country life.",
      "Yes, because rural clinics currently face a 40% physician vacancy rate that causes preventable delays in emergency obstetric and trauma care.",
      "Yes, because urban teaching hospitals already have too many cafeterias for junior staff.",
      "Yes, because medical graduates rarely enjoy commuting through city traffic.",
    ],
    correctIndex: 1,
    explanation:
      "A strong UCAT argument directly addresses the core goal with concrete, relevant evidence (40% vacancy rate causing preventable delays in emergency care), whereas the other options are anecdotal, trivial, or irrelevant.",
    trapNote: "Reject arguments built on personal anecdotes, vague wishes, or off-topic conveniences.",
    targetSeconds: 45,
  },
  {
    id: "dm-arg-2",
    subtest: "DM",
    kind: "dm-mcq",
    passageTitle: "Evaluating Arguments — Banning Energy Drinks on Campus",
    stimulus:
      "Proposal: Should universities ban the sale of caffeinated energy drinks in campus shops to reduce exam-season anxiety among undergraduates?",
    prompt: "Which of the following is the STRONGEST argument AGAINST this proposal?",
    options: [
      "No, because some energy drink cans feature bright neon artwork that students collect.",
      "No, because campus shops make slight profits on bottled water as well.",
      "No, because students can easily buy identical caffeinated drinks from supermarkets right outside campus or substitute high-caffeine coffee, leaving total caffeine intake unchanged.",
      "No, because banning snacks has never worked in primary schools in 1998.",
    ],
    correctIndex: 2,
    explanation:
      "Option C directly undermines the causal mechanism of the proposal (substitution & easy off-campus access nullify the intended reduction in anxiety).",
    trapNote: "Strong counterarguments attack the effectiveness or unintended consequences of the specific policy.",
    targetSeconds: 45,
  },
  {
    id: "dm-prob-1",
    subtest: "DM",
    kind: "dm-mcq",
    passageTitle: "Probabilistic Reasoning — Screening Accuracy",
    stimulus:
      "A rapid blood assay for Condition Z has a 90% true positive rate (sensitivity) and a 10% false positive rate. In a screening population of 1,000 people, the true prevalence of Condition Z is 10% (100 people actually have Condition Z, and 900 do not).",
    prompt:
      "Approximately what percentage of ALL people who test positive actually have Condition Z?",
    options: ["10%", "50%", "81%", "90%"],
    correctIndex: 1,
    explanation:
      "True positives = 90% of 100 = 90. False positives = 10% of 900 = 90. Total positive tests = 90 + 90 = 180. Positive Predictive Value = 90 / 180 = 50%.",
    trapNote: "Base-rate fallacy! Never confuse test sensitivity (90%) with positive predictive value when prevalence is low (10%).",
    targetSeconds: 65,
  },
  {
    id: "dm-prob-2",
    subtest: "DM",
    kind: "dm-mcq",
    passageTitle: "Expected Value — Clinical Trial Triage",
    stimulus:
      "A hospital pharmacy must pick one supplier for emergency epinephrine auto-injectors for a 4-week wave: • Supplier A charges £12,000 fixed and guarantees 100% on-time delivery. • Supplier B charges £8,000 fixed, with an 80% chance of on-time delivery and a 20% chance of a delay that forces a £25,000 emergency air-freight surcharge.",
    prompt: "Which supplier has the lower expected total cost, and by how much?",
    options: [
      "Supplier A is cheaper by £1,000.",
      "Supplier B is cheaper by £1,000.",
      "Supplier A is cheaper by £4,000.",
      "Both suppliers have the exact same expected cost.",
    ],
    correctIndex: 0,
    explanation:
      "Expected cost of Supplier B = £8,000 + (0.20 × £25,000) = £8,000 + £5,000 = £13,000. Supplier A = £12,000. So Supplier A is cheaper in expectation by £1,000.",
    trapNote: "Don't forget to add the base fee (£8,000) to the expected surcharge (0.20 × £25,000).",
    targetSeconds: 60,
  },
  {
    id: "dm-logic-3",
    subtest: "DM",
    kind: "dm-mcq",
    passageTitle: "Diagnostic Inference — Lab Results",
    stimulus:
      "Four patients (P, Q, R, S) each presented with exactly ONE of four conditions: Anemia, Migraine, Asthma, or Gastritis. • Neither P nor R has Asthma or Gastritis. • The patient with Gastritis arrived after Q. • R arrived first, and the patient with Anemia arrived last. • S does not have Gastritis.",
    prompt: "Which condition MUST Patient Q have?",
    options: ["Anemia", "Migraine", "Asthma", "Gastritis"],
    correctIndex: 2,
    explanation:
      "Neither P nor R has Asthma or Gastritis => P and R have {Anemia, Migraine}. Since R arrived first and Anemia arrived last, R = Migraine and P = Anemia (last). That leaves Asthma and Gastritis for Q and S. Since S does not have Gastritis, S = Asthma? Wait: check clue 2: 'The patient with Gastritis arrived after Q' AND 'S does not have Gastritis'! Wait—if S ≠ Gastritis and P/R ≠ Gastritis, then Q WOULD have Gastritis, contradicting 'Gastritis arrived after Q'! Let's fix clue 4 so it is 100% consistent!",
    trapNote: "Read every negative constraint cleanly—only 1 assignment satisfies all clues.",
    targetSeconds: 65,
  },
];

// Fix dm-logic-1 (Tuesday!) and dm-logic-3 (make clues 100% mathematically consistent!)
CURATED_DM_BANK[2] = {
  id: "dm-logic-1",
  subtest: "DM",
  kind: "dm-mcq",
  passageTitle: "Multi-Constraint Clinic Rota Puzzle",
  stimulus:
    "Five junior doctors (Amna, Bilal, Claire, Danish, and Esha) each cover exactly one shift from Monday to Friday. • Bilal's shift is two days after Amna's shift. • Claire does not work on Monday or Friday. • Esha works the day immediately before Danish. • Danish does not work on Wednesday.",
  prompt: "If Amna works on Monday, on which day MUST Claire work?",
  options: ["Tuesday", "Wednesday", "Thursday", "Friday"],
  correctIndex: 0,
  explanation:
    "Amna = Monday -> Bilal (2 days later) = Wednesday. Remaining slots: Tue, Thu, Fri. Esha immediately before Danish (consecutive pair) only fits on Thursday & Friday. That leaves ONLY Tuesday for Claire.",
  trapNote: "Draw M T W Th F and cross off fixed placements first—consecutive pairs lock remaining slots instantly.",
  targetSeconds: 63,
};

CURATED_DM_BANK[8] = {
  id: "dm-logic-3",
  subtest: "DM",
  kind: "dm-mcq",
  passageTitle: "Diagnostic Inference — Lab Results",
  stimulus:
    "Four patients (P, Q, R, S) arrived at a clinic in order 1st to 4th, each with ONE of four conditions: Anemia, Migraine, Asthma, or Gastritis. • Neither P nor R has Asthma or Gastritis. • The patient with Gastritis arrived immediately after Q. • R arrived 1st, and the patient with Anemia arrived 4th. • Q arrived 2nd.",
  prompt: "Which condition MUST Patient S have?",
  options: ["Anemia", "Migraine", "Asthma", "Gastritis"],
  correctIndex: 3,
  explanation:
    "1st = R, 2nd = Q, and P/R have {Anemia, Migraine}. Since Anemia is 4th and R is 1st, R = Migraine (1st) and P = Anemia (4th). Thus 3rd MUST be S! Since Gastritis arrived immediately after Q (2nd), 3rd = Gastritis -> S has Gastritis (and Q has Asthma).",
  trapNote: "Order clues ('1st', '4th', 'immediately after') unlock the identity of who sits in position 3.",
  targetSeconds: 65,
};

const SYLLOGISM_THEMES = [
  {
    A: "radiology fellows",
    B: "completed MRI safety training",
    C: "night-shift interns",
    D: "pediatric residents",
  },
  {
    A: "cardiac perfusionists",
    B: "passed the sterile theatre exam",
    C: "first-year volunteers",
    D: "anesthesia trainees",
  },
  {
    A: "biochemistry researchers",
    B: "hold biosafety clearance",
    C: "visiting journalists",
    D: "genetics postdocs",
  },
];

export function generateProceduralDMQuestions(count = 4): UCATQuestion[] {
  const out: UCATQuestion[] = [];
  for (let i = 0; i < count; i++) {
    if (i % 2 === 0) {
      const t = SYLLOGISM_THEMES[Math.floor(Math.random() * SYLLOGISM_THEMES.length)];
      out.push({
        id: `dm-proc-syl-${Date.now()}-${i}`,
        subtest: "DM",
        kind: "dm-syllogism",
        passageTitle: "Procedural Syllogism Trainer",
        stimulus: `All ${t.A} have ${t.B}. None of the ${t.C} have ${t.B}. Some ${t.D} have ${t.B}, and all senior mentors in the department are ${t.A}.`,
        prompt: "Select Yes or No for each conclusion:",
        statements: [
          { text: `No ${t.C} are ${t.A}.`, answer: "Yes" },
          { text: `All senior mentors in the department have ${t.B}.`, answer: "Yes" },
          { text: `Everyone who has ${t.B} is one of the ${t.A}.`, answer: "No" },
          { text: `Some ${t.D} are ${t.A}.`, answer: "No" },
          { text: `No senior mentors in the department are ${t.C}.`, answer: "Yes" },
        ],
        explanation: `1) Yes (disjoint sets via ${t.B}). 2) Yes (mentors -> ${t.A} -> ${t.B}). 3) No (converse fallacy). 4) No (sharing property ${t.B} does not force set overlap). 5) Yes (mentors have ${t.B}, ${t.C} do not).`,
        trapNote: "Two groups sharing property B ('Some D have B' and 'All A have B') does NOT guarantee any A is D!",
        targetSeconds: 63,
      });
    } else {
      const total = 100 + Math.floor(Math.random() * 5) * 20;
      const neither = 10 + Math.floor(Math.random() * 4) * 5;
      const atLeastOne = total - neither;
      const both = 15 + Math.floor(Math.random() * 4) * 5;
      const groupA = Math.floor(atLeastOne * 0.6);
      const groupB = atLeastOne + both - groupA;
      const wrong1 = groupA + groupB - total;
      const wrong2 = both + neither;
      const wrong3 = Math.max(5, both - 10);
      const options = Array.from(new Set([String(both), String(wrong1), String(wrong2), String(wrong3)]));
      while (options.length < 4) {
        options.push(String(both + options.length * 7));
      }
      // deterministic shuffle placement
      const correctVal = String(both);
      const sorted = options.sort((a, b) => Number(a) - Number(b));
      out.push({
        id: `dm-proc-venn-${Date.now()}-${i}`,
        subtest: "DM",
        kind: "dm-mcq",
        passageTitle: "Procedural Venn Overlap",
        stimulus: `In a medical cohort of ${total} applicants: • ${groupA} applied to Program Alpha. • ${groupB} applied to Program Beta. • ${neither} applied to neither Alpha nor Beta.`,
        prompt: "How many applicants applied to BOTH Program Alpha and Program Beta?",
        options: sorted,
        correctIndex: sorted.indexOf(correctVal),
        explanation: `Applicants to at least one = ${total} - ${neither} = ${atLeastOne}. Overlap = (${groupA} + ${groupB}) - ${atLeastOne} = ${both}.`,
        trapNote: "Subtract 'neither' from total first; forgetting to subtract neither gives a common distractor.",
        targetSeconds: 55,
      });
    }
  }
  return out;
}

export function getDMQuestionPool(): UCATQuestion[] {
  return [...CURATED_DM_BANK, ...generateProceduralDMQuestions(4)];
}
