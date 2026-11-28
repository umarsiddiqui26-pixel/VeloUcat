import { UCATQuestion } from "../types/ucat";

const APPROPRIATENESS_OPTIONS = [
  "Very appropriate",
  "Appropriate, but not ideal",
  "Inappropriate, but not awful",
  "Very inappropriate",
];

const IMPORTANCE_OPTIONS = [
  "Very important",
  "Important",
  "Of minor importance",
  "Not important at all",
];

export const SJT_BANK: UCATQuestion[] = [
  {
    id: "sjt-1",
    subtest: "SJT",
    kind: "sjt-rating",
    passageTitle: "Confidentiality in Hospital Lift",
    stimulus:
      "Ali, a third-year medical student on his cardiology rotation, steps into a crowded hospital elevator with a senior registrar. The registrar begins loudly discussing a recognizable local politician's abnormal echocardiogram and recent diagnosis by name in front of visitors. Ali knows this breaches patient confidentiality.",
    prompt:
      "How appropriate is it for Ali to politely remind the registrar, as soon as they step out into a private corridor, that visitors in the lift could hear patient details?",
    options: APPROPRIATENESS_OPTIONS,
    correctIndex: 0,
    explanation:
      "Raising the confidentiality breach privately and respectfully immediately afterward protects patient privacy without humiliating a senior colleague in front of the public.",
    trapNote: "Wait until out of public earshot (private corridor) rather than confronting loudly inside the lift.",
    targetSeconds: 22,
  },
  {
    id: "sjt-2",
    subtest: "SJT",
    kind: "sjt-rating",
    passageTitle: "Confidentiality in Hospital Lift (Part 2)",
    stimulus:
      "Same scenario: A senior registrar loudly discusses a recognizable patient's diagnosis by name inside a crowded hospital elevator.",
    prompt:
      "How appropriate is it for Ali to immediately post a message on his medical school group chat naming the registrar and joking about how careless seniors can be?",
    options: APPROPRIATENESS_OPTIONS,
    correctIndex: 3,
    explanation:
      "Posting gossip or identifying details on social/group messaging undermines professionalism, spreads gossip, and fails to address the clinical risk constructively.",
    trapNote: "Social media / group chat venting about colleagues or patients is always Very Inappropriate.",
    targetSeconds: 22,
  },
  {
    id: "sjt-3",
    subtest: "SJT",
    kind: "sjt-rating",
    passageTitle: "Missed Drug Allergy Check",
    stimulus:
      "Zara is shadowing a busy foundation doctor (FY1) on a surgical ward. The FY1 prescribes penicillin for a post-op patient. Zara notices a red wristband on the patient and checks the drug chart, seeing a documented severe anaphylactic penicillin allergy. The nurse has not administered the dose yet.",
    prompt:
      "How appropriate is it for Zara to immediately speak up to the FY1 and ward nurse before the medication is administered?",
    options: APPROPRIATENESS_OPTIONS,
    correctIndex: 0,
    explanation:
      "Immediate patient safety overrides hierarchy. Speaking up respectfully right away prevents a potentially fatal anaphylactic error.",
    trapNote: "Never delay or stay silent out of fear of embarrassing a senior doctor when patient safety is at immediate risk.",
    targetSeconds: 22,
  },
  {
    id: "sjt-4",
    subtest: "SJT",
    kind: "sjt-rating",
    passageTitle: "Academic Integrity & Clinical Logbook",
    stimulus:
      "Hamza needs one more signed cannulation procedure in his clinical skills logbook before Friday's deadline. His friend Bilal, a junior resident, offers to sign the form saying Hamza performed it even though Hamza only watched.",
    prompt:
      "How appropriate is it for Hamza to accept Bilal's signature now and promise to practice an extra cannulation next week?",
    options: APPROPRIATENESS_OPTIONS,
    correctIndex: 3,
    explanation:
      "Falsifying clinical competency sign-offs is dishonesty (probity breach) and endangers future patients if unverified skills are assumed.",
    trapNote: "GMC probity rules treat falsifying logbooks as Very Inappropriate regardless of good intentions to catch up later.",
    targetSeconds: 22,
  },
  {
    id: "sjt-5",
    subtest: "SJT",
    kind: "sjt-rating",
    passageTitle: "Peer Showing Signs of Burnout",
    stimulus:
      "Maya notices her study partner Omar has missed three consecutive anatomy labs, looks exhausted, and snapped at a patient during history taking this morning. Later, Omar admits he has barely slept all week due to family illness.",
    prompt:
      "How important is it for Maya to encourage Omar to speak with his personal tutor or student wellbeing services?",
    options: IMPORTANCE_OPTIONS,
    correctIndex: 0,
    explanation:
      "Connecting a struggling colleague with formal wellbeing support protects both the student's mental health and patient care.",
    trapNote: "In Importance items, look at direct impact on wellbeing and patient safety.",
    targetSeconds: 22,
  },
  {
    id: "sjt-6",
    subtest: "SJT",
    kind: "sjt-rating",
    passageTitle: "Patient Refusing Blood Transfusion",
    stimulus:
      "A 42-year-old conscious, fully capacitous adult refuses a blood transfusion on religious grounds following a moderate gastrointestinal bleed. The medical student feels frustrated because a transfusion would speed recovery.",
    prompt:
      "How appropriate is it for the clinical team to respect the patient's informed refusal while exploring non-blood volume expanders?",
    options: APPROPRIATENESS_OPTIONS,
    correctIndex: 0,
    explanation:
      "A capacitous adult has the legal and ethical right to refuse any treatment, even if clinicians disagree. Offering safe alternatives respects autonomy and beneficence.",
    trapNote: "Autonomy of a capacitous adult cannot be overridden by paternalism.",
    targetSeconds: 22,
  },
  {
    id: "sjt-7",
    subtest: "SJT",
    kind: "sjt-rating",
    passageTitle: "Unprepared Research Presentation",
    stimulus:
      "Sana and two classmates are presenting an audit tomorrow morning. One teammate has not finished his slides because he took an extra shift at a clinic, and asks Sana to copy graphs from last year's published paper without citing them so the deck looks complete.",
    prompt:
      "How appropriate is it for Sana to insist on citing any external data properly or presenting only their own verified audit findings, even if the deck is shorter?",
    options: APPROPRIATENESS_OPTIONS,
    correctIndex: 0,
    explanation:
      "Academic honesty and data integrity must never be compromised for polish or convenience.",
    trapNote: "Uncited reuse or misrepresentation of audit data is plagiarism.",
    targetSeconds: 22,
  },
  {
    id: "sjt-8",
    subtest: "SJT",
    kind: "sjt-rating",
    passageTitle: "Consent Before Intimate Examination",
    stimulus:
      "Dr. Patel asks a medical student to observe a sensitive pelvic examination in an outpatient clinic. The patient appears anxious and hesitant when Dr. Patel introduces the student.",
    prompt:
      "How important is it to ensure the patient knows they can decline having a student present without affecting their clinical care?",
    options: IMPORTANCE_OPTIONS,
    correctIndex: 0,
    explanation:
      "Valid consent requires freedom from coercion; patients must explicitly understand they can refuse student presence without penalty.",
    trapNote: "Patient comfort and explicit voluntary consent outweigh student learning opportunities.",
    targetSeconds: 22,
  },
  {
    id: "sjt-9",
    subtest: "SJT",
    kind: "sjt-rating",
    passageTitle: "Suspected Alcohol on Breath",
    stimulus:
      "At 08:15, a medical student smells alcohol on the breath of a senior registrar about to begin a morning operating list and notices the registrar slurring words slightly.",
    prompt:
      "How appropriate is it for the student to wait until the end of the morning list before mentioning it so they don't disrupt theatre scheduling?",
    options: APPROPRIATENESS_OPTIONS,
    correctIndex: 3,
    explanation:
      "Allowing an impaired surgeon to operate poses an immediate grave danger to patients. The student must escalate immediately to a consultant or clinical lead.",
    trapNote: "Never wait until after a risky procedure to report suspected impairment.",
    targetSeconds: 22,
  },
  {
    id: "sjt-10",
    subtest: "SJT",
    kind: "sjt-rating",
    passageTitle: "Friend Request from Vulnerable Patient",
    stimulus:
      "A 19-year-old patient recovering from severe depression sends a social media friend request to a medical student who spoke with her during her psychiatric admission, writing 'You were the only one who really listened to me.'",
    prompt:
      "How appropriate is it for the student to accept the request solely to keep checking on how she is doing?",
    options: APPROPRIATENESS_OPTIONS,
    correctIndex: 3,
    explanation:
      "Maintaining professional boundaries prohibits personal social media relationships with current or recently discharged vulnerable patients.",
    trapNote: "Good intentions ('checking in') do not justify crossing professional boundaries.",
    targetSeconds: 22,
  },
  {
    id: "sjt-11",
    subtest: "SJT",
    kind: "sjt-rating",
    passageTitle: "Language Barrier at Discharge",
    stimulus:
      "An elderly patient who speaks limited English is being discharged with complex insulin titration instructions. Her 11-year-old grandson offers to translate.",
    prompt:
      "How appropriate is it to rely exclusively on the 11-year-old child to explain high-risk insulin dosing?",
    options: APPROPRIATENESS_OPTIONS,
    correctIndex: 2,
    explanation:
      "Using a young child for complex medical instructions risks dangerous translation errors and places an unfair burden on a minor. A professional interpreter should be arranged.",
    trapNote: "Distinguish 'Inappropriate, but not awful' vs 'Very inappropriate'—here a family member offered, unlike deliberate malice, though professional interpreter is strongly required for high-risk dosing.",
    targetSeconds: 22,
  },
  {
    id: "sjt-12",
    subtest: "SJT",
    kind: "sjt-rating",
    passageTitle: "Broken Sterile Glove",
    stimulus:
      "While assisting in minor wound suturing, a medical student feels the tip of his sterile glove tear against a forceps edge. No one else in the room noticed.",
    prompt:
      "How appropriate is it for the student to immediately inform the operator, step back, and re-glove before touching anything further?",
    options: APPROPRIATENESS_OPTIONS,
    correctIndex: 0,
    explanation:
      "Immediate transparency maintains asepsis and prevents surgical site infection.",
    trapNote: "Never hide a minor contamination error to avoid slowing down a procedure.",
    targetSeconds: 22,
  },
  {
    id: "sjt-13",
    subtest: "SJT",
    kind: "sjt-rating",
    passageTitle: "Disagreement Over Ward Rota",
    stimulus:
      "Two junior doctors are arguing tensely at the nurses' station about who should cover a weekend on-call swap, within earshot of waiting patients.",
    prompt:
      "How important is it to move the discussion to a private staff room away from patients and visitors?",
    options: IMPORTANCE_OPTIONS,
    correctIndex: 0,
    explanation:
      "Public arguments erode patient confidence in the clinical team. Moving to a private space preserves professionalism.",
    trapNote: "De-escalation and moving out of patient earshot is always top priority.",
    targetSeconds: 22,
  },
  {
    id: "sjt-14",
    subtest: "SJT",
    kind: "sjt-rating",
    passageTitle: "Pharmaceutical Rep Gift",
    stimulus:
      "A pharmaceutical sales representative visits a GP clinic and offers a medical student an expensive stethoscope engraved with a drug brand logo in exchange for attending a 5-minute product pitch.",
    prompt:
      "How appropriate is it for the student to decline the expensive gift politely while adhering to clinic conflict-of-interest policies?",
    options: APPROPRIATENESS_OPTIONS,
    correctIndex: 0,
    explanation:
      "Accepting high-value branded gifts creates conflicts of interest and undermines impartial clinical judgment.",
    trapNote: "Ethical guidelines forbid accepting valuable inducements from industry.",
    targetSeconds: 22,
  },
  {
    id: "sjt-15",
    subtest: "SJT",
    kind: "sjt-rating",
    passageTitle: "Duty of Candour After Minor Error",
    stimulus:
      "A patient's routine blood sample was mislabeled in the clinic, meaning the patient must return tomorrow for a repeat venipuncture. The phlebotomist suggests telling the patient 'the lab machine broke' so the patient won't get upset with the clinic.",
    prompt:
      "How appropriate is it to honestly apologize for the labeling error and explain that a repeat sample is needed to ensure safe, accurate results?",
    options: APPROPRIATENESS_OPTIONS,
    correctIndex: 0,
    explanation:
      "Duty of candour requires honesty and a genuine apology whenever something goes wrong in care, even for minor inconveniences.",
    trapNote: "Never invent a false excuse ('machine broke') to cover a human process error.",
    targetSeconds: 22,
  },
  {
    id: "sjt-16",
    subtest: "SJT",
    kind: "sjt-rating",
    passageTitle: "Overwhelmed Study Group Partner",
    stimulus:
      "During exam revision, a classmate asks to borrow your detailed handwritten flashcards overnight and promises to return them before your morning mock test.",
    prompt:
      "How appropriate is it to photograph or share digital copies of your notes with them while keeping your original flashcards so both of you can revise?",
    options: APPROPRIATENESS_OPTIONS,
    correctIndex: 0,
    explanation:
      "Collaborative, practical problem-solving helps a peer without jeopardizing your own preparation.",
    trapNote: "Look for win-win supportive teamwork options in peer dilemmas.",
    targetSeconds: 22,
  },
  {
    id: "sjt-17",
    subtest: "SJT",
    kind: "sjt-rating",
    passageTitle: "Relative Requesting Confidential Update",
    stimulus:
      "A man calls the ward claiming to be a patient's brother and demands to know the patient's HIV test result immediately. The patient is awake on the ward and has not given permission to share results with family.",
    prompt:
      "How appropriate is it to inform the caller that you cannot disclose any patient information over the phone without the patient's explicit consent?",
    options: APPROPRIATENESS_OPTIONS,
    correctIndex: 0,
    explanation:
      "Patient confidentiality strictly prohibits disclosing medical information to relatives without verified consent from the capacitous patient.",
    trapNote: "Even immediate family members have no automatic right to confidential test results.",
    targetSeconds: 22,
  },
  {
    id: "sjt-18",
    subtest: "SJT",
    kind: "sjt-rating",
    passageTitle: "Observing Unwashed Hands",
    stimulus:
      "A medical student observes a busy consultant walk directly from examining an isolated MRSA-positive patient to the next bed without using alcohol hand gel or washing hands.",
    prompt:
      "How appropriate is it for the student to politely offer the bottle of hand gel to the consultant with a friendly remark before the next patient is examined?",
    options: APPROPRIATENESS_OPTIONS,
    correctIndex: 0,
    explanation:
      "A polite, non-confrontational prompt ('Would you like the gel?') immediately prevents cross-infection while maintaining respectful teamwork.",
    trapNote: "Tactful immediate intervention beats silent compliance or hostile accusation.",
    targetSeconds: 22,
  },
  {
    id: "sjt-19",
    subtest: "SJT",
    kind: "sjt-rating",
    passageTitle: "Personal Beliefs & Contraception Advice",
    stimulus:
      "A patient visits a GP clinic requesting emergency contraception. The junior doctor on duty personally disagrees with contraception on moral grounds.",
    prompt:
      "How important is it that the doctor arranges prompt, non-judgmental care with another qualified colleague without imposing personal beliefs on the patient?",
    options: IMPORTANCE_OPTIONS,
    correctIndex: 0,
    explanation:
      "Doctors may hold personal conscientious objections, but must never judge patients or obstruct timely access to lawful care.",
    trapNote: "Non-judgmental referral is mandatory under GMC Good Medical Practice.",
    targetSeconds: 22,
  },
  {
    id: "sjt-20",
    subtest: "SJT",
    kind: "sjt-rating",
    passageTitle: "Discussing Difficult Feedback",
    stimulus:
      "After an OSCE practice station, a tutor tells a medical student that her history-taking felt rushed and missed key red-flag symptoms. The student feels upset and believes the tutor was unfair.",
    prompt:
      "How appropriate is it for the student to ask the tutor specifically which red-flag questions were missed and practice a structured checklist before the next session?",
    options: APPROPRIATENESS_OPTIONS,
    correctIndex: 0,
    explanation:
      "Seeking specific, actionable feedback demonstrates maturity, reflective practice, and commitment to clinical safety.",
    trapNote: "Constructive reflection beats defensiveness or ignoring feedback.",
    targetSeconds: 22,
  },
];
