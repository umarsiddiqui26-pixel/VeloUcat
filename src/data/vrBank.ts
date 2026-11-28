import { UCATQuestion } from "../types/ucat";

interface VRPassageGroup {
  passageId: string;
  passageTitle: string;
  stimulus: string;
  questions: Array<{
    suffix: string;
    kind: "vr-tfct" | "vr-mcq";
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
    trapNote: string;
  }>;
}

const VR_PASSAGE_GROUPS: VRPassageGroup[] = [
  {
    passageId: "vr-p1",
    passageTitle: "Circadian Biology & Shift-Work Medicine",
    stimulus:
      "Human circadian rhythms are orchestrated by the suprachiasmatic nucleus (SCN) of the hypothalamus, which synchronizes peripheral clocks in organs such as the liver and heart to the 24-hour light-dark cycle. When hospital clinicians work rotating night shifts, melatonin secretion from the pineal gland is suppressed by artificial ward lighting, creating internal desynchronization between the central SCN pacemaker and metabolic gene expression. Longitudinal cohort studies across three European teaching hospitals found that nurses working more than four consecutive night shifts exhibited a 22% increase in fasting insulin resistance compared with day-shift peers matched for age and body mass index. Interestingly, brief 20-minute strategic naps scheduled between 02:00 and 04:00 improved psychomotor vigilance scores by nearly a third without worsening post-shift sleep inertia, whereas naps exceeding 45 minutes triggered deep slow-wave sleep and impaired reaction times for up to 40 minutes upon waking. While several hospital trusts have piloted blue-depleted amber lighting in staff break rooms, large-scale randomized trials confirming reduced diagnostic error rates remain ongoing.",
    questions: [
      {
        suffix: "a",
        kind: "vr-tfct",
        prompt:
          "Blue-depleted amber lighting in hospital break rooms has already been proven in large-scale randomized trials to lower diagnostic error rates.",
        options: ["True", "False", "Can't Tell"],
        correctIndex: 1,
        explanation:
          "The final sentence explicitly states that large-scale randomized trials confirming reduced diagnostic error rates 'remain ongoing', meaning it has NOT yet been proven.",
        trapNote: "Watch for extreme/completion words like 'already been proven' vs 'remain ongoing'.",
      },
      {
        suffix: "b",
        kind: "vr-tfct",
        prompt:
          "Artificial ward lighting suppresses pineal melatonin release during night shifts, contributing to desynchronization between central and organ clocks.",
        options: ["True", "False", "Can't Tell"],
        correctIndex: 0,
        explanation:
          "Directly supported by sentence two: artificial ward lighting suppresses melatonin secretion from the pineal gland, creating internal desynchronization between the SCN and peripheral clocks.",
        trapNote: "Verify every clause—both the melatonin mechanism and desynchronization are explicitly stated.",
      },
      {
        suffix: "c",
        kind: "vr-mcq",
        prompt:
          "According to the passage, why might a 50-minute nap during a night shift be counterproductive for an on-call clinician?",
        options: [
          "It completely halts pineal melatonin secretion for the remainder of the shift.",
          "It induces slow-wave sleep that impairs reaction times for up to 40 minutes after waking.",
          "It increases fasting insulin resistance by 22% compared with day-shift staff.",
          "It permanently shifts the suprachiasmatic nucleus by more than four hours.",
        ],
        correctIndex: 1,
        explanation:
          "Sentence four notes that naps exceeding 45 minutes trigger deep slow-wave sleep and impair reaction times for up to 40 minutes upon waking.",
        trapNote: "Don't mix up numbers from different sentences (22% refers to 4+ night shifts, not nap duration).",
      },
      {
        suffix: "d",
        kind: "vr-tfct",
        prompt:
          "The European cohort studies proved that working rotating night shifts causes nurses to gain weight over time.",
        options: ["True", "False", "Can't Tell"],
        correctIndex: 2,
        explanation:
          "The studies compared nurses matched for BMI and measured fasting insulin resistance—weight gain over time was never measured or mentioned.",
        trapNote: "Never bring outside medical knowledge linking insulin resistance to weight gain; if it's not in the text, pick Can't Tell.",
      },
    ],
  },
  {
    passageId: "vr-p2",
    passageTitle: "The Economics of Orphan Drug Incentives",
    stimulus:
      "Before 1983, pharmaceutical companies rarely invested in therapies for conditions affecting fewer than 200,000 patients in the United States, because clinical trial costs could not be recouped from small patient pools. The US Orphan Drug Act changed this calculus by offering seven years of market exclusivity, tax credits covering a substantial portion of trial expenses, and waived regulatory filing fees. Within three decades, annual approvals for rare-disease treatments rose more than tenfold. Critics argue, however, that manufacturers increasingly 'slice' common cancers into narrow biomarker-defined subgroups solely to qualify for orphan status and command annual prices exceeding $250,000 per patient. Conversely, patient advocacy groups point out that without exclusivity protections, ultra-rare neuromuscular disorders would attract virtually zero venture capital, given that over 85% of Phase I candidates fail to reach licensure.",
    questions: [
      {
        suffix: "a",
        kind: "vr-tfct",
        prompt:
          "Prior to 1983, the primary barrier to orphan drug development was that regulatory agencies banned clinical trials for small populations.",
        options: ["True", "False", "Can't Tell"],
        correctIndex: 1,
        explanation:
          "Sentence one says companies rarely invested because trial costs could not be recouped from small patient pools—not because trials were banned.",
        trapNote: "Distinguish economic disincentives from legal prohibitions.",
      },
      {
        suffix: "b",
        kind: "vr-mcq",
        prompt:
          "Which criticism of the Orphan Drug Act is highlighted by the author?",
        options: [
          "Tax credits were too small to offset regulatory filing fees.",
          "Fewer than 15% of rare-disease drugs ever enter Phase I testing.",
          "Companies subdivide common cancers into narrow biomarker groups to gain orphan pricing and exclusivity.",
          "Patient advocacy groups refuse to participate in clinical trials.",
        ],
        correctIndex: 2,
        explanation:
          "Sentence four explicitly states critics argue manufacturers 'slice' common cancers into narrow biomarker-defined subgroups to qualify for orphan status and high prices.",
        trapNote: "85% Phase I failure rate is cited by advocacy groups defending exclusivity, not by critics.",
      },
      {
        suffix: "c",
        kind: "vr-tfct",
        prompt:
          "More than half of all drugs approved under the Orphan Drug Act since 1983 treat neuromuscular disorders.",
        options: ["True", "False", "Can't Tell"],
        correctIndex: 2,
        explanation:
          "Neuromuscular disorders are mentioned only as an example cited by advocacy groups; no proportion of total approvals is given.",
        trapNote: "Quantitative claims ('more than half') with zero supporting figures in the text are almost always Can't Tell.",
      },
      {
        suffix: "d",
        kind: "vr-tfct",
        prompt:
          "Less than 15% of Phase I orphan drug candidates ultimately obtain licensure.",
        options: ["True", "False", "Can't Tell"],
        correctIndex: 0,
        explanation:
          "The final sentence states 'over 85% of Phase I candidates fail to reach licensure', which mathematically implies fewer than 15% succeed.",
        trapNote: "Simple arithmetic inversions (over 85% fail = under 15% succeed) are valid True inferences in VR.",
      },
    ],
  },
  {
    passageId: "vr-p3",
    passageTitle: "Urban Heat Islands & Tree Canopy Equity",
    stimulus:
      "Satellite thermal imaging across 40 major cities reveals that neighborhoods with sparse tree cover can record daytime surface temperatures up to 7°C higher than leafy districts just two kilometers away. This disparity—known as the urban heat island effect—stems largely from dark asphalt roads and unshaded concrete roofs absorbing solar radiation and re-emitting it as heat well into the night. Historically redlined or lower-income districts frequently possess half the tree canopy of affluent suburbs because municipal planting budgets in the mid-twentieth century favored wide residential boulevards over dense industrial corridors. During the 2022 European heatwaves, emergency department admissions for heat exhaustion rose disproportionately in neighborhoods lacking shaded public transit stops. Yet urban foresters caution that planting fast-growing non-native trees without permeable soil trenches often leads to high sapling mortality within three summers.",
    questions: [
      {
        suffix: "a",
        kind: "vr-tfct",
        prompt:
          "Dark asphalt and concrete surfaces release absorbed solar heat immediately at sunset, returning night temperatures to rural baselines.",
        options: ["True", "False", "Can't Tell"],
        correctIndex: 1,
        explanation:
          "Sentence two states they re-emit absorbed radiation 'well into the night', contradicting the claim that temperatures return immediately at sunset.",
        trapNote: "Look for temporal contradictions ('well into the night' vs 'immediately at sunset').",
      },
      {
        suffix: "b",
        kind: "vr-mcq",
        prompt:
          "What condition do urban foresters identify as essential to prevent early death of newly planted city trees?",
        options: [
          "Selecting exclusively fast-growing non-native species.",
          "Providing permeable soil trenches alongside planting.",
          "Replacing all asphalt roads with reflective white concrete first.",
          "Restricting planting to affluent suburban boulevards.",
        ],
        correctIndex: 1,
        explanation:
          "The last sentence warns that planting without permeable soil trenches often causes high sapling mortality within three summers.",
        trapNote: "Notice the double negative ('without X often leads to mortality' -> X is needed).",
      },
      {
        suffix: "c",
        kind: "vr-tfct",
        prompt:
          "Mid-twentieth-century municipal planting budgets allocated more funding to affluent wide boulevards than to dense industrial corridors.",
        options: ["True", "False", "Can't Tell"],
        correctIndex: 0,
        explanation:
          "Sentence three states municipal planting budgets favored wide residential boulevards over dense industrial corridors, explaining the canopy gap.",
        trapNote: "Direct paraphrase of historical cause in sentence three.",
      },
      {
        suffix: "d",
        kind: "vr-tfct",
        prompt:
          "During the 2022 European heatwaves, mortality rates in hospitals were higher in low-income neighborhoods than in leafy districts.",
        options: ["True", "False", "Can't Tell"],
        correctIndex: 2,
        explanation:
          "The passage reports emergency department *admissions* for heat exhaustion, not hospital *mortality rates*.",
        trapNote: "Admissions ≠ mortality. Swapping clinical endpoints is a classic UCAT VR trap.",
      },
    ],
  },
  {
    passageId: "vr-p4",
    passageTitle: "Antimicrobial Stewardship in Primary Care",
    stimulus:
      "Over 80% of human antibiotic prescriptions originate in community primary care rather than hospital inpatient wards, with acute respiratory tract infections accounting for the single largest share. Because viral bronchitis and early bacterial pneumonia share overlapping symptoms such as cough and low-grade fever, time-pressed general practitioners sometimes prescribe broad-spectrum antibiotics defensively to mitigate rare complications or satisfy patient expectations. Point-of-care C-reactive protein (CRP) finger-prick testing offers a rapid 4-minute biomarker triage: concentrations below 20 mg/L strongly suggest self-limiting viral illness, safely curbing immediate prescribing by up to 35% in Dutch randomized trials without delaying recovery. However, UK practices have been slower to adopt CRP analyzers, citing cartridge costs of roughly £4 per test and a lack of reimbursement under standard capitation contracts.",
    questions: [
      {
        suffix: "a",
        kind: "vr-tfct",
        prompt:
          "Hospital inpatient wards issue fewer than 20% of all human antibiotic prescriptions.",
        options: ["True", "False", "Can't Tell"],
        correctIndex: 0,
        explanation:
          "If over 80% originate in community primary care rather than inpatient wards, inpatient wards account for less than 20%.",
        trapNote: "Verify the scope: 'human antibiotic prescriptions' matches sentence one exactly.",
      },
      {
        suffix: "b",
        kind: "vr-mcq",
        prompt:
          "What is the primary obstacle slowing the adoption of point-of-care CRP testing in UK primary care practices?",
        options: [
          "The test takes over 40 minutes to produce a biomarker reading.",
          "Dutch trials showed CRP testing delayed patient recovery from bronchitis.",
          "Cartridge costs and lack of reimbursement under standard capitation contracts.",
          "General practitioners are legally barred from performing finger-prick blood tests.",
        ],
        correctIndex: 2,
        explanation:
          "The final sentence cites cartridge costs of ~£4 per test and lack of reimbursement under standard capitation contracts.",
        trapNote: "Test duration is 4 minutes, and Dutch trials showed no delay in recovery.",
      },
      {
        suffix: "c",
        kind: "vr-tfct",
        prompt:
          "A CRP reading of 15 mg/L confirms with 100% certainty that a patient has a viral infection rather than bacterial pneumonia.",
        options: ["True", "False", "Can't Tell"],
        correctIndex: 1,
        explanation:
          "Sentence three says concentrations below 20 mg/L 'strongly suggest' viral illness—never 'confirms with 100% certainty'.",
        trapNote: "Absolute modifiers ('100% certainty', 'proves') usually contradict probabilistic phrasing ('strongly suggest').",
      },
      {
        suffix: "d",
        kind: "vr-tfct",
        prompt:
          "Dutch general practitioners receive full government reimbursement for every CRP cartridge they use.",
        options: ["True", "False", "Can't Tell"],
        correctIndex: 2,
        explanation:
          "The passage describes UK reimbursement barriers and Dutch randomized trial outcomes, but says nothing about how Dutch GPs are reimbursed.",
        trapNote: "Don't infer UK funding rules apply—or don't apply—to the Netherlands without explicit text.",
      },
    ],
  },
  {
    passageId: "vr-p5",
    passageTitle: "The Discovery of Helicobacter pylori",
    stimulus:
      "For most of the twentieth century, medical textbooks taught that peptic ulcers resulted from excess gastric acid, spicy diets, and psychological stress—mainly because no bacteria were thought capable of surviving the stomach's harsh pH 1.5 environment. In 1982, Australian pathologist Robin Warren and clinician Barry Marshall isolated spiral-shaped bacteria from gastric biopsies of gastritis patients, yet initial peer reviewers dismissed their findings as post-sampling contamination. Frustrated by the skepticism and unable to infect laboratory mice with the organism, Marshall famously drank a broth culture of Helicobacter pylori in 1984. Within five days he developed acute nausea and endoscopic inflammation, which resolved completely after a course of bismuth and antibiotics—fulfilling Koch's postulates and eventually earning the pair the 2005 Nobel Prize in Physiology or Medicine.",
    questions: [
      {
        suffix: "a",
        kind: "vr-tfct",
        prompt:
          "Early peer reviewers rejected Warren and Marshall's 1982 findings because they believed no organism could survive outside a mouse host.",
        options: ["True", "False", "Can't Tell"],
        correctIndex: 1,
        explanation:
          "Peer reviewers dismissed the findings as 'post-sampling contamination', while mice are mentioned later as an unsuccessful animal model.",
        trapNote: "Don't fuse two different facts from adjacent sentences.",
      },
      {
        suffix: "b",
        kind: "vr-mcq",
        prompt:
          "Why did Barry Marshall ingest a culture of Helicobacter pylori himself in 1984?",
        options: [
          "To prove that spicy food caused higher gastric acid output than bacteria.",
          "To satisfy Koch's postulates after failing to establish infection in laboratory mice.",
          "Because the Nobel committee required human self-experimentation before nomination.",
          "To test whether antibiotics could prevent stomach acid secretion.",
        ],
        correctIndex: 1,
        explanation:
          "Sentence three explains he drank the broth because he was unable to infect mice and faced skepticism, thereby fulfilling Koch's postulates.",
        trapNote: "Causal sequence: mouse failure + skepticism -> self-experiment -> Koch's postulates.",
      },
      {
        suffix: "c",
        kind: "vr-tfct",
        prompt:
          "Marshall's symptoms were cured using a combination of bismuth and antibiotics.",
        options: ["True", "False", "Can't Tell"],
        correctIndex: 0,
        explanation:
          "The final sentence explicitly states his acute nausea and inflammation 'resolved completely after a course of bismuth and antibiotics'.",
        trapNote: "Check exact medication pairing in the text.",
      },
      {
        suffix: "d",
        kind: "vr-tfct",
        prompt:
          "Following Marshall's 1984 experiment, all major medical textbooks removed references to gastric acid in ulcer formation within one year.",
        options: ["True", "False", "Can't Tell"],
        correctIndex: 2,
        explanation:
          "The passage notes the pair won the Nobel Prize in 2005, but gives no timeline for when textbooks were revised.",
        trapNote: "Missing timeline = Can't Tell.",
      },
    ],
  },
  {
    passageId: "vr-p6",
    passageTitle: "Predictive Triage Algorithms in Emergency Care",
    stimulus:
      "Machine-learning triage tools trained on millions of electronic health records can flag early sepsis up to four hours before traditional bedside scoring systems such as qSOFA. However, an external validation study across four community hospitals discovered that one widely deployed commercial model achieved high sensitivity only by triggering alerts for nearly a third of all emergency admissions, causing severe 'alert fatigue' among junior doctors who began overriding notifications without opening the chart. Furthermore, because the training dataset used historical healthcare expenditure as a proxy for clinical need, the algorithm systematically underestimated illness severity in uninsured patients who historically visited clinics less frequently. Regulators now emphasize that clinical AI systems must undergo prospective local calibration rather than relying solely on vendor-reported area-under-the-curve metrics.",
    questions: [
      {
        suffix: "a",
        kind: "vr-mcq",
        prompt:
          "Why did the commercial sepsis model underestimate illness severity in uninsured patients?",
        options: [
          "Uninsured patients had lower qSOFA scores at triage.",
          "Junior doctors systematically overrode notifications for uninsured charts.",
          "Its training data equated past healthcare spending with clinical need.",
          "Community hospitals lacked electronic health records for uninsured visits.",
        ],
        correctIndex: 2,
        explanation:
          "Sentence three states the dataset used historical healthcare expenditure as a proxy for clinical need, biasing predictions against those who visited clinics less often.",
        trapNote: "Proxy-variable bias is explicitly explained in sentence three.",
      },
      {
        suffix: "b",
        kind: "vr-tfct",
        prompt:
          "Junior doctors ignored some sepsis alerts because the model flagged roughly 33% of all emergency admissions.",
        options: ["True", "False", "Can't Tell"],
        correctIndex: 0,
        explanation:
          "Nearly a third (~33%) of admissions triggered alerts, causing alert fatigue and clinicians overriding notifications.",
        trapNote: "Nearly a third ≈ roughly 33%.",
      },
      {
        suffix: "c",
        kind: "vr-tfct",
        prompt:
          "Vendor-reported area-under-the-curve metrics guarantee reliable performance when an algorithm is moved to a new community hospital.",
        options: ["True", "False", "Can't Tell"],
        correctIndex: 1,
        explanation:
          "The final sentence states regulators emphasize prospective local calibration 'rather than relying solely on vendor-reported area-under-the-curve metrics'.",
        trapNote: "Direct contrast between vendor metrics and local calibration.",
      },
      {
        suffix: "d",
        kind: "vr-tfct",
        prompt:
          "qSOFA is completely ineffective at detecting sepsis once a patient is admitted to intensive care.",
        options: ["True", "False", "Can't Tell"],
        correctIndex: 2,
        explanation:
          "qSOFA is only mentioned as flagging sepsis later than the ML tool at triage—nothing is stated about ICU performance.",
        trapNote: "Comparison ('earlier than X') never proves X is 'completely ineffective'.",
      },
    ],
  },
  {
    passageId: "vr-p7",
    passageTitle: "Microplastics & Blood-Brain Barrier Studies",
    stimulus:
      "Nanoplastics—polymer fragments smaller than one micrometer—have recently been detected in human carotid artery plaques and olfactory bulb tissue, prompting intense debate over how airborne particles reach deep organs. In controlled murine inhalation experiments, fluorescent polystyrene spheres sized 50 nanometers crossed the nasal epithelium along olfactory nerve pathways within 24 hours, whereas 500-nanometer spheres remained trapped in bronchial mucus and were cleared by mucociliary action. Skeptics warn that translating rodent findings directly to humans is precarious: mice have proportionally larger olfactory surface areas relative to body mass, and laboratory experiments expose animals to uniform virgin polystyrene rather than the weathered, protein-coated particles humans actually inhale outdoors.",
    questions: [
      {
        suffix: "a",
        kind: "vr-tfct",
        prompt:
          "In the mouse inhalation experiments, 500-nanometer polystyrene spheres crossed into the brain via olfactory nerves within 24 hours.",
        options: ["True", "False", "Can't Tell"],
        correctIndex: 1,
        explanation:
          "50-nanometer spheres crossed along olfactory nerves, whereas 500-nanometer spheres remained trapped in bronchial mucus and were cleared.",
        trapNote: "Always match exact sizes (50 nm vs 500 nm).",
      },
      {
        suffix: "b",
        kind: "vr-mcq",
        prompt:
          "Which two differences limit the direct application of the mouse experiments to human outdoor exposure?",
        options: [
          "Humans lack mucociliary clearance and have larger olfactory bulbs than mice.",
          "Mice have proportionally larger olfactory surface areas and were exposed to uniform virgin spheres rather than weathered particles.",
          "Human carotid plaques block all particles under 1 micrometer from entering blood vessels.",
          "Rodent experiments lasted 48 hours whereas human inhalation occurs continuously.",
        ],
        correctIndex: 1,
        explanation:
          "The final sentence lists both limitations: proportionally larger mouse olfactory surface area and uniform virgin polystyrene vs weathered protein-coated outdoor particles.",
        trapNote: "Check both halves of multi-part MCQ options.",
      },
      {
        suffix: "c",
        kind: "vr-tfct",
        prompt:
          "Nanoplastics are defined in the passage as polymer fragments measuring less than one micrometer.",
        options: ["True", "False", "Can't Tell"],
        correctIndex: 0,
        explanation:
          "Sentence one directly defines nanoplastics as 'polymer fragments smaller than one micrometer'.",
        trapNote: "Clean definition lookup.",
      },
      {
        suffix: "d",
        kind: "vr-tfct",
        prompt:
          "Protein-coated weathered nanoplastics cause carotid artery ruptures in humans.",
        options: ["True", "False", "Can't Tell"],
        correctIndex: 2,
        explanation:
          "Particles were detected in carotid artery plaques, but whether they cause plaque rupture is not stated.",
        trapNote: "Presence in a tissue ≠ causal proof of clinical rupture.",
      },
    ],
  },
  {
    passageId: "vr-p8",
    passageTitle: "Bilingualism & Cognitive Reserve",
    stimulus:
      "Retrospective memory-clinic records from Montreal and Hyderabad indicate that lifelong bilingual speakers present with clinical symptoms of Alzheimer's dementia an average of four to five years later than monolingual patients exhibiting comparable levels of underlying brain pathology on MRI scans. Neuroscientists attribute this resilience—termed cognitive reserve—to constant executive-control demands: managing two active lexical systems strengthens frontoparietal networks that compensate for early temporal-lobe degeneration. Crucially, bilingualism does not prevent physical amyloid plaque accumulation; rather, it allows individuals to function normally for longer despite existing neuropathology. However, prospective community studies that track healthy volunteers over decades often find smaller delays than clinic-based retrospective analyses, suggesting that education level and socioeconomic access to specialist memory clinics partly confound earlier estimates.",
    questions: [
      {
        suffix: "a",
        kind: "vr-tfct",
        prompt:
          "Lifelong bilingualism stops physical amyloid plaques from forming in the human brain.",
        options: ["True", "False", "Can't Tell"],
        correctIndex: 1,
        explanation:
          "Sentence three explicitly says bilingualism 'does not prevent physical amyloid plaque accumulation'.",
        trapNote: "Watch for direct negation in sentences starting with 'Crucially,'.",
      },
      {
        suffix: "b",
        kind: "vr-mcq",
        prompt:
          "Why do prospective community studies sometimes report a smaller dementia delay for bilinguals than retrospective clinic records?",
        options: [
          "Prospective studies exclude patients who speak more than two languages.",
          "Retrospective clinic estimates may be partly confounded by education and socioeconomic access.",
          "MRI scans cannot detect temporal-lobe degeneration in monolingual volunteers.",
          "Cognitive reserve disappears once patients reach age 75.",
        ],
        correctIndex: 1,
        explanation:
          "The final sentence notes that education level and socioeconomic access to specialist memory clinics partly confound earlier retrospective estimates.",
        trapNote: "Read the 'However,' qualification sentence carefully—UCAT loves testing the final paragraph twist.",
      },
      {
        suffix: "c",
        kind: "vr-tfct",
        prompt:
          "Managing two active language systems engages frontoparietal executive-control networks.",
        options: ["True", "False", "Can't Tell"],
        correctIndex: 0,
        explanation:
          "Sentence two states managing two active lexical systems strengthens frontoparietal networks via executive-control demands.",
        trapNote: "Lexical systems = language/vocabulary systems.",
      },
      {
        suffix: "d",
        kind: "vr-tfct",
        prompt:
          "Patients in Hyderabad were more likely to speak three languages than patients in Montreal.",
        options: ["True", "False", "Can't Tell"],
        correctIndex: 2,
        explanation:
          "Both cities are named as sources of clinic records, but trilingualism rates between them are never compared.",
        trapNote: "Don't bring geographic assumptions about India vs Canada.",
      },
    ],
  },
];

export const VR_BANK: UCATQuestion[] = VR_PASSAGE_GROUPS.flatMap((group) =>
  group.questions.map((q) => ({
    id: `${group.passageId}-${q.suffix}`,
    subtest: "VR" as const,
    kind: q.kind,
    passageId: group.passageId,
    passageTitle: group.passageTitle,
    stimulus: group.stimulus,
    prompt: q.prompt,
    options: q.options,
    correctIndex: q.correctIndex,
    explanation: q.explanation,
    trapNote: q.trapNote,
    targetSeconds: 30,
  }))
);

export const VR_PASSAGES = VR_PASSAGE_GROUPS;
